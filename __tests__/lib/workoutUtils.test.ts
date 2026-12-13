import {
  calculateTotalVolume,
  calculateMuscleDistribution,
  suggestNextWeight,
  formatDuration,
  formatWeight,
  generateId,
  getTodayString,
} from '../../lib/workoutUtils';
import { WorkoutExercise } from '../../types';

describe('workoutUtils', () => {
  const sampleExercises: WorkoutExercise[] = [
    {
      id: 'wex1',
      exerciseId: 'ex1',
      order: 1,
      notes: '',
      sets: [
        {
          id: 's1',
          exerciseId: 'ex1',
          setNumber: 1,
          reps: 10,
          weight: 80,
          isCompleted: true,
          notes: '',
          timestamp: '2026-01-01T10:00:00Z',
        },
        {
          id: 's2',
          exerciseId: 'ex1',
          setNumber: 2,
          reps: 8,
          weight: 80,
          isCompleted: false, // uncompleted should be excluded
          notes: '',
          timestamp: '2026-01-01T10:02:00Z',
        },
      ],
    },
  ];

  it('calculates total volume only for completed sets', () => {
    expect(calculateTotalVolume(sampleExercises)).toBe(800);
    expect(calculateTotalVolume([])).toBe(0);
  });

  it('calculates muscle distribution based on completed volume', () => {
    const allExercises = [
      {
        id: 'ex1',
        muscleInvolvement: [
          { muscle: 'pecho' as const, percentage: 70 },
          { muscle: 'triceps' as const, percentage: 30 },
        ],
      },
    ];
    const dist = calculateMuscleDistribution(sampleExercises, allExercises);
    expect(dist).toEqual([
      { muscle: 'pecho', percentage: 70 },
      { muscle: 'triceps', percentage: 30 },
    ]);
  });

  it('returns empty distribution when volume is 0', () => {
    expect(calculateMuscleDistribution([], [])).toEqual([]);
  });

  it('suggests increasing weight when all sets and target reps are completed', () => {
    const res = suggestNextWeight(60, 10, 10, true, 2.5);
    expect(res.suggestedWeight).toBe(62.5);
  });

  it('suggests decreasing or maintaining weight when incomplete', () => {
    const res = suggestNextWeight(60, 6, 10, false, 2.5);
    expect(res.suggestedWeight).toBe(57.5);
    expect(suggestNextWeight(0, 0, 10, false, 2.5).suggestedWeight).toBe(0);
  });

  it('formats durations with and without hours', () => {
    expect(formatDuration(95)).toBe('1m 35s');
    expect(formatDuration(3665)).toBe('1h 1m 5s');
  });

  it('formats weight in kg and lb', () => {
    expect(formatWeight(100, 'kg')).toBe('100 kg');
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
  });

  it('generates unique prefixed IDs and YYYY-MM-DD today string', () => {
    const id1 = generateId('test');
    const id2 = generateId('test');
    expect(id1.startsWith('test_')).toBe(true);
    expect(id1).not.toBe(id2);
    expect(getTodayString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
