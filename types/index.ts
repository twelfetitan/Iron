// ============================================================
// TIPOS PRINCIPALES DE STRONGSET
// ============================================================

export type MuscleGroup =
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'biceps'
  | 'triceps'
  | 'cuadriceps'
  | 'femoral'
  | 'gluteo'
  | 'gemelos'
  | 'core'
  | 'antebrazo'
  | 'cuello'
  | 'movilidad'
  | 'cardio';

export type EquipmentType =
  | 'barra'
  | 'mancuernas'
  | 'polea'
  | 'maquina'
  | 'kettlebell'
  | 'peso_corporal'
  | 'banda_elastica'
  | 'otro';

export type Difficulty = 'principiante' | 'intermedio' | 'avanzado';

export type HeartRateZone = 'suave' | 'moderada' | 'intensa' | 'maxima';

// Implicación muscular
export interface MuscleInvolvement {
  muscle: MuscleGroup;
  percentage: number;
}

// Ejercicio
export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  muscleInvolvement: MuscleInvolvement[];
  equipment: EquipmentType;
  difficulty: Difficulty;
  description: string;
  emoji: string;
  isFavorite: boolean;
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
}

// Serie dentro de una rutina
export interface RoutineSet {
  id: string;
  targetReps: number;
  targetWeight: number;
  restSeconds: number;
  notes: string;
}

// Ejercicio dentro de un día de rutina
export interface RoutineExercise {
  id: string;
  exerciseId: string;
  order: number;
  sets: RoutineSet[];
  notes: string;
  weightIncrement: number; // en kg
}

// Día de entrenamiento dentro de una rutina
export interface RoutineDay {
  id: string;
  name: string;
  order: number;
  exercises: RoutineExercise[];
}

// Rutina
export interface Routine {
  id: string;
  name: string;
  description: string;
  days: RoutineDay[];
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
}

// Serie completada en un entrenamiento
export interface WorkoutSet {
  id: string;
  exerciseId: string;
  setNumber: number;
  reps: number;
  weight: number;
  rir?: number; // Reps In Reserve
  isCompleted: boolean;
  notes: string;
  timestamp: string;
}

// Ejercicio completado en un entrenamiento
export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  order: number;
  sets: WorkoutSet[];
  notes: string;
  heartRateAvg?: number;
  heartRateMax?: number;
}

// Entrenamiento completo
export interface Workout {
  id: string;
  name: string;
  routineId?: string;
  routineDayId?: string;
  date: string;
  startTime: string;
  endTime?: string;
  durationSeconds: number;
  exercises: WorkoutExercise[];
  notes: string;
  // Frecuencia cardíaca
  heartRateAvg?: number;
  heartRateMax?: number;
  heartRateMin?: number;
  heartRateZones?: Record<HeartRateZone, number>;
  heartRateSamples?: HeartRateSample[];
  // Volumen
  totalVolume: number;
  muscleDistribution: MuscleInvolvement[];
}

// Muestra de frecuencia cardíaca
export interface HeartRateSample {
  timestamp: string;
  bpm: number;
}

// Registro de peso corporal
export interface BodyWeightEntry {
  id: string;
  date: string;
  weight: number; // en kg
  notes: string;
  createdAt: string;
}

// Récord personal
export interface PersonalRecord {
  exerciseId: string;
  maxWeight: number;
  maxReps: number;
  maxVolume: number;
  date: string;
}

// Objetivo semanal
export interface WeeklyGoal {
  targetWorkouts: number;
  currentWorkouts: number;
  weekStart: string;
}

// Estado de conexión Bluetooth
export type BluetoothStatus =
  | 'desconectado'
  | 'escaneando'
  | 'conectando'
  | 'conectado'
  | 'error';

// Dispositivo BLE
export interface BLEDevice {
  id: string;
  name: string;
  rssi: number;
}

// Sesión de frecuencia cardíaca
export interface HeartRateSession {
  deviceId: string;
  deviceName: string;
  startTime: string;
  samples: HeartRateSample[];
  currentBpm: number;
  avgBpm: number;
  maxBpm: number;
  minBpm: number;
  zoneSeconds: Record<HeartRateZone, number>;
}

// Configuración de la app
export interface AppSettings {
  weightUnit: 'kg' | 'lb';
  theme: 'dark' | 'light' | 'system';
  restTimerDefault: number; // segundos
  autoRestTimer: boolean; // Iniciar cronómetro automáticamente al confirmar serie
  restTimerSound: boolean; // Sonido/vibración al terminar (false = silencioso)
  weeklyGoal: number;
  bodyWeightGoal?: number;
  language: 'es';
}

// Sugerencia de peso
export interface WeightSuggestion {
  exerciseId: string;
  suggestedWeight: number;
  reason: string;
  lastWeight: number;
  lastReps: number;
  increment: number;
}

// Estadísticas
export interface WorkoutStats {
  totalWorkouts: number;
  totalVolume: number;
  totalDurationSeconds: number;
  avgDurationSeconds: number;
  workoutsThisWeek: number;
  workoutsThisMonth: number;
  favoriteExercise?: string;
  muscleDistribution: MuscleInvolvement[];
}
