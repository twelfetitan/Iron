import { create } from 'zustand';
import { BodyWeightEntry } from '../types';
import {
  getAllBodyWeightEntries,
  insertBodyWeightEntry,
  deleteBodyWeightEntry,
} from '../lib/database';

interface BodyWeightStore {
  entries: BodyWeightEntry[];
  isLoading: boolean;

  loadEntries: () => Promise<void>;
  addEntry: (entry: BodyWeightEntry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  getLatestWeight: () => number | undefined;
  getWeightGoal: () => number | undefined;
  weightGoal: number | undefined;
  setWeightGoal: (goal: number | undefined) => void;
}

export const useBodyWeightStore = create<BodyWeightStore>((set, get) => ({
  entries: [],
  isLoading: false,
  weightGoal: undefined,

  loadEntries: async () => {
    set({ isLoading: true });
    try {
      const entries = await getAllBodyWeightEntries();
      set({ entries, isLoading: false });
    } catch (error) {
      console.error('Error loading body weight:', error);
      set({ isLoading: false });
    }
  },

  addEntry: async (entry) => {
    await insertBodyWeightEntry(entry);
    set((state) => ({ entries: [entry, ...state.entries] }));
  },

  deleteEntry: async (id) => {
    await deleteBodyWeightEntry(id);
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }));
  },

  getLatestWeight: () => {
    const entries = get().entries;
    return entries.length > 0 ? entries[0].weight : undefined;
  },

  getWeightGoal: () => get().weightGoal,

  setWeightGoal: (goal) => {
    set({ weightGoal: goal });
  },
}));
