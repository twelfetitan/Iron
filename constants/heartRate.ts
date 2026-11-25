import { HeartRateZone } from '../types';

export const HEART_RATE_ZONES: Record<
  HeartRateZone,
  { label: string; color: string; minPercent: number; maxPercent: number }
> = {
  suave: {
    label: 'Suave',
    color: '#4CAF50',
    minPercent: 50,
    maxPercent: 60,
  },
  moderada: {
    label: 'Moderada',
    color: '#FFC107',
    minPercent: 60,
    maxPercent: 70,
  },
  intensa: {
    label: 'Intensa',
    color: '#FF9800',
    minPercent: 70,
    maxPercent: 85,
  },
  maxima: {
    label: 'Máxima',
    color: '#F44336',
    minPercent: 85,
    maxPercent: 100,
  },
};

// UUID del Heart Rate Service estándar BLE
export const HEART_RATE_SERVICE_UUID = '0000180d-0000-1000-8000-00805f9b34fb';
export const HEART_RATE_MEASUREMENT_UUID = '00002a37-0000-1000-8000-00805f9b34fb';

export function getHeartRateZone(bpm: number, maxHR: number = 190): HeartRateZone {
  const percent = (bpm / maxHR) * 100;
  if (percent < 60) return 'suave';
  if (percent < 70) return 'moderada';
  if (percent < 85) return 'intensa';
  return 'maxima';
}

export function formatHeartRateZoneTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}
