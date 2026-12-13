import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { useBluetoothStore } from '../../store/bluetoothStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spacing, BorderRadius } from '../../constants/theme';
import { HEART_RATE_ZONES } from '../../constants/heartRate';
import { HeartRateZone } from '../../types';

// ---- Importaciones nativas (solo se resuelven en iOS/Android) ----
// En web Metro nunca llega a esta rama porque usamos la implementación web más abajo.
let BleManager: any = null;
let BleState: any = null;
let HEART_RATE_SERVICE_UUID = '0000180d-0000-1000-8000-00805f9b34fb';
let HEART_RATE_MEASUREMENT_UUID = '00002a37-0000-1000-8000-00805f9b34fb';

if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const blePlx = require('react-native-ble-plx');
    BleManager = blePlx.BleManager;
    BleState = blePlx.State;
  } catch (e) {
    console.warn('react-native-ble-plx no disponible', e);
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const hrConsts = require('../../constants/heartRate');
    HEART_RATE_SERVICE_UUID = hrConsts.HEART_RATE_SERVICE_UUID;
    HEART_RATE_MEASUREMENT_UUID = hrConsts.HEART_RATE_MEASUREMENT_UUID;
  } catch {}
}

// ---- Web Bluetooth helpers ----
const WEB_BT_AVAILABLE =
  Platform.OS === 'web' && typeof navigator !== 'undefined' && 'bluetooth' in navigator;

function parseHeartRateBase64(base64Data: string): number {
  try {
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const flags = bytes[0];
    return (flags & 0x01) !== 0 ? bytes[1] + (bytes[2] << 8) : bytes[1];
  } catch {
    return 0;
  }
}

function parseHeartRateDataView(dv: DataView): number {
  try {
    const flags = dv.getUint8(0);
    return (flags & 0x01) !== 0 ? dv.getUint16(1, true) : dv.getUint8(1);
  } catch {
    return 0;
  }
}

export default function GarminScreen() {
  const { colors } = useTheme();
  const { isSmallMobile, containerStyle, horizontalPadding } = useResponsive();
  const {
    status,
    scannedDevices,
    connectedDevice,
    session,
    error,
    setStatus,
    addScannedDevice,
    clearScannedDevices,
    setConnectedDevice,
    startSession,
    addHeartRateSample,
    endSession,
    setError,
    reset,
  } = useBluetoothStore();

  // ---- Refs nativos ----
  const bleManagerRef = useRef<any>(null);
  const deviceRef = useRef<any>(null);
  const subscriptionRef = useRef<any>(null);
  const scanTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Refs web ----
  const webDeviceRef = useRef<any>(null);
  const webServerRef = useRef<any>(null);
  const webCharRef = useRef<any>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' && BleManager) {
      bleManagerRef.current = new BleManager();
    }
    return () => {
      cleanUp();
    };
  }, []);

  const cleanUp = () => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
    if (scanTimeout.current) clearTimeout(scanTimeout.current);
    if (bleManagerRef.current) bleManagerRef.current.stopDeviceScan();
    // Web
    if (webCharRef.current) {
      webCharRef.current.stopNotifications().catch(() => {});
      webCharRef.current = null;
    }
    if (webServerRef.current?.connected) {
      webServerRef.current.disconnect();
      webServerRef.current = null;
    }
    webDeviceRef.current = null;
  };

  // ================================================================
  // ---- LÓGICA NATIVA ----
  // ================================================================
  const startScanNative = async () => {
    if (!bleManagerRef.current) {
      setError('Bluetooth LE no está disponible en este entorno.');
      return;
    }
    setError(null);
    clearScannedDevices();
    setStatus('escaneando');
    try {
      const btState = await bleManagerRef.current.state();
      if (btState !== BleState.PoweredOn) {
        setError('El Bluetooth está desactivado. Actívalo en Ajustes de tu iPhone.');
        setStatus('error');
        return;
      }
      bleManagerRef.current.startDeviceScan(
        [HEART_RATE_SERVICE_UUID],
        { allowDuplicates: false },
        (err: any, device: any) => {
          if (err) {
            setError(err.message || 'Error durante el escaneo.');
            setStatus('error');
            return;
          }
          if (device && (device.name || device.localName)) {
            addScannedDevice({
              id: device.id,
              name: device.name || device.localName || 'Dispositivo desconocido',
              rssi: device.rssi || -70,
            });
          }
        }
      );
      scanTimeout.current = setTimeout(() => {
        if (bleManagerRef.current) bleManagerRef.current.stopDeviceScan();
        if (status === 'escaneando') setStatus('desconectado');
      }, 15000);
    } catch (e: any) {
      setError(e.message || 'No se pudo iniciar el escaneo.');
      setStatus('error');
    }
  };

  const connectToDeviceNative = async (bleDevice: { id: string; name: string; rssi: number }) => {
    if (!bleManagerRef.current) return;
    try {
      bleManagerRef.current.stopDeviceScan();
      setStatus('conectando');
      setError(null);
      const device = await bleManagerRef.current.connectToDevice(bleDevice.id);
      await device.discoverAllServicesAndCharacteristics();
      deviceRef.current = device;
      setConnectedDevice(bleDevice);
      startSession(bleDevice.id, bleDevice.name);
      setStatus('conectado');
      subscriptionRef.current = device.monitorCharacteristicForService(
        HEART_RATE_SERVICE_UUID,
        HEART_RATE_MEASUREMENT_UUID,
        (err: any, characteristic: any) => {
          if (err) {
            handleDisconnect();
            return;
          }
          if (characteristic?.value) {
            const bpm = parseHeartRateBase64(characteristic.value);
            if (bpm > 30 && bpm < 240) addHeartRateSample(bpm);
          }
        }
      );
      device.onDisconnected(() => handleDisconnect());
    } catch (e: any) {
      setError(`No se pudo conectar al dispositivo: ${e.message}`);
      setStatus('error');
    }
  };

  // ================================================================
  // ---- LÓGICA WEB BLUETOOTH ----
  // ================================================================
  const startWebBluetooth = async () => {
    if (!WEB_BT_AVAILABLE) {
      setError(
        'Web Bluetooth no disponible. Abre esta web en Bluefy (iPhone) o Chrome (escritorio).'
      );
      setStatus('error');
      return;
    }
    setError(null);
    setStatus('conectando');
    try {
      const device = await (navigator as any).bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
        optionalServices: ['heart_rate'],
      });
      webDeviceRef.current = device;

      device.addEventListener('gattserverdisconnected', () => {
        webCharRef.current = null;
        webServerRef.current = null;
        webDeviceRef.current = null;
        handleDisconnect();
      });

      const server = await device.gatt.connect();
      webServerRef.current = server;

      const service = await server.getPrimaryService('heart_rate');
      const char = await service.getCharacteristic('heart_rate_measurement');
      webCharRef.current = char;

      await char.startNotifications();
      char.addEventListener('characteristicvaluechanged', (e: Event) => {
        const dv = (e.target as any).value as DataView;
        if (dv) {
          const bpm = parseHeartRateDataView(dv);
          if (bpm > 30 && bpm < 240) addHeartRateSample(bpm);
        }
      });

      const devName = device.name ?? device.id ?? 'Dispositivo desconocido';
      setConnectedDevice({ id: device.id, name: devName, rssi: 0 });
      startSession(device.id, devName);
      setStatus('conectado');
    } catch (e: any) {
      if (e.name === 'NotFoundError') {
        setError('Conexión cancelada por el usuario.');
      } else if (e.name === 'NotSupportedError') {
        setError('Web Bluetooth no soportado en este navegador. Usa Bluefy en iPhone.');
      } else {
        setError(`Error al conectar: ${e.message}`);
      }
      setStatus('error');
    }
  };

  const handleDisconnect = () => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
    setConnectedDevice(null);
    setStatus('desconectado');
    setError('El dispositivo se ha desconectado.');
  };

  const disconnect = async () => {
    cleanUp();
    if (deviceRef.current) {
      try {
        await deviceRef.current.cancelConnection();
      } catch {}
      deviceRef.current = null;
    }
    endSession();
    reset();
  };

  // ---- Despachador principal ----
  const handleConnect = () => {
    if (Platform.OS === 'web') {
      startWebBluetooth();
    } else {
      if (scannedDevices.length === 0) {
        startScanNative();
      }
    }
  };

  const getZoneColor = (zone: HeartRateZone) => HEART_RATE_ZONES[zone].color;
  const getZoneLabel = (zone: HeartRateZone) => HEART_RATE_ZONES[zone].label;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.topHeader}>
          <Text style={[styles.title, { color: colors.text }]}>Sensor de Pulso</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Compatible con cualquier sensor BLE de frecuencia cardíaca: Garmin, Polar, Wahoo,
            Fitbit, Samsung y más.
          </Text>
          {Platform.OS === 'web' && (
            <Text style={[styles.webHint, { color: colors.warning ?? '#F59E0B' }]}>
              {WEB_BT_AVAILABLE
                ? '✓ Web Bluetooth disponible en este navegador'
                : '⚠ Web Bluetooth no disponible. Usa Bluefy en iPhone o Chrome en escritorio.'}
            </Text>
          )}
        </View>

        {/* Estado de conexión */}
        <Card style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    status === 'conectado'
                      ? colors.success
                      : status === 'escaneando' || status === 'conectando'
                        ? colors.warning
                        : status === 'error'
                          ? colors.error
                          : colors.textMuted,
                },
              ]}
            />
            <Text style={[styles.statusText, { color: colors.text }]}>
              {status === 'desconectado' && 'Desconectado'}
              {status === 'escaneando' && 'Buscando dispositivos...'}
              {status === 'conectando' && 'Conectando...'}
              {status === 'conectado' && `Conectado a ${connectedDevice?.name}`}
              {status === 'error' && 'Error de conexión'}
            </Text>
          </View>
          {error && <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>}
        </Card>

        {/* HR en vivo */}
        {status === 'conectado' && session && (
          <Card style={styles.hrCard}>
            <Text style={[styles.hrLabel, { color: colors.textSecondary }]}>
              FRECUENCIA CARDÍACA ACTUAL
            </Text>
            <View style={styles.hrBigContainer}>
              <Ionicons name="heart" size={40} color={colors.error} style={{ marginRight: 8 }} />
              <Text
                style={[styles.hrBig, { color: colors.text, fontSize: isSmallMobile ? 56 : 72 }]}
              >
                {session.currentBpm > 0 ? session.currentBpm : '--'}
              </Text>
              <Text style={[styles.hrUnit, { color: colors.textSecondary }]}>bpm</Text>
            </View>
            <View style={styles.hrStats}>
              <View style={styles.hrStat}>
                <Text style={[styles.hrStatNum, { color: colors.text }]}>
                  {session.avgBpm > 0 ? session.avgBpm : '--'}
                </Text>
                <Text style={[styles.hrStatLabel, { color: colors.textMuted }]}>Media</Text>
              </View>
              <View style={styles.hrStat}>
                <Text style={[styles.hrStatNum, { color: colors.error }]}>
                  {session.maxBpm > 0 ? session.maxBpm : '--'}
                </Text>
                <Text style={[styles.hrStatLabel, { color: colors.textMuted }]}>Máxima</Text>
              </View>
              <View style={styles.hrStat}>
                <Text style={[styles.hrStatNum, { color: colors.secondary }]}>
                  {session.minBpm < 999 && session.minBpm > 0 ? session.minBpm : '--'}
                </Text>
                <Text style={[styles.hrStatLabel, { color: colors.textMuted }]}>Mínima</Text>
              </View>
            </View>
            <Text style={[styles.zonesTitle, { color: colors.textSecondary }]}>
              TIEMPO EN ZONAS DE INTENSIDAD
            </Text>
            <View style={styles.zones}>
              {(['suave', 'moderada', 'intensa', 'maxima'] as HeartRateZone[]).map((zone) => (
                <View
                  key={zone}
                  style={[
                    styles.zone,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.zoneDot, { backgroundColor: getZoneColor(zone) }]} />
                  <Text style={[styles.zoneLabel, { color: colors.textSecondary }]}>
                    {getZoneLabel(zone)}
                  </Text>
                  <Text style={[styles.zoneTime, { color: colors.text }]}>
                    {Math.floor((session.zoneSeconds[zone] || 0) / 60)}m{' '}
                    {(session.zoneSeconds[zone] || 0) % 60}s
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* Botones */}
        <View style={styles.buttons}>
          {status === 'conectado' ? (
            <Button
              onPress={disconnect}
              title="Desconectar"
              variant="danger"
              size="lg"
              style={styles.btn}
            />
          ) : (
            <Button
              onPress={handleConnect}
              title={
                Platform.OS === 'web'
                  ? status === 'conectando'
                    ? 'Conectando...'
                    : 'Buscar sensor de pulso'
                  : status === 'escaneando'
                    ? 'Buscando dispositivos...'
                    : 'Buscar dispositivos'
              }
              size="lg"
              style={styles.btn}
              isLoading={status === 'escaneando' || status === 'conectando'}
              icon={<Ionicons name="bluetooth" size={20} color="#fff" />}
            />
          )}
        </View>

        {/* Dispositivos escaneados (solo nativo) */}
        {Platform.OS !== 'web' && scannedDevices.length > 0 && status !== 'conectado' && (
          <View style={styles.deviceSection}>
            <Text style={[styles.deviceTitle, { color: colors.text }]}>
              Dispositivos encontrados
            </Text>
            {scannedDevices.map((device) => (
              <TouchableOpacity
                key={device.id}
                onPress={() => connectToDeviceNative(device)}
                activeOpacity={0.7}
              >
                <Card style={styles.deviceCard}>
                  <View style={styles.deviceRow}>
                    <Ionicons name="heart-circle" size={28} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.deviceName, { color: colors.text }]}>{device.name}</Text>
                      <Text style={[styles.deviceId, { color: colors.textMuted }]}>
                        Señal: {device.rssi} dBm · Servicio HR (0x180D)
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Instrucciones */}
        <Card style={[styles.infoCard, { borderColor: colors.border }]}>
          <View style={styles.infoTitleRow}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              Cómo conectar tu dispositivo
            </Text>
          </View>
          {Platform.OS === 'web' ? (
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              <Text style={{ fontWeight: '700', color: colors.text }}>
                Desde iPhone (Bluefy):{'\n'}
              </Text>
              {'1. Instala la app Bluefy desde App Store (gratuita).\n'}
              {'2. Abre esta URL en Bluefy: tu URL de Vercel.\n'}
              {'3. En tu Garmin: Ajustes › Frecuencia cardíaca › Emitir FC → Activado.\n'}
              {'4. Pulsa "Buscar sensor de pulso" y selecciona tu dispositivo.\n\n'}
              <Text style={{ fontWeight: '700', color: colors.text }}>
                Desde Chrome (escritorio):{'\n'}
              </Text>
              {'1. Abre la web en Chrome 56+ (ya incluye Web Bluetooth).\n'}
              {'2. Activa la emisión de FC en tu dispositivo.\n'}
              {'3. Pulsa "Buscar sensor de pulso".\n\n'}
              <Text style={{ fontStyle: 'italic', color: colors.textMuted }}>
                Safari nativo de iPhone NO soporta Web Bluetooth. Usa Bluefy.
              </Text>
            </Text>
          ) : (
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Cualquier reloj o banda que emita frecuencia cardíaca por BLE (Bluetooth Low Energy)
              es compatible: Garmin, Apple Watch, Polar, Wahoo, Fitbit, Samsung, Xiaomi y otros.
              {'\n\n'}
              <Text style={{ fontWeight: '700', color: colors.text }}>Pasos generales:{'\n'}</Text>
              {'1. Activa el Bluetooth en tu iPhone.\n'}
              {'2. En tu Garmin: Ajustes › Frecuencia cardíaca › Emitir FC.\n'}
              {'3. Pulsa "Buscar dispositivos" en esta pantalla.\n'}
              {'4. Selecciona tu dispositivo de la lista.\n'}
              {'5. Tu pulso se registrará en tiempo real.'}
            </Text>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: Spacing.md, paddingBottom: 90 },
  topHeader: { marginBottom: Spacing.md },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  webHint: { fontSize: 12, marginTop: 8, fontWeight: '600' },
  statusCard: { marginBottom: Spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  statusText: { fontSize: 15, fontWeight: '600', flex: 1 },
  errorText: { fontSize: 13, marginTop: 8, lineHeight: 18 },
  hrCard: { marginBottom: Spacing.md, alignItems: 'center', paddingVertical: Spacing.lg },
  hrLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginBottom: Spacing.xs },
  hrBigContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginVertical: 8,
  },
  hrBig: { fontSize: 72, fontWeight: '800', fontVariant: ['tabular-nums'] },
  hrUnit: { fontSize: 20, fontWeight: '600', marginLeft: 8 },
  hrStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  hrStat: { alignItems: 'center' },
  hrStatNum: { fontSize: 22, fontWeight: '800' },
  hrStatLabel: { fontSize: 12, marginTop: 2 },
  zonesTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: Spacing.sm },
  zones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    width: '100%',
  },
  zone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  zoneDot: { width: 8, height: 8, borderRadius: 4 },
  zoneLabel: { fontSize: 12, fontWeight: '600' },
  zoneTime: { fontSize: 12, fontWeight: '700' },
  buttons: { marginBottom: Spacing.lg },
  btn: { width: '100%' },
  deviceSection: { marginBottom: Spacing.md },
  deviceTitle: { fontSize: 16, fontWeight: '700', marginBottom: Spacing.sm },
  deviceCard: { marginBottom: Spacing.sm },
  deviceRow: { flexDirection: 'row', alignItems: 'center' },
  deviceName: { fontSize: 15, fontWeight: '700' },
  deviceId: { fontSize: 12, marginTop: 2 },
  infoCard: { borderWidth: 1, marginTop: Spacing.sm },
  infoTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  infoTitle: { fontSize: 15, fontWeight: '700' },
  infoText: { fontSize: 13, lineHeight: 21 },
});
