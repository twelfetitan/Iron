import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useRoutineStore } from '../../store/routineStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spacing, BorderRadius } from '../../constants/theme';
import { MUSCLE_LABELS } from '../../constants/muscles';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';

export default function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { getRoutineById, duplicateRoutine, deleteRoutine } = useRoutineStore();
  const { getExerciseById } = useExerciseStore();

  const routine = getRoutineById(id);
  if (!routine) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={{ color: colors.text, fontSize: 16 }}>Rutina no encontrada</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={{ color: colors.primary, marginTop: 12, fontWeight: '700' }}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleDelete = () => {
    showAlert('Eliminar rutina', `¿Deseas eliminar "${routine.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteRoutine(routine.id);
          router.back();
        },
      },
    ]);
  };

  const startDay = (dayId: string) => {
    router.push(`/workout/active?routineId=${routine.id}&dayId=${dayId}` as any);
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
          {routine.name}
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
          <Text style={[styles.name, { color: colors.text }]}>{routine.name}</Text>
          {routine.description ? (
            <Text style={[styles.desc, { color: colors.textSecondary }]}>
              {routine.description}
            </Text>
          ) : null}
          <Text style={[styles.badge, { color: colors.primary }]}>
            {routine.days.length}{' '}
            {routine.days.length === 1 ? 'día de entrenamiento' : 'días de entrenamiento'}
          </Text>
        </Card>

        {routine.days.map((day) => (
          <Card key={day.id} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                <Text style={[styles.dayName, { color: colors.text }]}>{day.name}</Text>
                <Text style={[styles.dayCount, { color: colors.textMuted }]}>
                  {day.exercises.length} ejercicios
                </Text>
              </View>
              <Button
                onPress={() => startDay(day.id)}
                title="Iniciar Día"
                size="sm"
                style={{ flexShrink: 0 }}
                icon={<Ionicons name="play" size={14} color="#fff" />}
              />
            </View>

            {day.exercises.map((rex) => {
              const ex = getExerciseById(rex.exerciseId);
              if (!ex) return null;
              return (
                <View key={rex.id} style={[styles.exRow, { borderTopColor: colors.border }]}>
                  <MuscleSilhouette
                    primaryMuscle={ex.primaryMuscle}
                    secondaryMuscles={ex.secondaryMuscles}
                    size={38}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.exName, { color: colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.exDetails, { color: colors.textSecondary }]}>
                      {rex.sets.length} series · {MUSCLE_LABELS[ex.primaryMuscle]}
                    </Text>
                  </View>
                </View>
              );
            })}
          </Card>
        ))}

        <TouchableOpacity
          onPress={() => duplicateRoutine(routine.id)}
          style={[
            styles.duplicateBtn,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <Ionicons name="copy-outline" size={18} color={colors.primary} />
          <Text style={[styles.duplicateText, { color: colors.primary }]}>
            Duplicar esta rutina como plantilla base
          </Text>
        </TouchableOpacity>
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  scroll: { padding: Spacing.md, paddingBottom: 60 },
  card: { marginBottom: Spacing.md },
  name: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  desc: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  badge: { fontSize: 13, fontWeight: '700' },
  dayCard: { marginBottom: Spacing.md },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  dayName: { fontSize: 17, fontWeight: '700' },
  dayCount: { fontSize: 12, marginTop: 2 },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 10,
  },
  exName: { fontSize: 14, fontWeight: '600' },
  exDetails: { fontSize: 12, marginTop: 2 },
  duplicateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    gap: 8,
    marginTop: Spacing.xs,
  },
  duplicateText: { fontSize: 14, fontWeight: '700' },
});
