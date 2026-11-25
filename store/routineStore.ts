import { create } from 'zustand';
import { Routine } from '../types';
import { getAllRoutines, insertRoutine, deleteRoutine, deleteAllTemplateRoutines } from '../lib/database';
import { ROUTINE_TEMPLATES } from '../data/routineTemplates';

interface RoutineStore {
  routines: Routine[];
  isLoading: boolean;

  loadRoutines: () => Promise<void>;
  addRoutine: (routine: Routine) => Promise<void>;
  updateRoutine: (routine: Routine) => Promise<void>;
  deleteRoutine: (id: string) => Promise<void>;
  duplicateRoutine: (id: string) => Promise<void>;
  seedTemplates: () => Promise<void>;
  getRoutineById: (id: string) => Routine | undefined;
}

export const useRoutineStore = create<RoutineStore>((set, get) => ({
  routines: [],
  isLoading: false,

  loadRoutines: async () => {
    set({ isLoading: true });
    try {
      // Elimina cualquier rutina plantilla que hubiera quedado guardada previamente en SQLite
      await deleteAllTemplateRoutines();
      const routines = await getAllRoutines();
      set({ routines: routines.filter((r) => !r.isTemplate), isLoading: false });
    } catch (error) {
      console.error('Error loading routines:', error);
      set({ isLoading: false });
    }
  },

  seedTemplates: async () => {
    // Las rutinas por defecto se han deshabilitado para empezar con lista limpia.
    // El usuario puede crear sus propias rutinas o importar plantillas cuando lo desee.
  },

  addRoutine: async (routine) => {
    await insertRoutine(routine);
    set((state) => ({ routines: [routine, ...state.routines] }));
  },

  updateRoutine: async (routine) => {
    await insertRoutine(routine);
    set((state) => ({
      routines: state.routines.map((r) => (r.id === routine.id ? routine : r)),
    }));
  },

  deleteRoutine: async (id) => {
    await deleteRoutine(id);
    set((state) => ({ routines: state.routines.filter((r) => r.id !== id) }));
  },

  duplicateRoutine: async (id) => {
    const routine = get().routines.find((r) => r.id === id);
    if (!routine) return;
    const newRoutine: Routine = {
      ...routine,
      id: `routine_${Date.now()}`,
      name: `${routine.name} (copia)`,
      isTemplate: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await insertRoutine(newRoutine);
    set((state) => ({ routines: [newRoutine, ...state.routines] }));
  },

  getRoutineById: (id) => {
    return get().routines.find((r) => r.id === id);
  },
}));
