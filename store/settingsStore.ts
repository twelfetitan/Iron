import { create } from 'zustand';
import { AppSettings } from '../types';
import { getSettings, setSetting } from '../lib/database';

interface SettingsStore {
  settings: AppSettings;
  isLoading: boolean;

  loadSettings: () => Promise<void>;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;
}

const defaultSettings: AppSettings = {
  weightUnit: 'kg',
  theme: 'dark',
  restTimerDefault: 90,
  autoRestTimer: true,
  restTimerSound: false,
  weeklyGoal: 4,
  language: 'es',
};

export const useSettingsStore = create<SettingsStore>((set) => ({
  settings: defaultSettings,
  isLoading: false,

  loadSettings: async () => {
    set({ isLoading: true });
    try {
      const settings = await getSettings();
      set({ settings, isLoading: false });
    } catch (error) {
      console.error('Error loading settings:', error);
      set({ isLoading: false });
    }
  },

  updateSetting: async (key, value) => {
    await setSetting(key, String(value));
    set((state) => ({
      settings: { ...state.settings, [key]: value },
    }));
  },
}));
