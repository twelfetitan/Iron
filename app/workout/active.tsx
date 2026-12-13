import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Modal,
  FlatList,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useWorkoutStore } from '../../store/workoutStore';
import { useRoutineStore } from '../../store/routineStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { useBluetoothStore } from '../../store/bluetoothStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RestTimer } from '../../components/ui/RestTimer';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { HeartRateChart } from '../../components/ui/HeartRateChart';
import { Spacing, BorderRadius } from '../../constants/theme';
import {
  generateId,
  formatDuration,
  suggestNextWeight,
  calculateTotalVolume,
  calculateMuscleDistribution,
} from '../../lib/workoutUtils';
import { WorkoutExercise, WorkoutSet, Exercise, HeartRateSample } from '../../types';
import { MUSCLE_LABELS, MUSCLE_COLORS } from '../../constants/muscles';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function ActiveWorkoutScreen() {
  const { colors } = useTheme();
  const { isSmallMobile, containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const params = useLocalSearchParams<{
    free?: string;
    routineId?: string;
    dayId?: string;
    repeatId?: string;
  }>();

  const {
    activeWorkout,
    startWorkout,
    updateSetInActive,
    addSetToExercise,
    removeSetFromExercise,
    addExerciseToActive,
    removeExerciseFromActive,
    pauseWorkout,
    resumeWorkout,
    finishWorkout,
    cancelWorkout,
    workouts,
  } = useWorkoutStore();

  const { routines } = useRoutineStore();
  const { exercises, getExerciseById } = useExerciseStore();
  const { session: hrSession } = useBluetoothStore();
  const { settings } = useSettingsStore();

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [frozenDuration, setFrozenDuration] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restTimerKey, setRestTimerKey] = useState(0);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [finishNotes, setFinishNotes] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!activeWorkout) {
      initWorkout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeWorkout && !activeWorkout.isPaused && !showSummary) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkout?.isPaused, showSummary]);

  const initWorkout = () => {
    if (params.free) {
      startWorkout('Entrenamiento libre');
      return;
    }
    if (params.routineId && params.dayId) {
      const routine = routines.find((r) => r.id === params.routineId);
      const day = routine?.days.find((d) => d.id === params.dayId);
      if (routine && day) {
        const workoutExercises: WorkoutExercise[] = day.exercises.map((re) => ({
          id: generateId('wex'),
          exerciseId: re.exerciseId,
          order: re.order,
          notes: re.notes,
          sets: re.sets.map((rs, i) => ({
            id: generateId('ws'),
            exerciseId: re.exerciseId,
            setNumber: i + 1,
            reps: rs.targetReps,
            weight: rs.targetWeight,
            isCompleted: false,
            notes: '',
            timestamp: new Date().toISOString(),
          })),
        }));
        startWorkout(`${routine.name} - ${day.name}`, routine.id, day.id, workoutExercises);
        return;
      }
    }
    if (params.repeatId) {
      const prevWorkout = workouts.find((w) => w.id === params.repeatId);
      if (prevWorkout) {
        const workoutExercises: WorkoutExercise[] = prevWorkout.exercises.map((ex) => ({
          ...ex,
          id: generateId('wex'),
          sets: ex.sets.map((s) => ({
            ...s,
            id: generateId('ws'),
            isCompleted: false,
            timestamp: new Date().toISOString(),
          })),
        }));
        startWorkout(`${prevWorkout.name} (Repetición)`, undefined, undefined, workoutExercises);
        return;
      }
    }
    startWorkout('Entrenamiento libre');
  };

  const handleCompleteSet = (exerciseId: string, setId: string) => {
    updateSetInActive(exerciseId, setId, {
      isCompleted: true,
      timestamp: new Date().toISOString(),
    });
    try {
      Vibration.vibrate(60);
    } catch {}
    if (settings.autoRestTimer) {
      setRestTimerKey((k) => k + 1);
      setShowRestTimer(true);
    }
  };

  const handleUncompleteSet = (exerciseId: string, setId: string) => {
    updateSetInActive(exerciseId, setId, { isCompleted: false });
  };

  const handleAddSet = (exercise: WorkoutExercise) => {
    const lastSet = exercise.sets[exercise.sets.length - 1];
    const newSet: WorkoutSet = {
      id: generateId('ws'),
      exerciseId: exercise.exerciseId,
      setNumber: exercise.sets.length + 1,
      reps: lastSet?.reps || 10,
      weight: lastSet?.weight || 0,
      isCompleted: false,
      notes: '',
      timestamp: new Date().toISOString(),
    };
    addSetToExercise(exercise.id, newSet);
  };

  const handleAddExercise = (exercise: Exercise) => {
    const workoutExercise: WorkoutExercise = {
      id: generateId('wex'),
      exerciseId: exercise.id,
      order: (activeWorkout?.exercises.length ?? 0) + 1,
      notes: '',
      sets: [
        {
          id: generateId('ws'),
          exerciseId: exercise.id,
          setNumber: 1,
          reps: 10,
          weight: 0,
          isCompleted: false,
          notes: '',
          timestamp: new Date().toISOString(),
        },
      ],
    };
    addExerciseToActive(workoutExercise);
    setShowExercisePicker(false);
    setExerciseSearch('');
  };

  const openSummaryScreen = () => {
    // Detener el cronómetro de inmediato para no acumular tiempo en el resumen
    const finalSeconds = elapsedSeconds;
    setFrozenDuration(finalSeconds);
    if (timerRef.current) clearInterval(timerRef.current);
    setShowSummary(true);
  };

  const handleFinish = async () => {
    if (!activeWorkout) return;
    const completedSets = activeWorkout.exercises.flatMap((ex) =>
      ex.sets.filter((s) => s.isCompleted)
    );
    if (completedSets.length === 0) {
      showAlert('Sin series completadas', '¿Deseas finalizar sin haber completado ninguna serie?', [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Finalizar de todos modos',
          style: 'destructive',
          onPress: () => openSummaryScreen(),
        },
      ]);
      return;
    }
    openSummaryScreen();
  };

  const enrichExercisesWithHeartRate = (
    workoutExercises: WorkoutExercise[],
    samples: HeartRateSample[]
  ): WorkoutExercise[] => {
    if (!samples || samples.length === 0) return workoutExercises;

    return workoutExercises.map((ex) => {
      const completedSets = ex.sets.filter((s) => s.isCompleted && s.timestamp);
      if (completedSets.length === 0) return ex;

      const timestamps = completedSets.map((s) => new Date(s.timestamp).getTime());
      const minTime = Math.min(...timestamps) - 30000;
      const maxTime = Math.max(...timestamps) + 45000;

      const matching = samples.filter((s) => {
        const t = new Date(s.timestamp).getTime();
        return t >= minTime && t <= maxTime;
      });

      if (matching.length === 0) return ex;

      const avg = Math.round(matching.reduce((sum, s) => sum + s.bpm, 0) / matching.length);
      const max = Math.max(...matching.map((s) => s.bpm));

      return {
        ...ex,
        heartRateAvg: avg,
        heartRateMax: max,
      };
    });
  };

  const finishAndGoBack = async () => {
    if (!activeWorkout) return;

    let exercisesToSave = activeWorkout.exercises;
    if (hrSession?.samples && hrSession.samples.length > 0) {
      exercisesToSave = enrichExercisesWithHeartRate(activeWorkout.exercises, hrSession.samples);
    }

    const hrData = hrSession
      ? {
          avg: hrSession.avgBpm,
          max: hrSession.maxBpm,
          min: hrSession.minBpm,
          zones: hrSession.zoneSeconds,
          exercises: exercisesToSave,
          durationSeconds: frozenDuration || elapsedSeconds,
        }
      : {
          exercises: exercisesToSave,
          durationSeconds: frozenDuration || elapsedSeconds,
        };

    await finishWorkout(finishNotes, hrData);
    router.replace('/(tabs)/train' as any);
  };

  const handleCancel = () => {
    showAlert('Cancelar sesión', '¿Seguro que deseas descartar el entrenamiento actual?', [
      { text: 'Continuar entrenando', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          cancelWorkout();
          router.replace('/(tabs)/train' as any);
        },
      },
    ]);
  };

  const filteredExercises = exercises.filter((e) =>
    exerciseSearch ? e.name.toLowerCase().includes(exerciseSearch.toLowerCase()) : true
  );

  if (!activeWorkout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.loading}>
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Preparando entrenamiento...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // PANTALLA COMPLETA DE RESUMEN DEL ENTRENAMIENTO
  // ==========================================
  if (showSummary && activeWorkout) {
    const totalVolume = calculateTotalVolume(activeWorkout.exercises);
    const muscleDistribution = calculateMuscleDistribution(
      activeWorkout.exercises,
      exercises as any
    );
    const completedSetsCount = activeWorkout.exercises.flatMap((ex) =>
      ex.sets.filter((s) => s.isCompleted)
    ).length;
    const totalSetsCount = activeWorkout.exercises.flatMap((ex) => ex.sets).length;

    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        {/* Header con botón volver a entrenar */}
        <View style={[styles.summaryHeader, containerStyle, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setShowSummary(false)}
            style={styles.summaryBackBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.summaryHeaderTitle, { color: colors.text }]} numberOfLines={1}>
            Resumen del entrenamiento
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          style={styles.summaryScroll}
          contentContainerStyle={[
            styles.summaryScrollContent,
            containerStyle,
            { paddingHorizontal: horizontalPadding },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero de felicitación */}
          <View style={styles.summaryHero}>
            <View style={[styles.trophyCircle, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="trophy" size={38} color={colors.primary} />
            </View>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>
              ¡Entrenamiento completado!
            </Text>
            <Text style={[styles.summarySubtitle, { color: colors.textSecondary }]}>
              {activeWorkout.name} · {format(new Date(), "d 'de' MMMM yyyy, HH:mm", { locale: es })}
            </Text>
          </View>

          {/* Grid de 4 tarjetas estadísticas */}
          <View style={styles.summaryGrid}>
            <View
              style={[
                styles.summaryMetricCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.metricIconRow}>
                <Ionicons name="time-outline" size={18} color={colors.primary} />
                <Text style={[styles.summaryMetricLabel, { color: colors.textMuted }]}>
                  DURACIÓN
                </Text>
              </View>
              <Text style={[styles.summaryMetricValue, { color: colors.text }]}>
                {formatDuration(frozenDuration || elapsedSeconds)}
              </Text>
            </View>

            <View
              style={[
                styles.summaryMetricCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.metricIconRow}>
                <Ionicons name="barbell-outline" size={18} color={colors.secondary} />
                <Text style={[styles.summaryMetricLabel, { color: colors.textMuted }]}>
                  VOLUMEN TOTAL
                </Text>
              </View>
              <Text style={[styles.summaryMetricValue, { color: colors.text }]}>
                {Math.round(totalVolume).toLocaleString('es')}{' '}
                <Text style={styles.summaryMetricUnit}>kg</Text>
              </Text>
            </View>

            <View
              style={[
                styles.summaryMetricCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.metricIconRow}>
                <Ionicons name="checkmark-done-circle-outline" size={18} color={colors.accent} />
                <Text style={[styles.summaryMetricLabel, { color: colors.textMuted }]}>
                  SERIES COMPLETADAS
                </Text>
              </View>
              <Text style={[styles.summaryMetricValue, { color: colors.text }]}>
                {completedSetsCount}{' '}
                <Text style={styles.summaryMetricUnit}>de {totalSetsCount}</Text>
              </Text>
            </View>

            <View
              style={[
                styles.summaryMetricCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.metricIconRow}>
                <Ionicons name="heart-outline" size={18} color={colors.error} />
                <Text style={[styles.summaryMetricLabel, { color: colors.textMuted }]}>
                  PULSO MEDIO
                </Text>
              </View>
              <Text
                style={[
                  styles.summaryMetricValue,
                  { color: hrSession ? colors.error : colors.textMuted },
                ]}
              >
                {hrSession?.avgBpm ? `${hrSession.avgBpm} ` : '-- '}
                <Text style={styles.summaryMetricUnit}>bpm</Text>
              </Text>
            </View>
          </View>

          {/* Gráfica de pulso si hubo sensor conectado */}
          {hrSession && (
            <View style={styles.summarySection}>
              <Text style={[styles.summarySectionTitle, { color: colors.text }]}>
                Frecuencia cardíaca en sesión
              </Text>
              <HeartRateChart
                samples={hrSession.samples}
                zoneSeconds={hrSession.zoneSeconds}
                avgBpm={hrSession.avgBpm}
                maxBpm={hrSession.maxBpm}
                minBpm={hrSession.minBpm}
              />
            </View>
          )}

          {/* Distribución muscular */}
          {muscleDistribution.length > 0 && (
            <Card style={styles.summaryCard}>
              <Text
                style={[
                  styles.summarySectionTitle,
                  { color: colors.text, marginBottom: Spacing.sm },
                ]}
              >
                Músculos trabajados
              </Text>
              {muscleDistribution.slice(0, 5).map((inv) => (
                <View key={inv.muscle} style={styles.summaryMuscleRow}>
                  <Text style={[styles.summaryMuscleName, { color: colors.text }]}>
                    {MUSCLE_LABELS[inv.muscle]}
                  </Text>
                  <View style={[styles.summaryMuscleBarBg, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.summaryMuscleBarFill,
                        {
                          width: `${inv.percentage}%`,
                          backgroundColor: MUSCLE_COLORS[inv.muscle] || colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.summaryMusclePercent, { color: colors.textSecondary }]}>
                    {inv.percentage}%
                  </Text>
                </View>
              ))}
            </Card>
          )}

          {/* Desglose de ejercicios y series */}
          <View style={styles.summarySection}>
            <Text style={[styles.summarySectionTitle, { color: colors.text }]}>
              Ejercicios registrados ({activeWorkout.exercises.length})
            </Text>
            {activeWorkout.exercises.map((wex) => {
              const exercise = getExerciseById(wex.exerciseId);
              if (!exercise) return null;
              const completed = wex.sets.filter((s) => s.isCompleted);
              const exAvgHr = hrSession?.samples
                ? enrichExercisesWithHeartRate([wex], hrSession.samples)[0]?.heartRateAvg
                : undefined;

              return (
                <Card key={wex.id} style={styles.summaryExCard}>
                  <View style={styles.summaryExHeader}>
                    <MuscleSilhouette
                      primaryMuscle={exercise.primaryMuscle}
                      secondaryMuscles={exercise.secondaryMuscles}
                      size={40}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.summaryExName, { color: colors.text }]}>
                        {exercise.name}
                      </Text>
                      <Text style={[styles.summaryExMeta, { color: colors.textSecondary }]}>
                        {completed.length} de {wex.sets.length} series completadas
                        {exAvgHr ? ` · ❤️ ${exAvgHr} bpm` : ''}
                      </Text>
                    </View>
                  </View>
                  {completed.map((s, idx) => (
                    <View key={s.id} style={styles.summarySetRow}>
                      <Text style={[styles.summarySetNum, { color: colors.textMuted }]}>
                        Serie {idx + 1}
                      </Text>
                      <Text style={[styles.summarySetData, { color: colors.text }]}>
                        {s.weight} kg × {s.reps} reps
                      </Text>
                      <Text style={[styles.summarySetVol, { color: colors.textMuted }]}>
                        {Math.round(s.weight * s.reps)} kg
                      </Text>
                    </View>
                  ))}
                </Card>
              );
            })}
          </View>

          {/* Notas de la sesión */}
          <Card style={styles.summaryCard}>
            <Text
              style={[styles.summarySectionTitle, { color: colors.text, marginBottom: Spacing.xs }]}
            >
              Notas de la sesión
            </Text>
            <TextInput
              style={[
                styles.summaryNotesInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
              value={finishNotes}
              onChangeText={setFinishNotes}
              placeholder="Sensaciones generales, dolor o notas de progreso..."
              placeholderTextColor={colors.textMuted}
              multiline
            />
          </Card>

          {/* Botones de acción */}
          <View style={styles.summaryActionButtons}>
            <Button
              onPress={finishAndGoBack}
              title="Guardar entrenamiento"
              size="lg"
              style={{ width: '100%', marginBottom: Spacing.sm }}
            />
            <Button
              onPress={() => setShowSummary(false)}
              title="Continuar entrenando"
              variant="ghost"
              size="md"
              style={{ width: '100%' }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header del entrenamiento */}
      <View
        style={[
          styles.workoutHeader,
          containerStyle,
          { borderBottomColor: colors.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        <TouchableOpacity
          onPress={handleCancel}
          style={{ flexShrink: 0 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={colors.error} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.workoutName, { color: colors.text }]} numberOfLines={1}>
            {activeWorkout.name}
          </Text>
          <Text style={[styles.timer, { color: colors.primary }]}>
            {formatDuration(elapsedSeconds)}
          </Text>
        </View>
        <View style={styles.headerRight}>
          {hrSession && (
            <View style={styles.hrBadge}>
              <Ionicons name="heart" size={14} color={colors.error} />
              <Text style={[styles.hrBadgeText, { color: colors.error }]}>
                {hrSession.currentBpm}
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => (activeWorkout.isPaused ? resumeWorkout() : pauseWorkout())}
            style={[
              styles.pauseBtn,
              { borderColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            <Ionicons
              name={activeWorkout.isPaused ? 'play' : 'pause'}
              size={18}
              color={colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Temporizador de descanso */}
        <RestTimer
          key={restTimerKey}
          defaultSeconds={settings.restTimerDefault}
          soundEnabled={settings.restTimerSound}
          visible={showRestTimer}
          onDismiss={() => setShowRestTimer(false)}
          onComplete={() => {
            setShowRestTimer(false);
          }}
        />

        {/* Lista de ejercicios activos */}
        {activeWorkout.exercises.map((workoutExercise) => {
          const exercise = getExerciseById(workoutExercise.exerciseId);
          if (!exercise) return null;

          const completedSets = workoutExercise.sets.filter((s) => s.isCompleted).length;

          // Sugerencia de peso basada en histórico
          const getSuggestion = () => {
            const histWorkouts = workouts.slice(0, 5);
            for (const hw of histWorkouts) {
              const prevEx = hw.exercises.find((e) => e.exerciseId === workoutExercise.exerciseId);
              if (prevEx && prevEx.sets.length > 0) {
                const lastSet = prevEx.sets.find((s) => s.isCompleted);
                if (lastSet) {
                  const allDone = prevEx.sets.every((s) => s.isCompleted);
                  return suggestNextWeight(
                    lastSet.weight,
                    lastSet.reps,
                    lastSet.reps,
                    allDone,
                    2.5
                  );
                }
              }
            }
            return null;
          };

          const suggestion = getSuggestion();

          return (
            <Card key={workoutExercise.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <MuscleSilhouette
                  primaryMuscle={exercise.primaryMuscle}
                  secondaryMuscles={exercise.secondaryMuscles}
                  size={46}
                />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
                  <Text style={[styles.exerciseInfo, { color: colors.textSecondary }]}>
                    {MUSCLE_LABELS[exercise.primaryMuscle]} · {completedSets}/
                    {workoutExercise.sets.length} completadas
                  </Text>
                  {suggestion && (
                    <Text style={[styles.suggestion, { color: colors.secondary }]}>
                      💡 Sugerido: {suggestion.suggestedWeight} kg ({suggestion.reason})
                    </Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => removeExerciseFromActive(workoutExercise.id)}>
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>

              {/* Encabezado de columnas */}
              <View style={[styles.setHeader, { gap: isSmallMobile ? 4 : 6 }]}>
                <Text
                  style={[
                    styles.setHeaderText,
                    {
                      color: colors.textMuted,
                      width: isSmallMobile ? 24 : 28,
                      textAlign: 'center',
                    },
                  ]}
                >
                  #
                </Text>
                <Text
                  style={[
                    styles.setHeaderText,
                    { color: colors.textMuted, flex: 1, minWidth: 0, textAlign: 'center' },
                  ]}
                >
                  PESO (KG)
                </Text>
                <Text
                  style={[
                    styles.setHeaderText,
                    { color: colors.textMuted, flex: 1, minWidth: 0, textAlign: 'center' },
                  ]}
                >
                  REPS
                </Text>
                <Text
                  style={[
                    styles.setHeaderText,
                    {
                      color: colors.textMuted,
                      width: isSmallMobile ? 64 : 76,
                      textAlign: 'center',
                    },
                  ]}
                >
                  ESTADO
                </Text>
              </View>

              {/* Filas de series */}
              {workoutExercise.sets.map((set, setIndex) => (
                <View
                  key={set.id}
                  style={[
                    styles.setRow,
                    { gap: isSmallMobile ? 4 : 6 },
                    set.isCompleted && { backgroundColor: colors.success + '15' },
                  ]}
                >
                  <Text
                    style={[
                      styles.setNum,
                      { color: colors.textMuted, width: isSmallMobile ? 24 : 28 },
                    ]}
                  >
                    {setIndex + 1}
                  </Text>

                  <TextInput
                    style={[
                      styles.setInput,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.surface,
                        height: isSmallMobile ? 38 : 42,
                        fontSize: isSmallMobile ? 14 : 16,
                      },
                    ]}
                    value={set.weight === 0 ? '' : String(set.weight)}
                    onChangeText={(v) => {
                      const num = parseFloat(v.replace(',', '.')) || 0;
                      updateSetInActive(workoutExercise.id, set.id, { weight: num });
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    editable={!set.isCompleted}
                  />

                  <TextInput
                    style={[
                      styles.setInput,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.surface,
                        height: isSmallMobile ? 38 : 42,
                        fontSize: isSmallMobile ? 14 : 16,
                      },
                    ]}
                    value={set.reps === 0 ? '' : String(set.reps)}
                    onChangeText={(v) => {
                      const num = parseInt(v) || 0;
                      updateSetInActive(workoutExercise.id, set.id, { reps: num });
                    }}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    editable={!set.isCompleted}
                  />

                  <TouchableOpacity
                    onPress={() => {
                      if (set.isCompleted) {
                        handleUncompleteSet(workoutExercise.id, set.id);
                      } else {
                        handleCompleteSet(workoutExercise.id, set.id);
                      }
                    }}
                    style={[
                      styles.completeBtn,
                      {
                        width: isSmallMobile ? 38 : 44,
                        height: isSmallMobile ? 38 : 42,
                        backgroundColor: set.isCompleted ? colors.success : 'transparent',
                        borderColor: set.isCompleted ? colors.success : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={isSmallMobile ? 18 : 20}
                      color={set.isCompleted ? '#fff' : colors.textMuted}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => removeSetFromExercise(workoutExercise.id, set.id)}
                    style={[styles.removeSetBtn, { width: isSmallMobile ? 22 : 26 }]}
                  >
                    <Ionicons name="remove-circle-outline" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              ))}

              {/* Botón añadir serie */}
              <TouchableOpacity
                onPress={() => handleAddSet(workoutExercise)}
                style={[styles.addSetBtn, { borderColor: colors.border }]}
              >
                <Ionicons name="add" size={16} color={colors.primary} />
                <Text style={[styles.addSetText, { color: colors.primary }]}>Añadir serie</Text>
              </TouchableOpacity>
            </Card>
          );
        })}

        {/* Botón añadir nuevo ejercicio */}
        <TouchableOpacity
          onPress={() => setShowExercisePicker(true)}
          style={[
            styles.addExerciseBtn,
            { borderColor: colors.primary, backgroundColor: colors.primary + '10' },
          ]}
        >
          <Ionicons name="add-circle" size={24} color={colors.primary} />
          <Text style={[styles.addExerciseText, { color: colors.primary }]}>
            Añadir ejercicio a la sesión
          </Text>
        </TouchableOpacity>

        {/* Botón finalizar */}
        <Button
          onPress={handleFinish}
          title="Finalizar entrenamiento"
          size="lg"
          style={styles.finishBtn}
        />
      </ScrollView>

      {/* Modal selector de ejercicios */}
      <Modal visible={showExercisePicker} animationType="slide" presentationStyle="pageSheet">
        <View
          style={[styles.pickerContainer, containerStyle, { backgroundColor: colors.background }]}
        >
          <View style={[styles.pickerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Seleccionar ejercicio</Text>
            <TouchableOpacity
              onPress={() => {
                setShowExercisePicker(false);
                setExerciseSearch('');
              }}
            >
              <Ionicons name="close" size={26} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View
            style={[
              styles.pickerSearch,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.pickerSearchInput, { color: colors.text }]}
              placeholder="Buscar ejercicio..."
              placeholderTextColor={colors.textMuted}
              value={exerciseSearch}
              onChangeText={setExerciseSearch}
              autoFocus
            />
          </View>
          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => handleAddExercise(item)}
                style={[styles.pickerItem, { borderBottomColor: colors.border }]}
              >
                <MuscleSilhouette
                  primaryMuscle={item.primaryMuscle}
                  secondaryMuscles={item.secondaryMuscles}
                  size={44}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.pickerItemName, { color: colors.text }]}>{item.name}</Text>
                  <Text style={[styles.pickerItemMuscle, { color: colors.textSecondary }]}>
                    {MUSCLE_LABELS[item.primaryMuscle]}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16 },
  workoutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    width: '100%',
  },
  headerCenter: { flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 8 },
  workoutName: { fontSize: 15, fontWeight: '700' },
  timer: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  hrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(244,67,54,0.15)',
  },
  hrBadgeText: { fontSize: 13, fontWeight: '700' },
  pauseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: Spacing.md, paddingBottom: 110 },
  exerciseCard: { marginBottom: Spacing.md, padding: Spacing.md },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    gap: 10,
  },
  exerciseEmoji: { fontSize: 26 },
  exerciseName: { fontSize: 16, fontWeight: '700' },
  exerciseInfo: { fontSize: 12, marginTop: 2 },
  suggestion: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  setHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, paddingHorizontal: 4 },
  setHeaderText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    marginBottom: 4,
    gap: 6,
  },
  setNum: { width: 28, fontSize: 14, fontWeight: '600', textAlign: 'center', flexShrink: 0 },
  setInput: {
    flex: 1,
    minWidth: 0,
    height: 42,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  completeBtn: {
    width: 44,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  removeSetBtn: { width: 26, alignItems: 'center', flexShrink: 0 },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    gap: 6,
    marginTop: 6,
  },
  addSetText: { fontSize: 13, fontWeight: '700' },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginBottom: Spacing.md,
    gap: 10,
  },
  addExerciseText: { fontSize: 16, fontWeight: '700', flexShrink: 1 },
  finishBtn: { marginBottom: Spacing.md },
  pickerContainer: { flex: 1 },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
  },
  pickerTitle: { fontSize: 18, fontWeight: '700' },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.md,
    paddingHorizontal: Spacing.sm,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  pickerSearchInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  pickerItemName: { fontSize: 15, fontWeight: '600' },
  pickerItemMuscle: { fontSize: 12, marginTop: 2 },
  // Estilos de la pantalla completa de Resumen
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  summaryBackBtn: {
    padding: 6,
    borderRadius: 8,
  },
  summaryHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  summaryScroll: {
    flex: 1,
  },
  summaryScrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  summaryHero: {
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  trophyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  summaryTitle: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  summarySubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  summaryMetricCard: {
    flex: 1,
    minWidth: '47%',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },
  metricIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  summaryMetricLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  summaryMetricValue: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  summaryMetricUnit: {
    fontSize: 13,
    fontWeight: '500',
  },
  summarySection: {
    marginBottom: Spacing.lg,
  },
  summarySectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
    padding: Spacing.md,
  },
  summaryMuscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryMuscleName: {
    width: 95,
    fontSize: 13,
    fontWeight: '500',
  },
  summaryMuscleBarBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  summaryMuscleBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  summaryMusclePercent: {
    width: 36,
    fontSize: 12,
    textAlign: 'right',
    fontWeight: '600',
  },
  summaryExCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  summaryExHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  summaryExName: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryExMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  summarySetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 10,
  },
  summarySetNum: {
    width: 55,
    fontSize: 13,
    fontWeight: '600',
  },
  summarySetData: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  summarySetVol: {
    fontSize: 12,
  },
  summaryNotesInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    minHeight: 70,
    fontSize: 14,
  },
  summaryActionButtons: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
});
