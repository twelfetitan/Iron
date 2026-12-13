import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useExerciseStore } from '../../store/exerciseStore';
import { useWorkoutStore } from '../../store/workoutStore';
import { Card } from '../../components/ui/Card';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { Spacing } from '../../constants/theme';
import { MUSCLE_LABELS, MUSCLE_COLORS } from '../../constants/muscles';
import { EQUIPMENT_LABELS, DIFFICULTY_LABELS, DIFFICULTY_COLORS } from '../../constants/equipment';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { getExerciseById, toggleFavorite, deleteExercise } = useExerciseStore();
  const { workouts } = useWorkoutStore();

  const exercise = getExerciseById(id);
  if (!exercise) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={[{ color: colors.text, fontSize: 16 }]}>Ejercicio no encontrado</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={{ color: colors.primary, marginTop: 12, fontWeight: '700' }}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Historial de series en este ejercicio
  const history = workouts
    .flatMap((w) =>
      w.exercises
        .filter((ex) => ex.exerciseId === id)
        .flatMap((ex) =>
          ex.sets
            .filter((s) => s.isCompleted)
            .map((s) => ({
              date: w.date,
              weight: s.weight,
              reps: s.reps,
              volume: s.weight * s.reps,
            }))
        )
    )
    .slice(0, 20);

  const maxWeight = history.length > 0 ? Math.max(...history.map((h) => h.weight)) : 0;
  const maxReps = history.length > 0 ? Math.max(...history.map((h) => h.reps)) : 0;

  const handleDelete = () => {
    if (!exercise.isCustom) {
      showAlert(
        'Aviso',
        'Solo se pueden eliminar los ejercicios personalizados creados por el usuario.'
      );
      return;
    }
    showAlert('Eliminar ejercicio', '¿Estás seguro de que deseas eliminar este ejercicio?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteExercise(id);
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
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          Detalle de Ejercicio
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => toggleFavorite(id)}
            style={styles.iconBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={exercise.isFavorite ? 'heart' : 'heart-outline'}
              size={24}
              color={exercise.isFavorite ? colors.error : colors.textSecondary}
            />
          </TouchableOpacity>
          {exercise.isCustom && (
            <TouchableOpacity
              onPress={handleDelete}
              style={styles.iconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={22} color={colors.error} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        {/* Cabecera principal */}
        <View style={styles.mainInfo}>
          <MuscleSilhouette
            primaryMuscle={exercise.primaryMuscle}
            secondaryMuscles={exercise.secondaryMuscles}
            size={110}
          />
          <Text style={[styles.name, { color: colors.text }]}>{exercise.name}</Text>
          <View style={styles.badges}>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor:
                    (DIFFICULTY_COLORS[exercise.difficulty] || colors.primary) + '25',
                  borderColor: DIFFICULTY_COLORS[exercise.difficulty] || colors.primary,
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: DIFFICULTY_COLORS[exercise.difficulty] || colors.primary },
                ]}
              >
                {DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                {EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment}
              </Text>
            </View>
            {exercise.isCustom && (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: colors.primary + '20', borderColor: colors.primary },
                ]}
              >
                <Text style={[styles.badgeText, { color: colors.primary }]}>Personalizado</Text>
              </View>
            )}
          </View>
        </View>

        {/* Reparto e implicación muscular */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Implicación Muscular</Text>
          <Text style={[styles.primaryMuscle, { color: colors.primary }]}>
            Principal: {MUSCLE_LABELS[exercise.primaryMuscle] || exercise.primaryMuscle}
          </Text>
          {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
            <Text style={[styles.secondaryMuscles, { color: colors.textSecondary }]}>
              Secundarios: {exercise.secondaryMuscles.map((m) => MUSCLE_LABELS[m] || m).join(', ')}
            </Text>
          )}
          <View style={styles.muscleList}>
            {exercise.muscleInvolvement.map((inv) => (
              <View key={inv.muscle} style={styles.muscleRow}>
                <Text style={[styles.muscleName, { color: colors.text }]}>
                  {MUSCLE_LABELS[inv.muscle] || inv.muscle}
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
          </View>
        </Card>

        {/* Descripción e instrucciones */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Técnica y Ejecución</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {exercise.description}
          </Text>
        </Card>

        {/* Mejores marcas en la app */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Tus Récords Personales</Text>
          <View style={styles.records}>
            <View style={styles.record}>
              <Text style={[styles.recordNum, { color: colors.primary }]}>
                {maxWeight > 0 ? `${maxWeight} kg` : '--'}
              </Text>
              <Text style={[styles.recordLabel, { color: colors.textMuted }]}>Peso Máximo</Text>
            </View>
            <View style={styles.record}>
              <Text style={[styles.recordNum, { color: colors.secondary }]}>
                {maxReps > 0 ? maxReps : '--'}
              </Text>
              <Text style={[styles.recordLabel, { color: colors.textMuted }]}>Máx Reps</Text>
            </View>
            <View style={styles.record}>
              <Text style={[styles.recordNum, { color: colors.accent }]}>{history.length}</Text>
              <Text style={[styles.recordLabel, { color: colors.textMuted }]}>
                Series Registradas
              </Text>
            </View>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 4, marginLeft: 12 },
  scroll: { padding: Spacing.md, paddingBottom: 60 },
  mainInfo: { alignItems: 'center', marginBottom: Spacing.lg },
  emoji: { fontSize: 64, marginBottom: Spacing.xs },
  name: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: Spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  card: { marginBottom: Spacing.md },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: Spacing.sm },
  primaryMuscle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  secondaryMuscles: { fontSize: 13, marginBottom: Spacing.sm },
  muscleList: { marginTop: Spacing.sm },
  muscleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  muscleName: { width: 95, fontSize: 13, fontWeight: '500' },
  muscleBarBg: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', marginHorizontal: 8 },
  muscleBarFill: { height: '100%', borderRadius: 3 },
  musclePercent: { width: 36, fontSize: 12, textAlign: 'right', fontWeight: '600' },
  description: { fontSize: 14, lineHeight: 22 },
  records: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: Spacing.xs },
  record: { alignItems: 'center' },
  recordNum: { fontSize: 22, fontWeight: '800' },
  recordLabel: { fontSize: 11, marginTop: 4 },
});
