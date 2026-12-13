/**
 * Implementación web de Bluetooth usando Web Bluetooth API (navigator.bluetooth).
 * Usado exclusivamente en la build web (Bluefy en iPhone Safari).
 *
 * IMPORTANTE: Web Bluetooth solo funciona en contextos HTTPS y en navegadores
 * que lo soportan. En iPhone, usa Bluefy (disponible en App Store, gratuito).
 * Safari nativo NO admite Web Bluetooth a día de hoy.
 */

export const WEB_BT_AVAILABLE = typeof navigator !== 'undefined' && 'bluetooth' in navigator;

export type WebBTStatus = 'desconectado' | 'conectando' | 'conectado' | 'error';

// UUIDs estándar BLE para frecuencia cardíaca
const HR_SERVICE = 'heart_rate';
const HR_MEASUREMENT = 'heart_rate_measurement';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
let _device: any = null;
let _server: any = null;
let _char: any = null;

export function parseHeartRateWeb(dataView: DataView): number {
  try {
    const flags = dataView.getUint8(0);
    const is16bit = (flags & 0x01) !== 0;
    return is16bit ? dataView.getUint16(1, true) : dataView.getUint8(1);
  } catch {
    return 0;
  }
}

export interface WebBTCallbacks {
  onBpm: (bpm: number) => void;
  onDisconnect: () => void;
  onError: (msg: string) => void;
}

export async function connectWebBluetooth(callbacks: WebBTCallbacks): Promise<string> {
  // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!WEB_BT_AVAILABLE) {
    throw new Error(
      'Web Bluetooth no disponible. Abre esta web en Bluefy (iPhone) o Chrome (Android/escritorio).'
    );
  }

  const device = await (navigator as any).bluetooth.requestDevice({
    filters: [{ services: [HR_SERVICE] }],
    optionalServices: [HR_SERVICE],
  });

  _device = device;

  device.addEventListener('gattserverdisconnected', () => {
    _server = null;
    _char = null;
    callbacks.onDisconnect();
  });

  const server = await device.gatt!.connect();
  _server = server;

  const service = await server.getPrimaryService(HR_SERVICE);
  const char = await service.getCharacteristic(HR_MEASUREMENT);
  _char = char;

  await char.startNotifications();

  char.addEventListener('characteristicvaluechanged', (event: Event) => {
    const dv = (event.target as any).value;
    if (dv) {
      const bpm = parseHeartRateWeb(dv);
      if (bpm > 30 && bpm < 240) {
        callbacks.onBpm(bpm);
      }
    }
  });

  return device.name ?? device.id ?? 'Dispositivo desconocido';
}

export async function disconnectWebBluetooth(): Promise<void> {
  try {
    if (_char) {
      await _char.stopNotifications().catch(() => {});
      _char = null;
    }
    if (_server?.connected) {
      _server.disconnect();
      _server = null;
    }
    _device = null;
  } catch {
    // silencioso
  }
}
