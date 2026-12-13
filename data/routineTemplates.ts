import { Routine, RoutineDay, RoutineExercise, RoutineSet } from '../types';

function makeSet(targetReps: number, targetWeight: number, restSeconds = 90): RoutineSet {
  return {
    id: `rs_${Math.random().toString(36).substring(2, 9)}`,
    targetReps,
    targetWeight,
    restSeconds,
    notes: '',
  };
}

function makeExercise(exerciseId: string, sets: RoutineSet[], order: number): RoutineExercise {
  return {
    id: `rex_${Math.random().toString(36).substring(2, 9)}`,
    exerciseId,
    order,
    sets,
    notes: '',
    weightIncrement: 2.5,
  };
}

function makeDay(name: string, exercises: RoutineExercise[], order: number): RoutineDay {
  return {
    id: `day_${Math.random().toString(36).substring(2, 9)}`,
    name,
    order,
    exercises,
  };
}

export const ROUTINE_TEMPLATES: Routine[] = [
  // 1. PRINCIPIANTE (3 DÍAS)
  {
    id: 'template_principiante',
    name: 'Rutina de Principiante (Full Body)',
    description: '3 días por semana enfocada en movimientos básicos y adaptación neuromuscular.',
    isTemplate: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    days: [
      makeDay(
        'Día 1: Cuerpo Completo A',
        [
          makeExercise(
            'ex_sentadilla_barra',
            [makeSet(10, 40), makeSet(10, 40), makeSet(10, 40)],
            0
          ),
          makeExercise(
            'ex_press_banca_plano',
            [makeSet(10, 35), makeSet(10, 35), makeSet(10, 35)],
            1
          ),
          makeExercise('ex_remo_barra', [makeSet(10, 35), makeSet(10, 35), makeSet(10, 35)], 2),
          makeExercise('ex_press_militar_barra', [makeSet(10, 20), makeSet(10, 20)], 3),
          makeExercise('ex_plancha', [makeSet(1, 0, 60), makeSet(1, 0, 60)], 4),
        ],
        0
      ),
      makeDay(
        'Día 2: Cuerpo Completo B',
        [
          makeExercise('ex_peso_muerto', [makeSet(8, 50), makeSet(8, 50), makeSet(8, 50)], 0),
          makeExercise(
            'ex_jalon_polea_frontal',
            [makeSet(10, 40), makeSet(10, 40), makeSet(10, 40)],
            1
          ),
          makeExercise(
            'ex_press_banca_inclinado',
            [makeSet(10, 30), makeSet(10, 30), makeSet(10, 30)],
            2
          ),
          makeExercise('ex_curl_barra', [makeSet(12, 15), makeSet(12, 15)], 3),
          makeExercise('ex_extension_triceps_polea', [makeSet(12, 15), makeSet(12, 15)], 4),
        ],
        1
      ),
      makeDay(
        'Día 3: Cuerpo Completo C',
        [
          makeExercise('ex_prensa_piernas', [makeSet(10, 80), makeSet(10, 80), makeSet(10, 80)], 0),
          makeExercise('ex_fondos_pecho', [makeSet(8, 0), makeSet(8, 0), makeSet(8, 0)], 1),
          makeExercise('ex_remo_mancuerna', [makeSet(10, 16), makeSet(10, 16), makeSet(10, 16)], 2),
          makeExercise(
            'ex_elevacion_lateral_mancuernas',
            [makeSet(12, 6), makeSet(12, 6), makeSet(12, 6)],
            3
          ),
        ],
        2
      ),
    ],
  },

  // 2. FULL BODY (3 DÍAS FUERZA/HIPERTROFIA)
  {
    id: 'template_full_body',
    name: 'Full Body Clásico',
    description:
      'Entrenamiento de cuerpo completo alternando patrones de movimiento para máxima frecuencia.',
    isTemplate: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    days: [
      makeDay(
        'Full Body 1',
        [
          makeExercise(
            'ex_sentadilla_barra',
            [makeSet(5, 70), makeSet(5, 70), makeSet(5, 70), makeSet(5, 70)],
            0
          ),
          makeExercise(
            'ex_press_banca_plano',
            [makeSet(6, 60), makeSet(6, 60), makeSet(6, 60), makeSet(6, 60)],
            1
          ),
          makeExercise('ex_remo_barra', [makeSet(8, 55), makeSet(8, 55), makeSet(8, 55)], 2),
          makeExercise('ex_curl_biceps_inclinado', [makeSet(10, 12), makeSet(10, 12)], 3),
        ],
        0
      ),
      makeDay(
        'Full Body 2',
        [
          makeExercise(
            'ex_peso_muerto_rumano',
            [makeSet(8, 70), makeSet(8, 70), makeSet(8, 70)],
            0
          ),
          makeExercise(
            'ex_press_militar_barra',
            [makeSet(6, 40), makeSet(6, 40), makeSet(6, 40)],
            1
          ),
          makeExercise(
            'ex_dominadas_pronadas',
            [makeSet(6, 0), makeSet(6, 0), makeSet(6, 0), makeSet(6, 0)],
            2
          ),
          makeExercise('ex_press_frances_barra_z', [makeSet(10, 25), makeSet(10, 25)], 3),
        ],
        1
      ),
      makeDay(
        'Full Body 3',
        [
          makeExercise(
            'ex_sentadilla_frontal',
            [makeSet(6, 50), makeSet(6, 50), makeSet(6, 50)],
            0
          ),
          makeExercise(
            'ex_press_inclinado_mancuernas',
            [makeSet(8, 24), makeSet(8, 24), makeSet(8, 24)],
            1
          ),
          makeExercise('ex_remo_en_t', [makeSet(10, 40), makeSet(10, 40), makeSet(10, 40)], 2),
          makeExercise(
            'ex_elevacion_lateral_polea',
            [makeSet(12, 7.5), makeSet(12, 7.5), makeSet(12, 7.5)],
            3
          ),
        ],
        2
      ),
    ],
  },

  // 3. TORSO / PIERNA (UPPER / LOWER) (4 DÍAS)
  {
    id: 'template_upper_lower',
    name: 'Upper / Lower (Torso / Pierna)',
    description:
      'División clásica de 4 días por semana, equilibrando volumen e intensidad por hemisferio corporal.',
    isTemplate: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    days: [
      makeDay(
        'Torso Fuerza',
        [
          makeExercise(
            'ex_press_banca_plano',
            [makeSet(5, 75), makeSet(5, 75), makeSet(5, 75), makeSet(5, 75)],
            0
          ),
          makeExercise(
            'ex_remo_barra',
            [makeSet(5, 70), makeSet(5, 70), makeSet(5, 70), makeSet(5, 70)],
            1
          ),
          makeExercise(
            'ex_press_militar_mancuernas',
            [makeSet(8, 22), makeSet(8, 22), makeSet(8, 22)],
            2
          ),
          makeExercise(
            'ex_jalon_polea_frontal',
            [makeSet(8, 60), makeSet(8, 60), makeSet(8, 60)],
            3
          ),
          makeExercise('ex_curl_barra', [makeSet(10, 30), makeSet(10, 30)], 4),
          makeExercise('ex_extension_triceps_polea', [makeSet(10, 25), makeSet(10, 25)], 5),
        ],
        0
      ),
      makeDay(
        'Pierna Fuerza',
        [
          makeExercise(
            'ex_sentadilla_barra',
            [makeSet(5, 90), makeSet(5, 90), makeSet(5, 90), makeSet(5, 90)],
            0
          ),
          makeExercise(
            'ex_peso_muerto_rumano',
            [makeSet(6, 80), makeSet(6, 80), makeSet(6, 80)],
            1
          ),
          makeExercise(
            'ex_prensa_piernas',
            [makeSet(10, 140), makeSet(10, 140), makeSet(10, 140)],
            2
          ),
          makeExercise('ex_curl_femoral_tumbado', [makeSet(10, 40), makeSet(10, 40)], 3),
          makeExercise('ex_gemelo_de_pie', [makeSet(12, 60), makeSet(12, 60), makeSet(12, 60)], 4),
        ],
        1
      ),
      makeDay(
        'Torso Hipertrofia',
        [
          makeExercise(
            'ex_press_inclinado_mancuernas',
            [makeSet(10, 26), makeSet(10, 26), makeSet(10, 26)],
            0
          ),
          makeExercise('ex_remo_gironda', [makeSet(10, 55), makeSet(10, 55), makeSet(10, 55)], 1),
          makeExercise('ex_aperturas_mancuernas_inclinado', [makeSet(12, 14), makeSet(12, 14)], 2),
          makeExercise(
            'ex_elevacion_lateral_mancuernas',
            [makeSet(12, 10), makeSet(12, 10), makeSet(12, 10)],
            3
          ),
          makeExercise('ex_curl_martillo', [makeSet(10, 14), makeSet(10, 14)], 4),
          makeExercise('ex_fondos_triceps', [makeSet(10, 0), makeSet(10, 0)], 5),
        ],
        2
      ),
      makeDay(
        'Pierna Hipertrofia',
        [
          makeExercise('ex_sentadilla_hack', [makeSet(8, 70), makeSet(8, 70), makeSet(8, 70)], 0),
          makeExercise(
            'ex_hip_thrust_barra',
            [makeSet(10, 100), makeSet(10, 100), makeSet(10, 100)],
            1
          ),
          makeExercise(
            'ex_extension_cuadriceps',
            [makeSet(12, 45), makeSet(12, 45), makeSet(12, 45)],
            2
          ),
          makeExercise('ex_curl_femoral_sentado', [makeSet(12, 35), makeSet(12, 35)], 3),
          makeExercise('ex_gemelo_sentado', [makeSet(15, 35), makeSet(15, 35), makeSet(15, 35)], 4),
        ],
        3
      ),
    ],
  },

  // 4. PPL (PUSH / PULL / LEGS) (3-6 DÍAS)
  {
    id: 'template_ppl',
    name: 'Push / Pull / Legs (PPL)',
    description:
      'Empuje, Tracción y Pierna. Excelente balance para optimizar el descanso y la hipertrofia muscular.',
    isTemplate: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    days: [
      makeDay(
        'Empuje (Push)',
        [
          makeExercise(
            'ex_press_banca_plano',
            [makeSet(6, 70), makeSet(6, 70), makeSet(6, 70), makeSet(6, 70)],
            0
          ),
          makeExercise(
            'ex_press_inclinado_mancuernas',
            [makeSet(8, 24), makeSet(8, 24), makeSet(8, 24)],
            1
          ),
          makeExercise(
            'ex_press_militar_barra',
            [makeSet(8, 40), makeSet(8, 40), makeSet(8, 40)],
            2
          ),
          makeExercise(
            'ex_elevacion_lateral_mancuernas',
            [makeSet(12, 10), makeSet(12, 10), makeSet(12, 10)],
            3
          ),
          makeExercise(
            'ex_extension_triceps_polea',
            [makeSet(12, 25), makeSet(12, 25), makeSet(12, 25)],
            4
          ),
        ],
        0
      ),
      makeDay(
        'Tracción (Pull)',
        [
          makeExercise('ex_peso_muerto', [makeSet(5, 100), makeSet(5, 100), makeSet(5, 100)], 0),
          makeExercise('ex_remo_barra', [makeSet(8, 65), makeSet(8, 65), makeSet(8, 65)], 1),
          makeExercise(
            'ex_jalon_polea_frontal',
            [makeSet(10, 55), makeSet(10, 55), makeSet(10, 55)],
            2
          ),
          makeExercise('ex_face_pull', [makeSet(12, 20), makeSet(12, 20), makeSet(12, 20)], 3),
          makeExercise('ex_curl_barra', [makeSet(10, 30), makeSet(10, 30), makeSet(10, 30)], 4),
          makeExercise('ex_curl_martillo', [makeSet(10, 14), makeSet(10, 14)], 5),
        ],
        1
      ),
      makeDay(
        'Pierna (Legs)',
        [
          makeExercise(
            'ex_sentadilla_barra',
            [makeSet(6, 85), makeSet(6, 85), makeSet(6, 85), makeSet(6, 85)],
            0
          ),
          makeExercise(
            'ex_prensa_piernas',
            [makeSet(10, 150), makeSet(10, 150), makeSet(10, 150)],
            1
          ),
          makeExercise(
            'ex_curl_femoral_tumbado',
            [makeSet(10, 45), makeSet(10, 45), makeSet(10, 45)],
            2
          ),
          makeExercise(
            'ex_extension_cuadriceps',
            [makeSet(12, 50), makeSet(12, 50), makeSet(12, 50)],
            3
          ),
          makeExercise('ex_gemelo_de_pie', [makeSet(15, 60), makeSet(15, 60), makeSet(15, 60)], 4),
        ],
        2
      ),
    ],
  },

  // 5. PPL AVANZADO (6 DÍAS)
  {
    id: 'template_ppl_avanzado',
    name: 'Push / Pull / Legs Avanzado (6 Días)',
    description:
      'Doble frecuencia semanal con variación A y B para hipertrofia avanzada y alto volumen de trabajo.',
    isTemplate: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    days: [
      makeDay(
        'Push A (Enfoque Pecho Pesado)',
        [
          makeExercise(
            'ex_press_banca_plano',
            [makeSet(5, 85), makeSet(5, 85), makeSet(5, 85), makeSet(5, 85)],
            0
          ),
          makeExercise(
            'ex_press_inclinado_mancuernas',
            [makeSet(8, 30), makeSet(8, 30), makeSet(8, 30)],
            1
          ),
          makeExercise(
            'ex_press_militar_mancuernas',
            [makeSet(8, 26), makeSet(8, 26), makeSet(8, 26)],
            2
          ),
          makeExercise(
            'ex_elevacion_lateral_polea',
            [makeSet(12, 10), makeSet(12, 10), makeSet(12, 10)],
            3
          ),
          makeExercise(
            'ex_press_frances_barra_z',
            [makeSet(10, 32), makeSet(10, 32), makeSet(10, 32)],
            4
          ),
        ],
        0
      ),
      makeDay(
        'Pull A (Enfoque Espalda Densidad)',
        [
          makeExercise('ex_peso_muerto', [makeSet(5, 120), makeSet(5, 120), makeSet(5, 120)], 0),
          makeExercise(
            'ex_remo_barra',
            [makeSet(6, 80), makeSet(6, 80), makeSet(6, 80), makeSet(6, 80)],
            1
          ),
          makeExercise(
            'ex_jalon_polea_frontal',
            [makeSet(10, 65), makeSet(10, 65), makeSet(10, 65)],
            2
          ),
          makeExercise(
            'ex_pajaros_mancuernas',
            [makeSet(12, 12), makeSet(12, 12), makeSet(12, 12)],
            3
          ),
          makeExercise('ex_curl_barra', [makeSet(8, 35), makeSet(8, 35), makeSet(8, 35)], 4),
        ],
        1
      ),
      makeDay(
        'Legs A (Enfoque Cuádriceps)',
        [
          makeExercise(
            'ex_sentadilla_barra',
            [makeSet(5, 100), makeSet(5, 100), makeSet(5, 100), makeSet(5, 100)],
            0
          ),
          makeExercise('ex_sentadilla_hack', [makeSet(8, 80), makeSet(8, 80), makeSet(8, 80)], 1),
          makeExercise(
            'ex_extension_cuadriceps',
            [makeSet(12, 55), makeSet(12, 55), makeSet(12, 55)],
            2
          ),
          makeExercise(
            'ex_curl_femoral_tumbado',
            [makeSet(10, 45), makeSet(10, 45), makeSet(10, 45)],
            3
          ),
          makeExercise('ex_gemelo_de_pie', [makeSet(15, 75), makeSet(15, 75), makeSet(15, 75)], 4),
        ],
        2
      ),
      makeDay(
        'Push B (Enfoque Hombro/Inclinado)',
        [
          makeExercise(
            'ex_press_militar_barra',
            [makeSet(5, 55), makeSet(5, 55), makeSet(5, 55), makeSet(5, 55)],
            0
          ),
          makeExercise(
            'ex_press_banca_inclinado',
            [makeSet(8, 70), makeSet(8, 70), makeSet(8, 70)],
            1
          ),
          makeExercise('ex_cruces_poleas', [makeSet(12, 15), makeSet(12, 15), makeSet(12, 15)], 2),
          makeExercise(
            'ex_elevacion_lateral_mancuernas',
            [makeSet(15, 10), makeSet(15, 10), makeSet(15, 10)],
            3
          ),
          makeExercise(
            'ex_extension_triceps_polea',
            [makeSet(12, 30), makeSet(12, 30), makeSet(12, 30)],
            4
          ),
        ],
        3
      ),
      makeDay(
        'Pull B (Enfoque Amplitud Dorsal)',
        [
          makeExercise(
            'ex_dominadas_pronadas',
            [makeSet(6, 10), makeSet(6, 10), makeSet(6, 10)],
            0
          ),
          makeExercise('ex_remo_mancuerna', [makeSet(8, 36), makeSet(8, 36), makeSet(8, 36)], 1),
          makeExercise('ex_remo_gironda', [makeSet(10, 65), makeSet(10, 65), makeSet(10, 65)], 2),
          makeExercise('ex_face_pull', [makeSet(15, 22), makeSet(15, 22), makeSet(15, 22)], 3),
          makeExercise(
            'ex_curl_inclinado_mancuernas',
            [makeSet(10, 14), makeSet(10, 14), makeSet(10, 14)],
            4
          ),
        ],
        4
      ),
      makeDay(
        'Legs B (Enfoque Cadena Posterior)',
        [
          makeExercise(
            'ex_peso_muerto_rumano',
            [makeSet(6, 95), makeSet(6, 95), makeSet(6, 95), makeSet(6, 95)],
            0
          ),
          makeExercise(
            'ex_hip_thrust_barra',
            [makeSet(8, 120), makeSet(8, 120), makeSet(8, 120)],
            1
          ),
          makeExercise(
            'ex_curl_femoral_sentado',
            [makeSet(12, 40), makeSet(12, 40), makeSet(12, 40)],
            2
          ),
          makeExercise(
            'ex_prensa_piernas',
            [makeSet(12, 160), makeSet(12, 160), makeSet(12, 160)],
            3
          ),
          makeExercise('ex_gemelo_sentado', [makeSet(15, 45), makeSet(15, 45), makeSet(15, 45)], 4),
        ],
        5
      ),
    ],
  },
];
