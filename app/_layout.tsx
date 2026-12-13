import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';
import { useExerciseStore } from '../store/exerciseStore';
import { useWorkoutStore } from '../store/workoutStore';
import { useRoutineStore } from '../store/routineStore';
import { useBodyWeightStore } from '../store/bodyWeightStore';
import { GlobalAlertModal } from '../components/ui/GlobalAlertModal';

export default function RootLayout() {
  const { loadSettings, settings } = useSettingsStore();
  const { loadExercises, seedInitialData } = useExerciseStore();
  const { loadWorkouts } = useWorkoutStore();
  const { loadRoutines, seedTemplates } = useRoutineStore();
  const { loadEntries } = useBodyWeightStore();
  const systemColorScheme = useColorScheme();

  useEffect(() => {
    const init = async () => {
      await loadSettings();
      await seedInitialData();
      await loadExercises();
      await loadWorkouts();
      await loadRoutines();
      await seedTemplates();
      await loadEntries();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemColorScheme === 'dark');

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="workout/active"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="exercise/[id]"
          options={{ headerShown: false, presentation: 'modal' }}
        />
        <Stack.Screen
          name="exercise/create"
          options={{ headerShown: false, presentation: 'modal' }}
        />
        <Stack.Screen name="routine/[id]" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen
          name="routine/create"
          options={{ headerShown: false, presentation: 'modal' }}
        />
        <Stack.Screen name="workout/[id]" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack>
      <GlobalAlertModal />
    </GestureHandlerRootView>
  );
}
