import { WorkoutExercise, MuscleInvolvement, MuscleGroup } from '../types';

// Calcula el volumen total de un entrenamiento (peso x reps)
export function calculateTotalVolume(exercises: WorkoutExercise[]): number {
  return exercises.reduce((total, ex) => {
    return (
      total +
      ex.sets.reduce((setTotal, set) => {
        if (!set.isCompleted) return setTotal;
        return setTotal + set.weight * set.reps;
      }, 0)
    );
  }, 0);
}

// Calcula la distribución muscular de un entrenamiento
export function calculateMuscleDistribution(
  workoutExercises: WorkoutExercise[],
  allExercises: { id: string; muscleInvolvement: MuscleInvolvement[] }[]
): MuscleInvolvement[] {
  const muscleVolume: Partial<Record<MuscleGroup, number>> = {};
  let totalVolume = 0;

  workoutExercises.forEach((wex) => {
    const exercise = allExercises.find((e) => e.id === wex.exerciseId);
    if (!exercise) return;

    const exVolume = wex.sets.reduce((sum, set) => {
      if (!set.isCompleted) return sum;
      return sum + set.weight * set.reps;
    }, 0);

    if (exVolume === 0) return;
    totalVolume += exVolume;

    exercise.muscleInvolvement.forEach((inv) => {
      const contribution = exVolume * (inv.percentage / 100);
      muscleVolume[inv.muscle] = (muscleVolume[inv.muscle] || 0) + contribution;
    });
  });

  if (totalVolume === 0) return [];

  return Object.entries(muscleVolume)
    .map(([muscle, volume]) => ({
      muscle: muscle as MuscleGroup,
      percentage: Math.round((volume! / totalVolume) * 100),
    }))
    .sort((a, b) => b.percentage - a.percentage);
}

// Sugiere el peso para la siguiente sesión
export function suggestNextWeight(
  lastWeight: number,
  lastReps: number,
  targetReps: number,
  completedAllSets: boolean,
  increment: number = 2.5
): { suggestedWeight: number; reason: string } {
  if (completedAllSets && lastReps >= targetReps) {
    return {
      suggestedWeight: lastWeight + increment,
      reason: `Completaste todas las series. ¡Sube ${increment} kg!`,
    };
  } else if (!completedAllSets || lastReps < targetReps * 0.8) {
    const newWeight = Math.max(0, lastWeight - increment);
    return {
      suggestedWeight: newWeight,
      reason: `No completaste las repeticiones objetivo. Mantén o baja el peso.`,
    };
  }
  return {
    suggestedWeight: lastWeight,
    reason: `Mantén el mismo peso y trata de completar todas las repeticiones.`,
  };
}

// Formatea la duración en segundos a string legible
export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m ${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

// Formatea el peso
export function formatWeight(weight: number, unit: 'kg' | 'lb' = 'kg'): string {
  if (unit === 'lb') {
    return `${(weight * 2.20462).toFixed(1)} lb`;
  }
  return `${weight} kg`;
}

// Genera un ID único
export function generateId(prefix: string = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Obtiene la fecha de hoy en formato YYYY-MM-DD
export function getTodayString(): string {
  return new Date().toISOString().split('T')[0];
}

// Obtiene el inicio de la semana actual
export function getWeekStart(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(now.setDate(diff));
}
