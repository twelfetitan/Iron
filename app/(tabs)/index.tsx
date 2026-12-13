import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { useWorkoutStore } from '../../store/workoutStore';
import { useBodyWeightStore } from '../../store/bodyWeightStore';
import { useBluetoothStore } from '../../store/bluetoothStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Card } from '../../components/ui/Card';
import { Spacing, BorderRadius } from '../../constants/theme';
import { formatDuration, getTodayString } from '../../lib/workoutUtils';
import { format, startOfWeek, addDays } from 'date-fns';
import { es } from 'date-fns/locale';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { isSmallMobile, containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { workouts, activeWorkout, getWorkoutsThisWeek } = useWorkoutStore();
  const { entries: weightEntries } = useBodyWeightStore();
  const { session: hrSession, connectedDevice } = useBluetoothStore();
  const { settings } = useSettingsStore();

  const workoutsThisWeek = getWorkoutsThisWeek();
  const latestWeight = weightEntries[0]?.weight;
  const today = getTodayString();
  const recentWorkouts = workouts.slice(0, 3);

  // Semana actual
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '¡Buenos días! 🌅';
    if (hour < 20) return '¡Buenas tardes! ☀️';
    return '¡Buenas noches! 🌙';
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text
            style={[styles.greeting, { color: colors.text, fontSize: isSmallMobile ? 19 : 22 }]}
            numberOfLines={1}
          >
            {greeting()}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            style={[styles.settingsBtn, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Entrenamiento activo */}
        {activeWorkout && (
          <TouchableOpacity
            onPress={() => router.push('/workout/active')}
            style={[styles.activeWorkoutBanner, { backgroundColor: colors.primary }]}
          >
            <View style={styles.activeWorkoutContent}>
              <Ionicons name="barbell" size={20} color="#fff" />
              <View style={{ marginLeft: 12, flex: 1, minWidth: 0 }}>
                <Text style={styles.activeWorkoutTitle} numberOfLines={1}>
                  {activeWorkout.name}
                </Text>
                <Text style={styles.activeWorkoutSub} numberOfLines={1}>
                  Entrenamiento en curso · Toca para continuar
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" style={{ flexShrink: 0 }} />
          </TouchableOpacity>
        )}

        {/* Frecuencia cardíaca */}
        {connectedDevice && hrSession && (
          <Card style={[styles.card, { borderColor: colors.error + '40' }]}>
            <View style={styles.hrRow}>
              <View style={styles.hrLeft}>
                <Ionicons name="heart" size={18} color={colors.error} />
                <Text style={[styles.hrLabel, { color: colors.textSecondary }]}>
                  {' '}
                  Frecuencia cardíaca
                </Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/garmin')}>
                <Text style={[styles.hrLink, { color: colors.primary }]}>Ver más</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.hrBpm, { color: colors.text }]}>
              {hrSession.currentBpm}{' '}
              <Text style={[styles.hrUnit, { color: colors.textSecondary }]}>bpm</Text>
            </Text>
          </Card>
        )}

        {/* Botón principal */}
        {!activeWorkout && (
          <TouchableOpacity
            onPress={() => router.push('/train')}
            style={[styles.startButton, { backgroundColor: colors.primary }]}
            activeOpacity={0.85}
          >
            <Ionicons name="barbell" size={28} color="#fff" />
            <Text style={styles.startButtonText}>Iniciar entrenamiento</Text>
          </TouchableOpacity>
        )}

        {/* Semana actual */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Esta semana</Text>
          <Card>
            <View style={styles.weekGrid}>
              {weekDays.map((day, i) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const hasWorkout = workouts.some((w) => w.date === dateStr);
                const isToday = dateStr === today;
                return (
                  <View key={i} style={styles.weekDay}>
                    <Text style={[styles.weekDayLabel, { color: colors.textMuted }]}>
                      {format(day, 'EEE', { locale: es }).slice(0, 2).toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.weekDayDot,
                        {
                          backgroundColor: hasWorkout
                            ? colors.primary
                            : isToday
                              ? colors.border
                              : 'transparent',
                          borderColor: isToday ? colors.primary : colors.border,
                          borderWidth: isToday ? 2 : 1,
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
            <View style={styles.weekStats}>
              <View style={styles.weekStat}>
                <Text style={[styles.weekStatNum, { color: colors.primary }]}>
                  {workoutsThisWeek.length}
                </Text>
                <Text style={[styles.weekStatLabel, { color: colors.textSecondary }]}>
                  de {settings.weeklyGoal}
                </Text>
                <Text style={[styles.weekStatDesc, { color: colors.textMuted }]}>entrenos</Text>
              </View>
              <View style={[styles.weekStatDivider, { backgroundColor: colors.border }]} />
              <View style={styles.weekStat}>
                <Text style={[styles.weekStatNum, { color: colors.secondary }]}>
                  {workoutsThisWeek.reduce((sum, w) => sum + Math.floor(w.durationSeconds / 60), 0)}
                </Text>
                <Text style={[styles.weekStatLabel, { color: colors.textSecondary }]}>min</Text>
                <Text style={[styles.weekStatDesc, { color: colors.textMuted }]}>entrenados</Text>
              </View>
              <View style={[styles.weekStatDivider, { backgroundColor: colors.border }]} />
              <View style={styles.weekStat}>
                <Text style={[styles.weekStatNum, { color: colors.accent }]}>
                  {workoutsThisWeek
                    .reduce((sum, w) => sum + Math.round(w.totalVolume), 0)
                    .toLocaleString('es')}
                </Text>
                <Text style={[styles.weekStatLabel, { color: colors.textSecondary }]}>kg</Text>
                <Text style={[styles.weekStatDesc, { color: colors.textMuted }]}>volumen</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Peso corporal */}
        {latestWeight && (
          <TouchableOpacity onPress={() => router.push('/weight')}>
            <Card style={styles.card}>
              <View style={styles.weightRow}>
                <View>
                  <Text style={[styles.weightLabel, { color: colors.textSecondary }]}>
                    Peso corporal
                  </Text>
                  <Text style={[styles.weightValue, { color: colors.text }]}>
                    {latestWeight} kg
                  </Text>
                </View>
                <Ionicons name="scale-outline" size={32} color={colors.textMuted} />
              </View>
            </Card>
          </TouchableOpacity>
        )}

        {/* Entrenamientos recientes */}
        {recentWorkouts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Recientes</Text>
              <TouchableOpacity onPress={() => router.push('/train')}>
                <Text style={[styles.sectionLink, { color: colors.primary }]}>Ver todos</Text>
              </TouchableOpacity>
            </View>
            {recentWorkouts.map((workout) => (
              <TouchableOpacity
                key={workout.id}
                onPress={() => router.push(`/workout/${workout.id}`)}
              >
                <Card style={styles.workoutCard}>
                  <View style={styles.workoutCardRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.workoutName, { color: colors.text }]}>
                        {workout.name}
                      </Text>
                      <Text style={[styles.workoutDate, { color: colors.textSecondary }]}>
                        {format(new Date(workout.date), "d 'de' MMMM", { locale: es })} ·{' '}
                        {formatDuration(workout.durationSeconds)}
                      </Text>
                      <Text style={[styles.workoutVolume, { color: colors.textMuted }]}>
                        {workout.exercises.length} ejercicios ·{' '}
                        {Math.round(workout.totalVolume).toLocaleString('es')} kg
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Accesos rápidos */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/stats')}
          >
            <Ionicons name="stats-chart" size={24} color={colors.secondary} />
            <Text style={[styles.quickActionLabel, { color: colors.text }]}>Estadísticas</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/garmin')}
          >
            <Ionicons name="watch" size={24} color={colors.primary} />
            <Text style={[styles.quickActionLabel, { color: colors.text }]}>Reloj</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickAction, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/weight')}
          >
            <Ionicons name="scale" size={24} color={colors.accent} />
            <Text style={[styles.quickActionLabel, { color: colors.text }]}>Peso</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: 8,
  },
  greeting: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5, flex: 1, minWidth: 0 },
  appName: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  activeWorkoutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    gap: 8,
  },
  activeWorkoutContent: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0 },
  activeWorkoutTitle: { color: '#fff', fontWeight: '700', fontSize: 15 },
  activeWorkoutSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  hrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  hrLeft: { flexDirection: 'row', alignItems: 'center' },
  hrLabel: { fontSize: 13 },
  hrLink: { fontSize: 13, fontWeight: '600' },
  hrBpm: { fontSize: 40, fontWeight: '800' },
  hrUnit: { fontSize: 20, fontWeight: '400' },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.lg,
    gap: 12,
  },
  startButtonText: { color: '#fff', fontSize: 18, fontWeight: '700', flexShrink: 1 },
  section: { marginBottom: Spacing.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  sectionLink: { fontSize: 14, fontWeight: '600' },
  weekGrid: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Spacing.md },
  weekDay: { alignItems: 'center', gap: 6 },
  weekDayLabel: { fontSize: 11, fontWeight: '600' },
  weekDayDot: { width: 30, height: 30, borderRadius: 15 },
  weekStats: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  weekStat: { alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: 4 },
  weekStatNum: { fontSize: 22, fontWeight: '800' },
  weekStatLabel: { fontSize: 13, fontWeight: '600' },
  weekStatDesc: { fontSize: 11 },
  weekStatDivider: { width: 1, height: 40 },
  card: { marginBottom: Spacing.md },
  weightRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weightLabel: { fontSize: 13, marginBottom: 4 },
  weightValue: { fontSize: 28, fontWeight: '700' },
  workoutCard: { marginBottom: Spacing.sm },
  workoutCardRow: { flexDirection: 'row', alignItems: 'center' },
  workoutName: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  workoutDate: { fontSize: 13, marginBottom: 2 },
  workoutVolume: { fontSize: 12 },
  quickActions: { flexDirection: 'row', gap: Spacing.sm },
  quickAction: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: 6,
    borderRadius: BorderRadius.lg,
    gap: 6,
  },
  quickActionLabel: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
});
