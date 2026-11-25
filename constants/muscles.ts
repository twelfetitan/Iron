import { MuscleGroup } from '../types';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  cuadriceps: 'Cuádriceps',
  femoral: 'Femoral',
  gluteo: 'Glúteo',
  gemelos: 'Gemelos',
  core: 'Core / Abdomen',
  antebrazo: 'Antebrazo',
  cuello: 'Cuello',
  movilidad: 'Movilidad',
  cardio: 'Cardio',
};

export const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  pecho: '#FF6B35',
  espalda: '#4ECDC4',
  hombros: '#FFE66D',
  biceps: '#A8E6CF',
  triceps: '#DDA0DD',
  cuadriceps: '#87CEEB',
  femoral: '#F0A500',
  gluteo: '#FF8C94',
  gemelos: '#B5EAD7',
  core: '#FF9A9E',
  antebrazo: '#FFDAC1',
  cuello: '#E2F0CB',
  movilidad: '#C7CEEA',
  cardio: '#FF6B6B',
};

// Músculos anatómicos reales del cuerpo (sin cardio)
export const BODY_MUSCLES: MuscleGroup[] = [
  'pecho',
  'espalda',
  'hombros',
  'biceps',
  'triceps',
  'cuadriceps',
  'femoral',
  'gluteo',
  'gemelos',
  'core',
  'antebrazo',
  'cuello',
  'movilidad',
];

export const ALL_MUSCLES: MuscleGroup[] = BODY_MUSCLES;
