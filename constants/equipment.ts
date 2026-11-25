import { EquipmentType, Difficulty } from '../types';

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  barra: 'Barra',
  mancuernas: 'Mancuernas',
  polea: 'Polea',
  maquina: 'Máquina',
  kettlebell: 'Kettlebell',
  peso_corporal: 'Peso corporal',
  banda_elastica: 'Banda elástica',
  otro: 'Otro',
};

// Equipamiento filtrado sin kettlebell para selector limpio
export const GYM_EQUIPMENT_OPTIONS: EquipmentType[] = [
  'barra',
  'mancuernas',
  'polea',
  'maquina',
  'peso_corporal',
  'banda_elastica',
  'otro',
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  principiante: '#4CAF50',
  intermedio: '#FFC107',
  avanzado: '#F44336',
};
