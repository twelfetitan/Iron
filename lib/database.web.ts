/**
 * Implementación web de la capa de datos usando IndexedDB.
 * Mismos exports que lib/database.ts para que los stores no cambien.
 */

import { Exercise, Workout, Routine, BodyWeightEntry, AppSettings } from '../types';

const DB_NAME = 'strongset';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('exercises')) {
        db.createObjectStore('exercises', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('routines')) {
        db.createObjectStore('routines', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('workouts')) {
        const ws = db.createObjectStore('workouts', { keyPath: 'id' });
        ws.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('body_weight')) {
        const bw = db.createObjectStore('body_weight', { keyPath: 'id' });
        bw.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txGet<T>(db: IDBDatabase, store: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

function txPut(db: IDBDatabase, store: string, value: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function txDelete(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function txClear(db: IDBDatabase, store: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function txGetOne<T>(db: IDBDatabase, store: string, key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

// ========== EXERCISES ==========

export async function getAllExercises(): Promise<Exercise[]> {
  const db = await openDB();
  const rows = await txGet<Exercise>(db, 'exercises');
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getExerciseById(id: string): Promise<Exercise | null> {
  const db = await openDB();
  return txGetOne<Exercise>(db, 'exercises', id);
}

export async function insertExercise(exercise: Exercise): Promise<void> {
  const db = await openDB();
  await txPut(db, 'exercises', exercise);
}

export async function updateExercise(exercise: Exercise): Promise<void> {
  await insertExercise(exercise);
}

export async function deleteExercise(id: string): Promise<void> {
  const db = await openDB();
  await txDelete(db, 'exercises', id);
}

export async function toggleFavoriteExercise(id: string, isFavorite: boolean): Promise<void> {
  const db = await openDB();
  const ex = await txGetOne<Exercise>(db, 'exercises', id);
  if (ex) await txPut(db, 'exercises', { ...ex, isFavorite });
}

// ========== ROUTINES ==========

export async function getAllRoutines(): Promise<Routine[]> {
  const db = await openDB();
  const rows = await txGet<Routine>(db, 'routines');
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteAllTemplateRoutines(): Promise<void> {
  const db = await openDB();
  const rows = await txGet<Routine>(db, 'routines');
  for (const r of rows) {
    if (r.isTemplate) await txDelete(db, 'routines', r.id);
  }
}

export async function insertRoutine(routine: Routine): Promise<void> {
  const db = await openDB();
  await txPut(db, 'routines', routine);
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await openDB();
  await txDelete(db, 'routines', id);
}

// ========== WORKOUTS ==========

export async function getAllWorkouts(): Promise<Workout[]> {
  const db = await openDB();
  const rows = await txGet<Workout>(db, 'workouts');
  return rows.sort(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
  );
}

export async function getWorkoutsByDateRange(
  startDate: string,
  endDate: string
): Promise<Workout[]> {
  const rows = await getAllWorkouts();
  return rows.filter((w) => w.date >= startDate && w.date <= endDate);
}

export async function insertWorkout(workout: Workout): Promise<void> {
  const db = await openDB();
  await txPut(db, 'workouts', workout);
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await openDB();
  await txDelete(db, 'workouts', id);
}

// ========== BODY WEIGHT ==========

export async function getAllBodyWeightEntries(): Promise<BodyWeightEntry[]> {
  const db = await openDB();
  const rows = await txGet<BodyWeightEntry>(db, 'body_weight');
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function insertBodyWeightEntry(entry: BodyWeightEntry): Promise<void> {
  const db = await openDB();
  await txPut(db, 'body_weight', entry);
}

export async function deleteBodyWeightEntry(id: string): Promise<void> {
  const db = await openDB();
  await txDelete(db, 'body_weight', id);
}

// ========== SETTINGS ==========

export async function getSetting(key: string): Promise<string | null> {
  const db = await openDB();
  const row = await txGetOne<{ key: string; value: string }>(db, 'settings', key);
  return row ? row.value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await openDB();
  await txPut(db, 'settings', { key, value });
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openDB();
  const rows = await txGet<{ key: string; value: string }>(db, 'settings');
  const map: Record<string, string> = {};
  rows.forEach((r) => {
    map[r.key] = r.value;
  });
  return {
    weightUnit: (map.weightUnit as 'kg' | 'lb') ?? 'kg',
    theme: (map.theme as 'dark' | 'light' | 'system') ?? 'dark',
    restTimerDefault: parseInt(map.restTimerDefault ?? '90'),
    autoRestTimer: map.autoRestTimer !== 'false',
    restTimerSound: map.restTimerSound === 'true',
    weeklyGoal: parseInt(map.weeklyGoal ?? '4'),
    bodyWeightGoal: map.bodyWeightGoal ? parseFloat(map.bodyWeightGoal) : undefined,
    language: 'es',
  };
}

// ========== SEED DATA ==========

export async function isFirstLaunch(): Promise<boolean> {
  const val = await getSetting('initialized');
  return val !== 'true';
}

export async function markInitialized(): Promise<void> {
  await setSetting('initialized', 'true');
}

export async function syncStandardExercises(curatedExercises: Exercise[]): Promise<void> {
  const db = await openDB();
  const existing = await txGet<Exercise>(db, 'exercises');
  // Elimina solo los no-custom
  for (const ex of existing) {
    if (!ex.isCustom) await txDelete(db, 'exercises', ex.id);
  }
  for (const ex of curatedExercises) {
    await txPut(db, 'exercises', ex);
  }
}

export async function clearAllData(): Promise<void> {
  const db = await openDB();
  await txClear(db, 'exercises');
  await txClear(db, 'routines');
  await txClear(db, 'workouts');
  await txClear(db, 'body_weight');
  await txClear(db, 'settings');
}

// stub — no se usa en web
export async function getDatabase(): Promise<any> {
  return null;
}
