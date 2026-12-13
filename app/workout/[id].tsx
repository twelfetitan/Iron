import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useWorkoutStore } from '../../store/workoutStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { Spacing } from '../../constants/theme';
import { formatDuration } from '../../lib/workoutUtils';
import { MUSCLE_LABELS, MUSCLE_COLORS } from '../../constants/muscles';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { HEART_RATE_ZONES, formatHeartRateZoneTime } from '../../constants/heartRate';
import { HeartRateZone } from '../../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { workouts, deleteWorkout } = useWorkoutStore();
  const { getExerciseById } = useExerciseStore();

  const workout = workouts.find((w) => w.id === id);
  if (!workout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: colors.text }]}>
            Entrenamiento no encontrado
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 12 }}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleDelete = () => {
    showAlert('Eliminar entrenamiento', '¿Deseas eliminar este registro de entrenamiento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkout(workout.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View
        style={[
          styles.header,
          containerStyle,
          { borderBottomColor: colors.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {workout.name}
        </Text>
        <TouchableOpacity
          onPress={handleDelete}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={22} color={colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <Card style={styles.card}>
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            {format(new Date(workout.date), "EEEE, d 'de' MMMM yyyy", { locale: es })}
          </Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.primary }]}>
                {formatDuration(workout.durationSeconds)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Duración</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.secondary }]}>
                {Math.round(workout.totalVolume).toLocaleString('es')} kg
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Volumen</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.accent }]}>
                {workout.exercises.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Ejercicios</Text>
            </View>
          </View>
          {workout.heartRateAvg && (
            <View style={[styles.hrContainer, { borderTopColor: colors.border }]}>
              <View style={styles.hrRow}>
                <Ionicons name="heart" size={16} color={colors.error} />
                <Text style={[styles.hrText, { color: colors.textSecondary }]}>
                  Frecuencia cardíaca: media {workout.heartRateAvg} bpm · máx {workout.heartRateMax}{' '}
                  bpm · mín {workout.heartRateMin} bpm
                </Text>
              </View>

              {workout.heartRateZones && (
                <View style={styles.detailZonesSection}>
                  <View style={styles.detailZoneBar}>
                    {(['suave', 'moderada', 'intensa', 'maxima'] as HeartRateZone[]).map((key) => {
                      const totalSecs = Object.values(workout.heartRateZones || {}).reduce(
                        (a, b) => a + b,
                        0
                      );
                      const secs = workout.heartRateZones?.[key] || 0;
                      const pct = totalSecs > 0 ? (secs / totalSecs) * 100 : 0;
                      if (pct === 0) return null;
                      return (
                        <View
                          key={key}
                          style={{
                            flex: pct,
                            height: 6,
                            backgroundColor: HEART_RATE_ZONES[key].color,
                            borderRadius: 2,
                            marginHorizontal: 1,
                          }}
                        />
                      );
                    })}
                  </View>
                  <View style={styles.detailZoneLegend}>
                    {(['suave', 'moderada', 'intensa', 'maxima'] as HeartRateZone[]).map((key) => {
                      const secs = workout.heartRateZones?.[key] || 0;
                      if (secs === 0) return null;
                      return (
                        <Text
                          key={key}
                          style={[styles.detailZoneItem, { color: colors.textMuted }]}
                        >
                          <Text style={{ color: HEART_RATE_ZONES[key].color }}>● </Text>
                          {HEART_RATE_ZONES[key].label}: {formatHeartRateZoneTime(secs)}
                        </Text>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          )}
          {workout.notes ? (
            <View style={[styles.hrRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.hrText, { color: colors.textSecondary, fontStyle: 'italic' }]}>
                "{workout.notes}"
              </Text>
            </View>
          ) : null}
        </Card>

        {workout.muscleDistribution.length > 0 && (
          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Músculos trabajados</Text>
            {workout.muscleDistribution.slice(0, 6).map((inv) => (
              <View key={inv.muscle} style={styles.muscleRow}>
                <Text style={[styles.muscleName, { color: colors.text }]}>
                  {MUSCLE_LABELS[inv.muscle]}
                </Text>
                <View style={[styles.muscleBarBg, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.muscleBarFill,
                      {
                        width: `${inv.percentage}%`,
                        backgroundColor: MUSCLE_COLORS[inv.muscle] || colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.musclePercent, { color: colors.textSecondary }]}>
                  {inv.percentage}%
                </Text>
              </View>
            ))}
          </Card>
        )}

        {workout.exercises.map((wex) => {
          const exercise = getExerciseById(wex.exerciseId);
          if (!exercise) return null;
          const completedSets = wex.sets.filter((s) => s.isCompleted);
          return (
            <Card key={wex.id} style={styles.card}>
              <View style={styles.exHeader}>
                <MuscleSilhouette
                  primaryMuscle={exercise.primaryMuscle}
                  secondaryMuscles={exercise.secondaryMuscles}
                  size={42}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.exName, { color: colors.text }]}>{exercise.name}</Text>
                  <Text style={[styles.exInfo, { color: colors.textSecondary }]}>
                    {completedSets.length} series completadas ·{' '}
                    {MUSCLE_LABELS[exercise.primaryMuscle]}
                    {wex.heartRateAvg ? ` · ❤️ ${wex.heartRateAvg} bpm` : ''}
                  </Text>
                </View>
              </View>
              {completedSets.map((set, i) => (
                <View key={set.id} style={styles.setRow}>
                  <Text style={[styles.setNum, { color: colors.textMuted }]}>Serie {i + 1}</Text>
                  <Text style={[styles.setData, { color: colors.text }]}>
                    {set.weight} kg × {set.reps} reps
                  </Text>
                  <Text style={[styles.setVol, { color: colors.textMuted }]}>
                    {Math.round(set.weight * set.reps)} kg
                  </Text>
                </View>
              ))}
            </Card>
          );
        })}

        <TouchableOpacity
          style={[styles.repeatBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/workout/active?repeatId=${workout.id}` as any)}
        >
          <Ionicons name="repeat" size={20} color="#fff" />
          <Text style={styles.repeatText}>Repetir este entrenamiento</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFoundText: { fontSize: 18, marginBottom: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '700', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  scroll: { padding: Spacing.md, paddingBottom: 60 },
  card: { marginBottom: Spacing.md },
  date: { fontSize: 14, marginBottom: Spacing.md, textTransform: 'capitalize', fontWeight: '500' },
  stats: { flexDirection: 'row', justifyContent: 'space-around' },
  stat: { alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 2 },
  hrContainer: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1 },
  hrRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hrText: { fontSize: 13, flex: 1 },
  detailZonesSection: { marginTop: 8 },
  detailZoneBar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginVertical: 6,
    backgroundColor: 'rgba(150,150,150,0.1)',
  },
  detailZoneLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  detailZoneItem: { fontSize: 11, fontWeight: '500' },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: Spacing.sm },
  muscleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  muscleName: { width: 95, fontSize: 13, fontWeight: '500' },
  muscleBarBg: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', marginHorizontal: 8 },
  muscleBarFill: { height: '100%', borderRadius: 3 },
  musclePercent: { width: 36, fontSize: 12, textAlign: 'right', fontWeight: '600' },
  exHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: Spacing.sm },
  exName: { fontSize: 15, fontWeight: '700' },
  exInfo: { fontSize: 12 },
  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 10 },
  setNum: { width: 55, fontSize: 13, fontWeight: '600' },
  setData: { flex: 1, fontSize: 14, fontWeight: '700' },
  setVol: { fontSize: 12 },
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 14,
    gap: 10,
    marginTop: Spacing.sm,
  },
  repeatText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
