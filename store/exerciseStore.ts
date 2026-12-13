import { create } from 'zustand';
import { Exercise, MuscleGroup, EquipmentType, Difficulty } from '../types';
import {
  getAllExercises,
  insertExercise,
  updateExercise,
  deleteExercise,
  toggleFavoriteExercise,
  syncStandardExercises,
} from '../lib/database';
import { INITIAL_EXERCISES } from '../data/exercises';
import { markInitialized } from '../lib/database';

interface ExerciseFilters {
  search: string;
  muscle: MuscleGroup | 'todas';
  equipment: EquipmentType | 'todos';
  difficulty: Difficulty | 'todas';
  onlyFavorites: boolean;
}

interface ExerciseStore {
  exercises: Exercise[];
  filters: ExerciseFilters;
  isLoading: boolean;

  loadExercises: () => Promise<void>;
  addExercise: (exercise: Exercise) => Promise<void>;
  updateExercise: (exercise: Exercise) => Promise<void>;
  deleteExercise: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  setFilters: (filters: Partial<ExerciseFilters>) => void;
  resetFilters: () => void;
  getFilteredExercises: () => Exercise[];
  getExerciseById: (id: string) => Exercise | undefined;
  seedInitialData: () => Promise<void>;
}

const defaultFilters: ExerciseFilters = {
  search: '',
  muscle: 'todas',
  equipment: 'todos',
  difficulty: 'todas',
  onlyFavorites: false,
};

export const useExerciseStore = create<ExerciseStore>((set, get) => ({
  exercises: [],
  filters: defaultFilters,
  isLoading: false,

  loadExercises: async () => {
    set({ isLoading: true });
    try {
      const exercises = await getAllExercises();
      set({ exercises, isLoading: false });
    } catch (error) {
      console.error('Error loading exercises:', error);
      set({ isLoading: false });
    }
  },

  seedInitialData: async () => {
    try {
      const current = await getAllExercises();
      const needsSync =
        current.length === 0 || current.length > 90 || current.some((e) => e.emoji !== '');
      if (needsSync) {
        await syncStandardExercises(INITIAL_EXERCISES);
      }
      await markInitialized();
    } catch (error) {
      console.error('Error seeding exercises:', error);
    }
  },

  addExercise: async (exercise) => {
    await insertExercise(exercise);
    set((state) => ({ exercises: [...state.exercises, exercise] }));
  },

  updateExercise: async (exercise) => {
    await updateExercise(exercise);
    set((state) => ({
      exercises: state.exercises.map((e) => (e.id === exercise.id ? exercise : e)),
    }));
  },

  deleteExercise: async (id) => {
    await deleteExercise(id);
    set((state) => ({ exercises: state.exercises.filter((e) => e.id !== id) }));
  },

  toggleFavorite: async (id) => {
    const exercise = get().exercises.find((e) => e.id === id);
    if (!exercise) return;
    const newFavorite = !exercise.isFavorite;
    await toggleFavoriteExercise(id, newFavorite);
    set((state) => ({
      exercises: state.exercises.map((e) => (e.id === id ? { ...e, isFavorite: newFavorite } : e)),
    }));
  },

  setFilters: (filters) => {
    set((state) => ({ filters: { ...state.filters, ...filters } }));
  },

  resetFilters: () => {
    set({ filters: defaultFilters });
  },

  getFilteredExercises: () => {
    const { exercises, filters } = get();
    return exercises.filter((e) => {
      if (filters.search && !e.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      if (
        filters.muscle !== 'todas' &&
        e.primaryMuscle !== filters.muscle &&
        !e.secondaryMuscles.includes(filters.muscle as MuscleGroup)
      ) {
        return false;
      }
      if (filters.equipment !== 'todos' && e.equipment !== filters.equipment) {
        return false;
      }
      if (filters.difficulty !== 'todas' && e.difficulty !== filters.difficulty) {
        return false;
      }
      if (filters.onlyFavorites && !e.isFavorite) {
        return false;
      }
      return true;
    });
  },

  getExerciseById: (id) => {
    return get().exercises.find((e) => e.id === id);
  },
}));
