import * as SQLite from 'expo-sqlite';
import { Exercise, Workout, Routine, BodyWeightEntry, AppSettings } from '../types';

let db: SQLite.SQLiteDatabase;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('strongset.db');
    await initializeDatabase(db);
  }
  return db;
}

async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      primary_muscle TEXT NOT NULL,
      secondary_muscles TEXT NOT NULL,
      muscle_involvement TEXT NOT NULL,
      equipment TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      description TEXT NOT NULL,
      emoji TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      days TEXT NOT NULL,
      is_template INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      routine_id TEXT,
      routine_day_id TEXT,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      exercises TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      heart_rate_avg INTEGER,
      heart_rate_max INTEGER,
      heart_rate_min INTEGER,
      heart_rate_zones TEXT,
      heart_rate_samples TEXT,
      total_volume REAL NOT NULL DEFAULT 0,
      muscle_distribution TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS body_weight (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      weight REAL NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
    CREATE INDEX IF NOT EXISTS idx_body_weight_date ON body_weight(date);
    CREATE INDEX IF NOT EXISTS idx_exercises_primary_muscle ON exercises(primary_muscle);
  `);

  // Migración segura para tablas existentes
  try {
    await db.execAsync('ALTER TABLE workouts ADD COLUMN heart_rate_zones TEXT;');
  } catch {}
}

// ========== EXERCISES ==========

export async function getAllExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>('SELECT * FROM exercises ORDER BY name ASC');
  return rows.map(rowToExercise);
}

export async function getExerciseById(id: string): Promise<Exercise | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>('SELECT * FROM exercises WHERE id = ?', [id]);
  return row ? rowToExercise(row) : null;
}

export async function insertExercise(exercise: Exercise): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO exercises 
     (id, name, primary_muscle, secondary_muscles, muscle_involvement, equipment, difficulty, description, emoji, is_favorite, is_custom, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      exercise.id,
      exercise.name,
      exercise.primaryMuscle,
      JSON.stringify(exercise.secondaryMuscles),
      JSON.stringify(exercise.muscleInvolvement),
      exercise.equipment,
      exercise.difficulty,
      exercise.description,
      exercise.emoji,
      exercise.isFavorite ? 1 : 0,
      exercise.isCustom ? 1 : 0,
      exercise.createdAt,
      exercise.updatedAt,
    ]
  );
}

export async function updateExercise(exercise: Exercise): Promise<void> {
  await insertExercise(exercise);
}

export async function deleteExercise(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM exercises WHERE id = ?', [id]);
}

export async function toggleFavoriteExercise(id: string, isFavorite: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE exercises SET is_favorite = ? WHERE id = ?', [isFavorite ? 1 : 0, id]);
}

function rowToExercise(row: any): Exercise {
  return {
    id: row.id,
    name: row.name,
    primaryMuscle: row.primary_muscle,
    secondaryMuscles: JSON.parse(row.secondary_muscles),
    muscleInvolvement: JSON.parse(row.muscle_involvement),
    equipment: row.equipment,
    difficulty: row.difficulty,
    description: row.description,
    emoji: row.emoji,
    isFavorite: row.is_favorite === 1,
    isCustom: row.is_custom === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ========== ROUTINES ==========

export async function getAllRoutines(): Promise<Routine[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>('SELECT * FROM routines ORDER BY created_at DESC');
  return rows.map(rowToRoutine);
}

export async function deleteAllTemplateRoutines(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM routines WHERE is_template = 1');
}

export async function insertRoutine(routine: Routine): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO routines (id, name, description, days, is_template, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      routine.id,
      routine.name,
      routine.description,
      JSON.stringify(routine.days),
      routine.isTemplate ? 1 : 0,
      routine.createdAt,
      routine.updatedAt,
    ]
  );
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM routines WHERE id = ?', [id]);
}

function rowToRoutine(row: any): Routine {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    days: JSON.parse(row.days),
    isTemplate: row.is_template === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ========== WORKOUTS ==========

export async function getAllWorkouts(): Promise<Workout[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM workouts ORDER BY date DESC, start_time DESC'
  );
  return rows.map(rowToWorkout);
}

export async function getWorkoutsByDateRange(
  startDate: string,
  endDate: string
): Promise<Workout[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM workouts WHERE date >= ? AND date <= ? ORDER BY date DESC',
    [startDate, endDate]
  );
  return rows.map(rowToWorkout);
}

export async function insertWorkout(workout: Workout): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO workouts 
     (id, name, routine_id, routine_day_id, date, start_time, end_time, duration_seconds, exercises, notes,
      heart_rate_avg, heart_rate_max, heart_rate_min, heart_rate_zones, heart_rate_samples, total_volume, muscle_distribution, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      workout.id,
      workout.name,
      workout.routineId ?? null,
      workout.routineDayId ?? null,
      workout.date,
      workout.startTime,
      workout.endTime ?? null,
      workout.durationSeconds,
      JSON.stringify(workout.exercises),
      workout.notes,
      workout.heartRateAvg ?? null,
      workout.heartRateMax ?? null,
      workout.heartRateMin ?? null,
      workout.heartRateZones ? JSON.stringify(workout.heartRateZones) : null,
      null, // No almacenamos el array masivo de muestras para ahorrar espacio
      workout.totalVolume,
      JSON.stringify(workout.muscleDistribution),
      new Date().toISOString(),
    ]
  );
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', [id]);
}

function rowToWorkout(row: any): Workout {
  return {
    id: row.id,
    name: row.name,
    routineId: row.routine_id ?? undefined,
    routineDayId: row.routine_day_id ?? undefined,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time ?? undefined,
    durationSeconds: row.duration_seconds,
    exercises: JSON.parse(row.exercises),
    notes: row.notes,
    heartRateAvg: row.heart_rate_avg ?? undefined,
    heartRateMax: row.heart_rate_max ?? undefined,
    heartRateMin: row.heart_rate_min ?? undefined,
    heartRateZones: row.heart_rate_zones ? JSON.parse(row.heart_rate_zones) : undefined,
    heartRateSamples: undefined,
    totalVolume: row.total_volume,
    muscleDistribution: JSON.parse(row.muscle_distribution),
  };
}

// ========== BODY WEIGHT ==========

export async function getAllBodyWeightEntries(): Promise<BodyWeightEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM body_weight ORDER BY date DESC, created_at DESC'
  );
  return rows.map((row) => ({
    id: row.id,
    date: row.date,
    weight: row.weight,
    notes: row.notes,
    createdAt: row.created_at,
  }));
}

export async function insertBodyWeightEntry(entry: BodyWeightEntry): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO body_weight (id, date, weight, notes, created_at) VALUES (?, ?, ?, ?, ?)',
    [entry.id, entry.date, entry.weight, entry.notes, entry.createdAt]
  );
}

export async function deleteBodyWeightEntry(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM body_weight WHERE id = ?', [id]);
}

// ========== SETTINGS ==========

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>('SELECT key, value FROM settings');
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
  const db = await getDatabase();
  await db.execAsync('DELETE FROM exercises WHERE is_custom = 0;');
  for (const ex of curatedExercises) {
    await insertExercise(ex);
  }
}

export async function clearAllData(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM exercises WHERE is_custom = 0;
    DELETE FROM exercises WHERE is_custom = 1;
    DELETE FROM routines;
    DELETE FROM workouts;
    DELETE FROM body_weight;
    DELETE FROM settings;
  `);
}
