import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useSettingsStore } from '../../store/settingsStore';
import { useWorkoutStore } from '../../store/workoutStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { useBodyWeightStore } from '../../store/bodyWeightStore';
import { useRoutineStore } from '../../store/routineStore';
import { Card } from '../../components/ui/Card';
import { Spacing, BorderRadius } from '../../constants/theme';
import {
  clearAllData,
  insertWorkout,
  insertExercise,
  insertRoutine,
  insertBodyWeightEntry,
} from '../../lib/database';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const { settings, updateSetting } = useSettingsStore();
  const { workouts, loadWorkouts } = useWorkoutStore();
  const { exercises, loadExercises } = useExerciseStore();
  const { entries: weightEntries, loadEntries } = useBodyWeightStore();
  const { routines, loadRoutines } = useRoutineStore();

  // Local state for Apple Health toggle (iOS only).
  // No persistence yet — a future iteration can promote this to AppSettings.
  const [appleHealthEnabled, setAppleHealthEnabled] = useState(false);

  const exportDataJSON = async () => {
    try {
      const data = {
        app: 'StrongSet',
        version: '1.0.0',
        exportDate: new Date().toISOString(),
        settings,
        workouts,
        exercises: exercises.filter((e) => e.isCustom),
        routines: routines.filter((r) => !r.isTemplate),
        weightEntries,
      };

      const jsonString = JSON.stringify(data, null, 2);
      const filePath = `${FileSystem.documentDirectory}strongset_backup_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(filePath, jsonString, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(filePath, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar copia de seguridad de StrongSet',
          UTI: 'public.json',
        });
      } else {
        showAlert('Exportado', `Archivo guardado en: ${filePath}`);
      }
    } catch (e: any) {
      showAlert('Error al exportar', e.message || 'No se pudo generar el archivo de respaldo.');
    }
  };

  const importDataJSON = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const fileUri = result.assets[0].uri;
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      const data = JSON.parse(fileContent);

      if (!data.app && !data.workouts && !data.routines) {
        showAlert('Archivo inválido', 'El archivo seleccionado no tiene el formato de StrongSet.');
        return;
      }

      if (Array.isArray(data.workouts)) {
        for (const w of data.workouts) {
          await insertWorkout(w);
        }
      }
      if (Array.isArray(data.exercises)) {
        for (const ex of data.exercises) {
          await insertExercise(ex);
        }
      }
      if (Array.isArray(data.routines)) {
        for (const r of data.routines) {
          await insertRoutine(r);
        }
      }
      if (Array.isArray(data.weightEntries)) {
        for (const b of data.weightEntries) {
          await insertBodyWeightEntry(b);
        }
      }

      await loadWorkouts();
      await loadExercises();
      await loadRoutines();
      await loadEntries();

      showAlert('Restauración completada', `Se importaron correctamente los datos de respaldo.`);
    } catch (e: any) {
      showAlert('Error al importar', e.message || 'No se pudo leer el archivo JSON.');
    }
  };

  const handleClearData = () => {
    showAlert(
      '⚠️ Borrar todos los datos',
      'Esta acción eliminará todos tus entrenamientos, rutinas personalizadas, pesajes y configuración local. La app volverá a su estado inicial.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, borrar todo',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            await loadWorkouts();
            await loadExercises();
            await loadRoutines();
            await loadEntries();
            showAlert('Completado', 'Todos los datos han sido restablecidos.');
          },
        },
      ]
    );
  };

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
          <Text style={[styles.title, { color: colors.text }]}>Ajustes</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Configuración y privacidad local
          </Text>
        </View>

        {/* Preferencias de visualización */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>PREFERENCIAS</Text>
        <Card style={styles.card}>
          <View style={styles.optionRow}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Unidad de peso
            </Text>
            <View style={styles.optionButtons}>
              {(['kg', 'lb'] as const).map((u) => (
                <TouchableOpacity
                  key={u}
                  onPress={() => updateSetting('weightUnit', u)}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor:
                        settings.weightUnit === u ? colors.primary : colors.surfaceElevated,
                      borderColor: settings.weightUnit === u ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionBtnText,
                      { color: settings.weightUnit === u ? '#fff' : colors.text },
                    ]}
                  >
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.optionRow}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>Tema visual</Text>
            <View style={styles.optionButtons}>
              {[
                { key: 'dark', label: 'Oscuro' },
                { key: 'light', label: 'Claro' },
                { key: 'system', label: 'Sistema' },
              ].map((t) => (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => updateSetting('theme', t.key as any)}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor:
                        settings.theme === t.key ? colors.primary : colors.surfaceElevated,
                      borderColor: settings.theme === t.key ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionBtnText,
                      { color: settings.theme === t.key ? '#fff' : colors.text },
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.optionRow}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Objetivo de entrenos / semana
            </Text>
            <View style={styles.optionButtons}>
              {[2, 3, 4, 5, 6].map((n) => (
                <TouchableOpacity
                  key={n}
                  onPress={() => updateSetting('weeklyGoal', n)}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor:
                        settings.weeklyGoal === n ? colors.primary : colors.surfaceElevated,
                      borderColor: settings.weeklyGoal === n ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionBtnText,
                      { color: settings.weeklyGoal === n ? '#fff' : colors.text },
                    ]}
                  >
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.optionRow}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Descanso predeterminado
            </Text>
            <View style={styles.optionButtons}>
              {[30, 45, 60, 90, 120, 180].map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => updateSetting('restTimerDefault', s)}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor:
                        settings.restTimerDefault === s ? colors.primary : colors.surfaceElevated,
                      borderColor: settings.restTimerDefault === s ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionBtnText,
                      { color: settings.restTimerDefault === s ? '#fff' : colors.text },
                    ]}
                  >
                    {s}s
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.switchTitle, { color: colors.text }]}>
                Cronómetro automático
              </Text>
              <Text style={[styles.switchDesc, { color: colors.textMuted }]}>
                Inicia la cuenta atrás sola nada más confirmar y marcar una serie completada
              </Text>
            </View>
            <Switch
              value={settings.autoRestTimer}
              onValueChange={(val) => updateSetting('autoRestTimer', val)}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.switchTitle, { color: colors.text }]}>
                Aviso sonoro / vibración al terminar
              </Text>
              <Text style={[styles.switchDesc, { color: colors.textMuted }]}>
                Desactivado para descanso 100% silencioso (sin sonidos ni pitidos)
              </Text>
            </View>
            <Switch
              value={settings.restTimerSound}
              onValueChange={(val) => updateSetting('restTimerSound', val)}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </Card>

        {/* Integraciones */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>INTEGRACIONES</Text>
        <Card style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.switchTitle, { color: colors.text }]}>
                Guardar en Apple Health
              </Text>
              <Text style={[styles.switchDesc, { color: colors.textMuted }]}>
                Al finalizar un entrenamiento, guárdalo automáticamente en la app Salud de iPhone
              </Text>
              <Text
                style={[
                  styles.switchDesc,
                  { color: colors.textMuted, marginTop: 4, fontStyle: 'italic' },
                ]}
              >
                (Requiere permiso en la siguiente sesión)
              </Text>
            </View>
            <Switch
              value={appleHealthEnabled}
              onValueChange={setAppleHealthEnabled}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </Card>

        {/* Datos y privacidad */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          DATOS LOCALES Y PRIVACIDAD
        </Text>
        <Card style={styles.card}>
          <TouchableOpacity style={styles.actionRow} onPress={exportDataJSON}>
            <Ionicons name="download-outline" size={22} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                Exportar datos (JSON)
              </Text>
              <Text style={[styles.actionDesc, { color: colors.textMuted }]}>
                Guarda una copia de seguridad local de todos tus entrenamientos
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <TouchableOpacity style={styles.actionRow} onPress={importDataJSON}>
            <Ionicons name="cloud-upload-outline" size={22} color={colors.secondary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                Importar datos (JSON)
              </Text>
              <Text style={[styles.actionDesc, { color: colors.textMuted }]}>
                Restaura entrenamientos y rutinas desde un archivo anterior
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <TouchableOpacity style={styles.actionRow} onPress={handleClearData}>
            <Ionicons name="trash-outline" size={22} color={colors.error} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.actionTitle, { color: colors.error }]}>
                Borrar todos los datos
              </Text>
              <Text style={[styles.actionDesc, { color: colors.textMuted }]}>
                Elimina permanentemente todos los datos de StrongSet de este dispositivo
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Resumen de almacenamiento */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          RESUMEN DE BASE DE DATOS
        </Text>
        <Card style={styles.card}>
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNum, { color: colors.primary }]}>{workouts.length}</Text>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Entrenamientos</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNum, { color: colors.secondary }]}>{routines.length}</Text>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Rutinas</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={[styles.infoNum, { color: colors.accent }]}>{weightEntries.length}</Text>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Pesajes</Text>
            </View>
          </View>
        </Card>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textMuted }]}>StrongSet v1.0.0</Text>
          <Text style={[styles.footerSub, { color: colors.textMuted }]}>
            100% Offline · Sin anuncios · Sin registros · Privacidad total
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: Spacing.md, paddingBottom: 90 },
  topHeader: { marginBottom: Spacing.md },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  card: { marginBottom: Spacing.md },
  optionRow: { paddingVertical: Spacing.xs },
  optionLabel: { fontSize: 14, marginBottom: Spacing.sm, fontWeight: '600' },
  optionButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  optionBtnText: { fontSize: 13, fontWeight: '600' },
  separator: { height: 1, marginVertical: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  switchTitle: { fontSize: 14, fontWeight: '600' },
  switchDesc: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  actionTitle: { fontSize: 15, fontWeight: '600' },
  actionDesc: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  infoGrid: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 4 },
  infoItem: { alignItems: 'center' },
  infoNum: { fontSize: 24, fontWeight: '800' },
  infoLabel: { fontSize: 12, marginTop: 2 },
  footer: { alignItems: 'center', marginTop: Spacing.xl, gap: 4 },
  footerText: { fontSize: 13, fontWeight: '600' },
  footerSub: { fontSize: 12, textAlign: 'center' },
});
