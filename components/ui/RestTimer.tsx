import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Vibration } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { Spacing, BorderRadius } from '../../constants/theme';

interface RestTimerProps {
  defaultSeconds?: number;
  soundEnabled?: boolean;
  onComplete?: () => void;
  visible: boolean;
  onDismiss: () => void;
}

export function RestTimer({
  defaultSeconds = 90,
  soundEnabled = false,
  onComplete,
  visible,
  onDismiss,
}: RestTimerProps) {
  const { colors } = useTheme();
  const { isSmallMobile } = useResponsive();
  const [remaining, setRemaining] = useState(defaultSeconds);
  const [isRunning, setIsRunning] = useState(true);

  // Refs para evitar que recreaciones de callbacks en el padre cancelen el intervalo
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const targetEndRef = useRef<number>(Date.now() + defaultSeconds * 1000);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Iniciar cuando se hace visible
  useEffect(() => {
    if (visible) {
      targetEndRef.current = Date.now() + defaultSeconds * 1000;
      setRemaining(defaultSeconds);
      setIsRunning(true);
    } else {
      setIsRunning(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [visible, defaultSeconds]);

  // Bucle de cuenta atrás usando reloj real para precisión absoluta
  useEffect(() => {
    if (!visible || !isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const tick = () => {
      const diffMs = targetEndRef.current - Date.now();
      const secsLeft = Math.max(0, Math.ceil(diffMs / 1000));
      setRemaining(secsLeft);

      if (secsLeft <= 0) {
        setIsRunning(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (soundEnabledRef.current) {
          try {
            Vibration.vibrate([0, 300, 100, 300]);
          } catch {}
        }
        onCompleteRef.current?.();
      }
    };

    tick();
    intervalRef.current = setInterval(tick, 250);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [visible, isRunning]);

  const togglePlayPause = () => {
    if (isRunning) {
      setIsRunning(false);
    } else {
      targetEndRef.current = Date.now() + remaining * 1000;
      setIsRunning(true);
    }
  };

  const adjustTime = (deltaSeconds: number) => {
    const newRemaining = Math.max(0, remaining + deltaSeconds);
    targetEndRef.current = Date.now() + newRemaining * 1000;
    setRemaining(newRemaining);
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  if (!visible) return null;

  return (
    <View
      style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Ionicons name="timer-outline" size={18} color={colors.primary} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Temporizador de descanso
          </Text>
        </View>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <Text
        style={[
          styles.time,
          {
            color: remaining <= 10 ? colors.error : colors.text,
            fontSize: isSmallMobile ? 40 : 48,
          },
        ]}
      >
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </Text>
      <View style={[styles.controls, { gap: isSmallMobile ? 12 : 16 }]}>
        <TouchableOpacity
          onPress={() => adjustTime(-15)}
          style={[styles.adjustBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
        >
          <Text style={[styles.adjustText, { color: colors.text }]}>-15s</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={togglePlayPause}
          style={[styles.playBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name={isRunning ? 'pause' : 'play'} size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => adjustTime(15)}
          style={[styles.adjustBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
        >
          <Text style={[styles.adjustText, { color: colors.text }]}>+15s</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    marginVertical: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: { fontSize: 13, fontWeight: '600' },
  time: {
    fontSize: 48,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: Spacing.xs,
  },
  adjustBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  adjustText: { fontSize: 14, fontWeight: '700' },
  playBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
