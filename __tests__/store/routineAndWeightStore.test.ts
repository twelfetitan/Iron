import { useRoutineStore } from '../../store/routineStore';
import { useBodyWeightStore } from '../../store/bodyWeightStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Routine } from '../../types';

jest.mock('../../lib/database', () => ({
  getAllRoutines: jest.fn(async () => []),
  insertRoutine: jest.fn(async () => undefined),
  updateRoutine: jest.fn(async () => undefined),
  deleteRoutine: jest.fn(async () => undefined),
  getAllBodyWeightEntries: jest.fn(async () => []),
  insertBodyWeightEntry: jest.fn(async () => undefined),
  deleteBodyWeightEntry: jest.fn(async () => undefined),
  getSetting: jest.fn(async () => null),
  setSetting: jest.fn(async () => undefined),
}));

describe('routineStore, bodyWeightStore & settingsStore', () => {
  it('adds, duplicates, and deletes a routine', async () => {
    useRoutineStore.setState({ routines: [], isLoading: false });
    const routine: Routine = {
      id: 'r1',
      name: 'Push Pull Legs',
      description: '3 días',
      days: [{ id: 'd1', name: 'Push', order: 0, exercises: [] }],
      isTemplate: false,
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    };

    await useRoutineStore.getState().addRoutine(routine);
    expect(useRoutineStore.getState().routines).toHaveLength(1);

    await useRoutineStore.getState().duplicateRoutine('r1');
    expect(useRoutineStore.getState().routines).toHaveLength(2);
    expect(useRoutineStore.getState().routines.some((r) => r.name.includes('(copia)'))).toBe(true);

    await useRoutineStore.getState().deleteRoutine('r1');
    expect(useRoutineStore.getState().routines).toHaveLength(1);
  });

  it('adds and deletes body weight entries and sets goal', async () => {
    useBodyWeightStore.setState({ entries: [], weightGoal: undefined, isLoading: false });
    await useBodyWeightStore.getState().addEntry({
      id: 'bw1',
      date: '2026-01-01',
      weight: 78.5,
      notes: 'En ayunas',
      createdAt: '2026-01-01T08:00:00Z',
    });
    expect(useBodyWeightStore.getState().entries).toHaveLength(1);

    await useBodyWeightStore.getState().setWeightGoal(75);
    expect(useBodyWeightStore.getState().weightGoal).toBe(75);

    await useBodyWeightStore.getState().deleteEntry('bw1');
    expect(useBodyWeightStore.getState().entries).toHaveLength(0);
  });

  it('updates settings cleanly', async () => {
    await useSettingsStore.getState().updateSetting('weightUnit', 'lb');
    expect(useSettingsStore.getState().settings.weightUnit).toBe('lb');
    await useSettingsStore.getState().updateSetting('weeklyGoal', 5);
    expect(useSettingsStore.getState().settings.weeklyGoal).toBe(5);
  });
});
