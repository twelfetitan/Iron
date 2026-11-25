import { Platform } from 'react-native';
import { Workout } from '../types';

/**
 * HealthKit integration — iOS only.
 *
 * The native package (@kingstinct/react-native-healthkit) is loaded via
 * dynamic import so this module is completely safe to import on Android
 * or in any environment where the native module has not been linked.
 *
 * To activate on iOS:
 *   1. npx expo install @kingstinct/react-native-healthkit
 *   2. eas build --platform ios   (native rebuild required)
 */

export function isHealthKitAvailable(): boolean {
  return Platform.OS === 'ios';
}

export async function saveWorkoutToHealthKit(
  workout: Workout
): Promise<{ success: boolean; error?: string }> {
  // Android / web — HealthKit does not exist, return silently
  if (Platform.OS !== 'ios') {
    return { success: false, error: 'HealthKit solo está disponible en iOS' };
  }

  try {
    // Dynamic require: if the native module is not linked yet this throws and
    // is caught below — the workout is already saved locally at this point.
    let HealthKit: any;
    try {
      HealthKit = require('@kingstinct/react-native-healthkit');
    } catch {
      return { success: false, error: 'HealthKit native module not installed' };
    }

    const HK = HealthKit.default ?? HealthKit;

    await HK.requestAuthorization(
      ['HKWorkoutTypeIdentifier'],
      []
    );

    const startDate = new Date(workout.startTime);
    const endDate = workout.endTime
      ? new Date(workout.endTime)
      : new Date(startDate.getTime() + workout.durationSeconds * 1000);

    // Rough calorie estimate: volume (kg·reps) × 0.05 ≈ kcal
    const estimatedKcal = workout.totalVolume > 0
      ? Math.round(workout.totalVolume * 0.05)
      : undefined;

    await HK.saveWorkout({
      activityType: 50, // HKWorkoutActivityType.TraditionalStrengthTraining = 50
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      duration: workout.durationSeconds,
      ...(estimatedKcal !== undefined && {
        totalEnergyBurned: estimatedKcal,
        totalEnergyBurnedUnit: 'kilocalorie',
      }),
    });

    return { success: true };
  } catch (e: any) {
    // Package not installed, permission denied, or any other error — non-fatal
    return {
      success: false,
      error: e?.message ?? 'Error al guardar en Apple Health',
    };
  }
}
