import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { useWorkoutStore } from '../../store/workoutStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { Spacing, BorderRadius } from '../../constants/theme';
import { MUSCLE_LABELS, MUSCLE_COLORS, ALL_MUSCLES } from '../../constants/muscles';
import { formatDuration } from '../../lib/workoutUtils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MuscleGroup } from '../../types';

type Period = 'semana' | 'mes' | 'total';

export default function StatsScreen() {
  const { colors } = useTheme();
  const { isSmallMobile, containerStyle, horizontalPadding } = useResponsive();
  const { workouts, getWorkoutsThisWeek, getWorkoutsThisMonth } = useWorkoutStore();
  const { getExerciseById } = useExerciseStore();
  const [period, setPeriod] = useState<Period>('mes');

  const filteredWorkouts =
    period === 'semana'
      ? getWorkoutsThisWeek()
      : period === 'mes'
        ? getWorkoutsThisMonth()
        : workouts;

  const totalVolume = filteredWorkouts.reduce((sum, w) => sum + w.totalVolume, 0);
  const totalDuration = filteredWorkouts.reduce((sum, w) => sum + w.durationSeconds, 0);
  const avgDuration = filteredWorkouts.length > 0 ? totalDuration / filteredWorkouts.length : 0;

  // Distribución muscular acumulada
  const muscleVolumeMap: Partial<Record<MuscleGroup, number>> = {};
  filteredWorkouts.forEach((w) => {
    w.muscleDistribution.forEach((inv) => {
      const vol = w.totalVolume * (inv.percentage / 100);
      muscleVolumeMap[inv.muscle] = (muscleVolumeMap[inv.muscle] || 0) + vol;
    });
  });
  const totalMuscleVol = Object.values(muscleVolumeMap).reduce((s, v) => s + (v || 0), 0);
  const musclePercentages = ALL_MUSCLES.map((m) => ({
    muscle: m,
    percentage:
      totalMuscleVol > 0 ? Math.round(((muscleVolumeMap[m] || 0) / totalMuscleVol) * 100) : 0,
  }))
    .filter((m) => m.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage);

  // Récords personales (PRs)
  const prMap: Record<string, { maxWeight: number; maxReps: number; date: string }> = {};
  workouts.forEach((w) => {
    w.exercises.forEach((ex) => {
      ex.sets.forEach((set) => {
        if (!set.isCompleted) return;
        const existing = prMap[ex.exerciseId];
        if (!existing || set.weight > existing.maxWeight) {
          prMap[ex.exerciseId] = { maxWeight: set.weight, maxReps: set.reps, date: w.date };
        }
      });
    });
  });
  const topPRs = Object.entries(prMap)
    .map(([exId, pr]) => ({ exercise: getExerciseById(exId), ...pr }))
    .filter((pr) => pr.exercise)
    .sort((a, b) => b.maxWeight - a.maxWeight)
    .slice(0, 6);

  // Alertas musculares: grupos no entrenados en 7+ días
  const lastWorkoutByMuscle: Partial<Record<MuscleGroup, Date>> = {};
  workouts.forEach((w) => {
    const date = new Date(w.date);
    w.muscleDistribution.forEach((inv) => {
      const existing = lastWorkoutByMuscle[inv.muscle];
      if (!existing || date > existing) {
        lastWorkoutByMuscle[inv.muscle] = date;
      }
    });
  });
  const today = new Date();
  const muscleAlerts = ALL_MUSCLES.filter((m) => {
    const last = lastWorkoutByMuscle[m];
    if (!last) return false;
    const daysSince = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    return daysSince >= 7;
  }).map((m) => {
    const last = lastWorkoutByMuscle[m]!;
    const days = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    return { muscle: m, days };
  });

  // Datos cardíacos de entrenamientos guardados
  const workoutsWithHR = filteredWorkouts.filter((w) => w.heartRateAvg && w.heartRateAvg > 0);
  const avgHR =
    workoutsWithHR.length > 0
      ? Math.round(
          workoutsWithHR.reduce((s, w) => s + (w.heartRateAvg || 0), 0) / workoutsWithHR.length
        )
      : null;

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
          <Text style={[styles.title, { color: colors.text }]}>Estadísticas</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Progreso, volumen y distribución muscular
          </Text>
        </View>

        {/* Selector de período */}
        <View style={[styles.periodSelector, { backgroundColor: colors.surface }]}>
          {(['semana', 'mes', 'total'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.periodBtn, period === p && { backgroundColor: colors.primary }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.periodText,
                  {
                    color: period === p ? '#fff' : colors.textSecondary,
                    fontSize: isSmallMobile ? 11 : 13,
                  },
                ]}
              >
                {p === 'semana' ? 'Esta semana' : p === 'mes' ? 'Este mes' : 'Histórico'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Resumen numérico */}
        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: colors.primary }]}>
              {filteredWorkouts.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Sesiones</Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: colors.secondary }]}>
              {totalVolume > 1000 ? `${(totalVolume / 1000).toFixed(1)}k` : Math.round(totalVolume)}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>kg Volumen</Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: colors.accent }]}>
              {formatDuration(Math.round(avgDuration))}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Media/sesión</Text>
          </Card>
        </View>

        {/* Alertas de músculos rezagados */}
        {muscleAlerts.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              ⚠️ Alertas de frecuencia muscular
            </Text>
            {muscleAlerts.slice(0, 3).map(({ muscle, days }) => (
              <Card
                key={muscle}
                style={[
                  styles.alertCard,
                  { borderColor: colors.warning + '70', backgroundColor: colors.warning + '12' },
                ]}
              >
                <Text style={[styles.alertText, { color: colors.text }]}>
                  Llevas{' '}
                  <Text style={{ color: colors.warning, fontWeight: '800' }}>{days} días</Text> sin
                  entrenar <Text style={{ fontWeight: '700' }}>{MUSCLE_LABELS[muscle]}</Text>.
                  ¡Considera incluirlo pronto!
                </Text>
              </Card>
            ))}
          </View>
        )}

        {/* Distribución muscular */}
        {musclePercentages.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Músculos entrenados en este período
            </Text>
            <Card>
              {musclePercentages.map(({ muscle, percentage }) => (
                <View key={muscle} style={styles.muscleRow}>
                  <Text style={[styles.muscleName, { color: colors.text }]}>
                    {MUSCLE_LABELS[muscle]}
                  </Text>
                  <View style={[styles.muscleBarBg, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.muscleBarFill,
                        {
                          width: `${percentage}%`,
                          backgroundColor: MUSCLE_COLORS[muscle] || colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.musclePercent, { color: colors.textSecondary }]}>
                    {percentage}%
                  </Text>
                </View>
              ))}
              <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
                * Estimación calculada a partir del volumen e implicación de los ejercicios
                registrados.
              </Text>
            </Card>
          </View>
        )}

        {/* Récords personales */}
        {topPRs.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              🏆 Récords Personales (PRs)
            </Text>
            {topPRs.map(({ exercise, maxWeight, maxReps, date }) => (
              <Card key={exercise!.id} style={styles.prCard}>
                <View style={styles.prRow}>
                  <MuscleSilhouette
                    primaryMuscle={exercise!.primaryMuscle}
                    secondaryMuscles={exercise!.secondaryMuscles}
                    size={42}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.prName, { color: colors.text }]}>{exercise!.name}</Text>
                    <Text style={[styles.prDate, { color: colors.textMuted }]}>
                      {format(new Date(date), "d 'de' MMMM yyyy", { locale: es })}
                    </Text>
                  </View>
                  <View style={styles.prValues}>
                    <Text style={[styles.prWeight, { color: colors.primary }]}>{maxWeight} kg</Text>
                    <Text style={[styles.prReps, { color: colors.textSecondary }]}>
                      {maxReps} reps
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Métricas de Frecuencia Cardíaca Garmin */}
        {avgHR !== null && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              ❤️ Pulso medio de entrenamientos
            </Text>
            <Card>
              <View style={styles.hrStats}>
                <View style={styles.hrStat}>
                  <Text style={[styles.hrNum, { color: colors.error }]}>{avgHR}</Text>
                  <Text style={[styles.hrLabel, { color: colors.textSecondary }]}>
                    FC Media (bpm)
                  </Text>
                </View>
                <View style={styles.hrStat}>
                  <Text style={[styles.hrNum, { color: colors.error }]}>
                    {Math.max(...workoutsWithHR.map((w) => w.heartRateMax || 0))}
                  </Text>
                  <Text style={[styles.hrLabel, { color: colors.textSecondary }]}>
                    Pico Máx (bpm)
                  </Text>
                </View>
                <View style={styles.hrStat}>
                  <Text style={[styles.hrNum, { color: colors.error }]}>
                    {workoutsWithHR.length}
                  </Text>
                  <Text style={[styles.hrLabel, { color: colors.textSecondary }]}>
                    Sesiones con reloj
                  </Text>
                </View>
              </View>
            </Card>
          </View>
        )}

        {filteredWorkouts.length === 0 && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Sin actividad en este período
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Registra un entrenamiento para ver aquí el cálculo de volumen, distribución y récords.
            </Text>
          </Card>
        )}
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
  periodSelector: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    padding: 4,
    marginBottom: Spacing.md,
  },
  periodBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  periodText: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  summaryRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: 6,
  },
  summaryNum: { fontSize: 20, fontWeight: '800' },
  summaryLabel: { fontSize: 11, marginTop: 2, textAlign: 'center', fontWeight: '500' },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: Spacing.sm },
  alertCard: { marginBottom: Spacing.sm, borderWidth: 1 },
  alertText: { fontSize: 13, lineHeight: 18 },
  muscleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  muscleName: { width: 95, fontSize: 13, fontWeight: '500' },
  muscleBarBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', marginHorizontal: 8 },
  muscleBarFill: { height: '100%', borderRadius: 4 },
  musclePercent: { width: 36, fontSize: 12, textAlign: 'right', fontWeight: '600' },
  disclaimer: { fontSize: 11, marginTop: 8, lineHeight: 16 },
  prCard: { marginBottom: Spacing.sm },
  prRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prName: { fontSize: 14, fontWeight: '700' },
  prDate: { fontSize: 12, marginTop: 1 },
  prValues: { alignItems: 'flex-end' },
  prWeight: { fontSize: 16, fontWeight: '800' },
  prReps: { fontSize: 12 },
  hrStats: { flexDirection: 'row', justifyContent: 'space-around' },
  hrStat: { alignItems: 'center' },
  hrNum: { fontSize: 26, fontWeight: '800' },
  hrLabel: { fontSize: 11, marginTop: 2 },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: Spacing.xs },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
});
