import { create } from 'zustand';
import { BluetoothStatus, BLEDevice, HeartRateSession, HeartRateSample, HeartRateZone } from '../types';
import { getHeartRateZone } from '../constants/heartRate';

interface BluetoothStore {
  status: BluetoothStatus;
  scannedDevices: BLEDevice[];
  connectedDevice: BLEDevice | null;
  session: HeartRateSession | null;
  error: string | null;

  setStatus: (status: BluetoothStatus) => void;
  addScannedDevice: (device: BLEDevice) => void;
  clearScannedDevices: () => void;
  setConnectedDevice: (device: BLEDevice | null) => void;
  startSession: (deviceId: string, deviceName: string) => void;
  addHeartRateSample: (bpm: number) => void;
  endSession: () => HeartRateSession | null;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useBluetoothStore = create<BluetoothStore>((set, get) => ({
  status: 'desconectado',
  scannedDevices: [],
  connectedDevice: null,
  session: null,
  error: null,

  setStatus: (status) => set({ status }),

  addScannedDevice: (device) => {
    set((state) => {
      const existing = state.scannedDevices.find((d) => d.id === device.id);
      if (existing) {
        return {
          scannedDevices: state.scannedDevices.map((d) =>
            d.id === device.id ? device : d
          ),
        };
      }
      return { scannedDevices: [...state.scannedDevices, device] };
    });
  },

  clearScannedDevices: () => set({ scannedDevices: [] }),

  setConnectedDevice: (device) => set({ connectedDevice: device }),

  startSession: (deviceId, deviceName) => {
    set({
      session: {
        deviceId,
        deviceName,
        startTime: new Date().toISOString(),
        samples: [],
        currentBpm: 0,
        avgBpm: 0,
        maxBpm: 0,
        minBpm: 999,
        zoneSeconds: { suave: 0, moderada: 0, intensa: 0, maxima: 0 },
      },
    });
  },

  addHeartRateSample: (bpm) => {
    set((state) => {
      if (!state.session) return state;
      const sample: HeartRateSample = {
        timestamp: new Date().toISOString(),
        bpm,
      };
      const samples = [...state.session.samples, sample];
      const avgBpm = Math.round(samples.reduce((sum, s) => sum + s.bpm, 0) / samples.length);
      const maxBpm = Math.max(state.session.maxBpm, bpm);
      const minBpm = Math.min(state.session.minBpm === 999 ? bpm : state.session.minBpm, bpm);
      const zone = getHeartRateZone(bpm);
      const zoneSeconds = { ...state.session.zoneSeconds };
      zoneSeconds[zone] = (zoneSeconds[zone] || 0) + 1;

      return {
        session: {
          ...state.session,
          samples,
          currentBpm: bpm,
          avgBpm,
          maxBpm,
          minBpm,
          zoneSeconds,
        },
      };
    });
  },

  endSession: () => {
    const session = get().session;
    set({ session: null });
    return session;
  },

  setError: (error) => set({ error }),

  reset: () => set({
    status: 'desconectado',
    scannedDevices: [],
    connectedDevice: null,
    session: null,
    error: null,
  }),
}));
