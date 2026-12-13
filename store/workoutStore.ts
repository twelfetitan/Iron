import { create } from 'zustand';
import { Workout, WorkoutExercise, WorkoutSet, HeartRateZone } from '../types';
import { getAllWorkouts, insertWorkout, deleteWorkout } from '../lib/database';
import { calculateMuscleDistribution, calculateTotalVolume } from '../lib/workoutUtils';
import { saveWorkoutToHealthKit } from '../lib/healthKit';
import { useExerciseStore } from './exerciseStore';

interface ActiveWorkout {
  id: string;
  name: string;
  routineId?: string;
  routineDayId?: string;
  startTime: string;
  exercises: WorkoutExercise[];
  notes: string;
  isPaused: boolean;
  pausedAt?: string;
  totalPausedSeconds: number;
}

interface WorkoutStore {
  workouts: Workout[];
  activeWorkout: ActiveWorkout | null;
  isLoading: boolean;

  loadWorkouts: () => Promise<void>;
  startWorkout: (
    name: string,
    routineId?: string,
    routineDayId?: string,
    exercises?: WorkoutExercise[]
  ) => void;
  updateActiveWorkout: (updates: Partial<ActiveWorkout>) => void;
  addExerciseToActive: (exercise: WorkoutExercise) => void;
  updateSetInActive: (exerciseId: string, setId: string, updates: Partial<WorkoutSet>) => void;
  addSetToExercise: (exerciseId: string, set: WorkoutSet) => void;
  removeSetFromExercise: (exerciseId: string, setId: string) => void;
  removeExerciseFromActive: (exerciseId: string) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  finishWorkout: (
    notes?: string,
    hrData?: {
      avg?: number;
      max?: number;
      min?: number;
      zones?: Record<HeartRateZone, number>;
      samples?: any[];
      exercises?: WorkoutExercise[];
      durationSeconds?: number;
    }
  ) => Promise<Workout>;
  cancelWorkout: () => void;
  deleteWorkout: (id: string) => Promise<void>;
  getWorkoutsByDate: (date: string) => Workout[];
  getWorkoutsThisWeek: () => Workout[];
  getWorkoutsThisMonth: () => Workout[];
  exercises?: any[];
}

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  workouts: [],
  activeWorkout: null,
  isLoading: false,

  loadWorkouts: async () => {
    set({ isLoading: true });
    try {
      const workouts = await getAllWorkouts();
      set({ workouts, isLoading: false });
    } catch (error) {
      console.error('Error loading workouts:', error);
      set({ isLoading: false });
    }
  },

  startWorkout: (name, routineId, routineDayId, exercises = []) => {
    const id = `workout_${Date.now()}`;
    set({
      activeWorkout: {
        id,
        name,
        routineId,
        routineDayId,
        startTime: new Date().toISOString(),
        exercises,
        notes: '',
        isPaused: false,
        totalPausedSeconds: 0,
      },
    });
  },

  updateActiveWorkout: (updates) => {
    set((state) => ({
      activeWorkout: state.activeWorkout ? { ...state.activeWorkout, ...updates } : null,
    }));
  },

  addExerciseToActive: (exercise) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: [...state.activeWorkout.exercises, exercise],
        },
      };
    });
  },

  updateSetInActive: (exerciseId, setId, updates) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: state.activeWorkout.exercises.map((ex) =>
            ex.id === exerciseId
              ? {
                  ...ex,
                  sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...updates } : s)),
                }
              : ex
          ),
        },
      };
    });
  },

  addSetToExercise: (exerciseId, set_) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: state.activeWorkout.exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, sets: [...ex.sets, set_] } : ex
          ),
        },
      };
    });
  },

  removeSetFromExercise: (exerciseId, setId) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: state.activeWorkout.exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) } : ex
          ),
        },
      };
    });
  },

  removeExerciseFromActive: (exerciseId) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: state.activeWorkout.exercises.filter((ex) => ex.id !== exerciseId),
        },
      };
    });
  },

  pauseWorkout: () => {
    set((state) => ({
      activeWorkout: state.activeWorkout
        ? { ...state.activeWorkout, isPaused: true, pausedAt: new Date().toISOString() }
        : null,
    }));
  },

  resumeWorkout: () => {
    set((state) => {
      if (!state.activeWorkout || !state.activeWorkout.pausedAt) return state;
      const pausedSeconds = Math.floor(
        (Date.now() - new Date(state.activeWorkout.pausedAt).getTime()) / 1000
      );
      return {
        activeWorkout: {
          ...state.activeWorkout,
          isPaused: false,
          pausedAt: undefined,
          totalPausedSeconds: state.activeWorkout.totalPausedSeconds + pausedSeconds,
        },
      };
    });
  },

  finishWorkout: async (notes = '', hrData = {}) => {
    const { activeWorkout } = get();
    if (!activeWorkout) throw new Error('No hay entrenamiento activo');

    const endTime = new Date().toISOString();
    const totalSeconds =
      hrData.durationSeconds !== undefined
        ? hrData.durationSeconds
        : Math.floor(
            (new Date(endTime).getTime() - new Date(activeWorkout.startTime).getTime()) / 1000
          ) - activeWorkout.totalPausedSeconds;

    const exercises = useExerciseStore.getState().exercises;
    const exercisesToSave = hrData.exercises || activeWorkout.exercises;
    const muscleDistribution = calculateMuscleDistribution(exercisesToSave, exercises as any);
    const totalVolume = calculateTotalVolume(exercisesToSave);

    const workout: Workout = {
      id: activeWorkout.id,
      name: activeWorkout.name,
      routineId: activeWorkout.routineId,
      routineDayId: activeWorkout.routineDayId,
      date: activeWorkout.startTime.split('T')[0],
      startTime: activeWorkout.startTime,
      endTime,
      durationSeconds: totalSeconds,
      exercises: exercisesToSave,
      notes: notes || activeWorkout.notes,
      heartRateAvg: hrData.avg,
      heartRateMax: hrData.max,
      heartRateMin: hrData.min,
      heartRateZones: hrData.zones,
      heartRateSamples: undefined,
      totalVolume,
      muscleDistribution,
    };

    await insertWorkout(workout);

    // Attempt to sync to Apple Health (iOS only). Wrapped in try/catch so
    // a HealthKit failure never prevents the workout from being saved locally.
    try {
      await saveWorkoutToHealthKit(workout);
    } catch {
      // HealthKit errors are non-fatal
    }

    set((state) => ({
      workouts: [workout, ...state.workouts],
      activeWorkout: null,
    }));

    return workout;
  },

  cancelWorkout: () => {
    set({ activeWorkout: null });
  },

  deleteWorkout: async (id) => {
    await deleteWorkout(id);
    set((state) => ({ workouts: state.workouts.filter((w) => w.id !== id) }));
  },

  getWorkoutsByDate: (date) => {
    return get().workouts.filter((w) => w.date === date);
  },

  getWorkoutsThisWeek: () => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return get().workouts.filter((w) => new Date(w.date) >= weekStart);
  },

  getWorkoutsThisMonth: () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return get().workouts.filter((w) => new Date(w.date) >= monthStart);
  },

  get exercises() {
    return [];
  },
}));
