import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { useWorkoutStore } from '../../store/workoutStore';
import { useRoutineStore } from '../../store/routineStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spacing, BorderRadius } from '../../constants/theme';
import { formatDuration } from '../../lib/workoutUtils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Workout } from '../../types';

export default function TrainScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { workouts, activeWorkout } = useWorkoutStore();
  const { routines } = useRoutineStore();

  const startFreeWorkout = () => {
    router.push('/workout/active?free=true' as any);
  };

  const startFromRoutine = (routineId: string, dayId: string) => {
    router.push(`/workout/active?routineId=${routineId}&dayId=${dayId}` as any);
  };

  const renderWorkout = ({ item }: { item: Workout }) => (
    <TouchableOpacity onPress={() => router.push(`/workout/${item.id}` as any)} activeOpacity={0.7}>
      <Card style={styles.workoutCard}>
        <View style={styles.workoutRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.workoutName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.workoutInfo, { color: colors.textSecondary }]}>
              {format(new Date(item.date), "d 'de' MMMM · ", { locale: es })}
              {formatDuration(item.durationSeconds)}
            </Text>
            <Text style={[styles.workoutVolume, { color: colors.textMuted }]}>
              {item.exercises.length} ejercicios ·{' '}
              {Math.round(item.totalVolume).toLocaleString('es')} kg movidos
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push(`/workout/active?repeatId=${item.id}` as any)}
            style={[
              styles.repeatBtn,
              { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
            ]}
          >
            <Ionicons name="repeat" size={16} color={colors.primary} />
            <Text style={[styles.repeatText, { color: colors.primary }]}>Repetir</Text>
          </TouchableOpacity>
        </View>
      </Card>
    </TouchableOpacity>
  );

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
          <Text style={[styles.title, { color: colors.text }]}>Entrenar</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Inicia tu sesión del día
          </Text>
        </View>

        {/* Banner de Entrenamiento activo */}
        {activeWorkout && (
          <TouchableOpacity
            onPress={() => router.push('/workout/active' as any)}
            style={[styles.activeBanner, { backgroundColor: colors.primary }]}
            activeOpacity={0.85}
          >
            <Ionicons name="barbell" size={24} color="#fff" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.activeName}>{activeWorkout.name}</Text>
              <Text style={styles.activeSub}>Entrenamiento activo · Toca para volver</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Botón rápido entrenamiento libre */}
        <View style={styles.quickStart}>
          <Button
            onPress={startFreeWorkout}
            title="Entrenamiento libre"
            size="lg"
            style={styles.freeBtn}
            icon={<Ionicons name="flash" size={20} color="#fff" />}
          />
        </View>

        {/* Selección rápida de rutinas guardadas */}
        {routines.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Tus Rutinas</Text>
            {routines.slice(0, 4).map((routine) => (
              <Card key={routine.id} style={styles.routineCard}>
                <Text style={[styles.routineName, { color: colors.text }]}>{routine.name}</Text>
                <Text style={[styles.routineInfo, { color: colors.textSecondary }]}>
                  Selecciona el día a entrenar:
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.daysRow}
                >
                  {routine.days.map((day) => (
                    <TouchableOpacity
                      key={day.id}
                      onPress={() => startFromRoutine(routine.id, day.id)}
                      style={[
                        styles.dayBtn,
                        {
                          backgroundColor: colors.primary + '18',
                          borderColor: colors.primary + '40',
                        },
                      ]}
                    >
                      <Text style={[styles.dayBtnText, { color: colors.primary }]}>{day.name}</Text>
                      <Text style={[styles.dayBtnSub, { color: colors.primary }]}>
                        {day.exercises.length} ej.
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </Card>
            ))}
          </View>
        )}

        {/* Historial de entrenamientos */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Historial de sesiones</Text>
          {workouts.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🏋️</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Sin entrenamientos registrados
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                Completa tu primera sesión para comenzar a registrar tus marcas y volumen.
              </Text>
            </Card>
          ) : (
            <FlatList
              data={workouts}
              keyExtractor={(item) => item.id}
              renderItem={renderWorkout}
              scrollEnabled={false}
            />
          )}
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
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  activeName: { color: '#fff', fontWeight: '800', fontSize: 16 },
  activeSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  quickStart: { marginBottom: Spacing.lg },
  freeBtn: { width: '100%' },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: Spacing.sm },
  routineCard: { marginBottom: Spacing.sm },
  routineName: { fontSize: 16, fontWeight: '700' },
  routineInfo: { fontSize: 12, marginTop: 2, marginBottom: Spacing.sm },
  daysRow: { marginTop: 4 },
  dayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    marginRight: 8,
    borderWidth: 1,
  },
  dayBtnText: { fontSize: 13, fontWeight: '700' },
  dayBtnSub: { fontSize: 11, marginTop: 2, opacity: 0.8 },
  workoutCard: { marginBottom: Spacing.sm },
  workoutRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  workoutName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  workoutInfo: { fontSize: 13, marginBottom: 2 },
  workoutVolume: { fontSize: 12 },
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: 4,
    flexShrink: 0,
  },
  repeatText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: Spacing.xs },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
});
