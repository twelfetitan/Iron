import { useWorkoutStore } from '../../store/workoutStore';
import { useExerciseStore } from '../../store/exerciseStore';
import * as db from '../../lib/database';

jest.mock('../../lib/database', () => ({
  getAllWorkouts: jest.fn(async () => []),
  insertWorkout: jest.fn(async () => undefined),
  deleteWorkout: jest.fn(async () => undefined),
  getAllExercises: jest.fn(async () => []),
  insertExercise: jest.fn(async () => undefined),
  updateExercise: jest.fn(async () => undefined),
  deleteExercise: jest.fn(async () => undefined),
  toggleFavoriteExercise: jest.fn(async () => undefined),
}));

jest.mock('../../lib/healthKit', () => ({
  saveWorkoutToHealthKit: jest.fn(async () => undefined),
}));

describe('workoutStore', () => {
  beforeEach(() => {
    useWorkoutStore.setState({ workouts: [], activeWorkout: null, isLoading: false });
    useExerciseStore.setState({
      exercises: [
        {
          id: 'ex_bench',
          name: 'Press Banca',
          primaryMuscle: 'pecho',
          secondaryMuscles: ['triceps'],
          muscleInvolvement: [
            { muscle: 'pecho', percentage: 70 },
            { muscle: 'triceps', percentage: 30 },
          ],
          equipment: 'barra',
          difficulty: 'intermedio',
          description: '',
          emoji: '',
          isFavorite: false,
          isCustom: false,
          createdAt: '',
          updatedAt: '',
        },
      ],
    });
    jest.clearAllMocks();
  });

  it('starts, modifies sets, pauses, resumes, and cancels an active workout', () => {
    const store = useWorkoutStore.getState();
    store.startWorkout('Entrenamiento libre');
    expect(useWorkoutStore.getState().activeWorkout?.name).toBe('Entrenamiento libre');

    store.addExerciseToActive({
      id: 'wex1',
      exerciseId: 'ex_bench',
      order: 1,
      notes: '',
      sets: [
        {
          id: 's1',
          exerciseId: 'ex_bench',
          setNumber: 1,
          reps: 10,
          weight: 80,
          isCompleted: false,
          notes: '',
          timestamp: '2026-01-01T10:00:00Z',
        },
      ],
    });

    store.updateSetInActive('wex1', 's1', { isCompleted: true, weight: 85 });
    expect(useWorkoutStore.getState().activeWorkout?.exercises[0].sets[0].weight).toBe(85);
    expect(useWorkoutStore.getState().activeWorkout?.exercises[0].sets[0].isCompleted).toBe(true);

    store.pauseWorkout();
    expect(useWorkoutStore.getState().activeWorkout?.isPaused).toBe(true);

    store.resumeWorkout();
    expect(useWorkoutStore.getState().activeWorkout?.isPaused).toBe(false);

    store.cancelWorkout();
    expect(useWorkoutStore.getState().activeWorkout).toBeNull();
  });

  it('finishes workout, persists to DB, computes volume and muscle distribution', async () => {
    const store = useWorkoutStore.getState();
    store.startWorkout('Pecho');
    store.addExerciseToActive({
      id: 'wex1',
      exerciseId: 'ex_bench',
      order: 1,
      notes: '',
      sets: [
        {
          id: 's1',
          exerciseId: 'ex_bench',
          setNumber: 1,
          reps: 10,
          weight: 100,
          isCompleted: true,
          notes: '',
          timestamp: '2026-01-01T10:00:00Z',
        },
      ],
    });

    const saved = await store.finishWorkout('Buena sesión', { durationSeconds: 1200 });
    expect(saved.totalVolume).toBe(1000);
    expect(saved.durationSeconds).toBe(1200);
    expect(saved.muscleDistribution).toEqual([
      { muscle: 'pecho', percentage: 70 },
      { muscle: 'triceps', percentage: 30 },
    ]);
    expect(db.insertWorkout).toHaveBeenCalledTimes(1);
    expect(useWorkoutStore.getState().activeWorkout).toBeNull();
    expect(useWorkoutStore.getState().workouts).toHaveLength(1);
  });
});
