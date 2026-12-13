import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Circle,
  Text as SvgText,
} from 'react-native-svg';
import { HeartRateSample, HeartRateZone } from '../../types';
import { HEART_RATE_ZONES, formatHeartRateZoneTime } from '../../constants/heartRate';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { Spacing, BorderRadius } from '../../constants/theme';

interface HeartRateChartProps {
  samples: HeartRateSample[];
  zoneSeconds?: Record<HeartRateZone, number>;
  avgBpm?: number;
  maxBpm?: number;
  minBpm?: number;
}

interface ChartPoint {
  x: number;
  y: number;
  bpm: number;
}

export function HeartRateChart({
  samples,
  zoneSeconds,
  avgBpm,
  maxBpm,
  minBpm,
}: HeartRateChartProps) {
  const { colors } = useTheme();
  const { contentWidth } = useResponsive();
  const chartWidth = Math.max(220, contentWidth - 64); // Modal & container padding account
  const chartHeight = 150;
  const paddingLeft = 32;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 24;

  // Filtrar y reducir muestras para renderizado fluido
  const { downsampled, yMin, yMax, maxPoint, minPoint } = useMemo(() => {
    if (!samples || samples.length === 0) {
      return {
        downsampled: [] as { bpm: number; time: string }[],
        yMin: 60,
        yMax: 180,
        maxPoint: null as ChartPoint | null,
        minPoint: null as ChartPoint | null,
      };
    }

    const maxPoints = 50;
    let data: { bpm: number; time: string }[] = [];

    if (samples.length <= maxPoints) {
      data = samples.map((s) => ({ bpm: s.bpm, time: s.timestamp }));
    } else {
      const step = (samples.length - 1) / (maxPoints - 1);
      // Encontrar el índice del pico absoluto para no perderlo
      let peakIdx = 0;
      let peakBpm = 0;
      samples.forEach((s, i) => {
        if (s.bpm > peakBpm) {
          peakBpm = s.bpm;
          peakIdx = i;
        }
      });

      for (let i = 0; i < maxPoints; i++) {
        const idx = Math.min(Math.round(i * step), samples.length - 1);
        data.push({ bpm: samples[idx].bpm, time: samples[idx].timestamp });
      }

      // Asegurar que el pico esté incluido
      if (!data.some((d) => d.bpm === peakBpm)) {
        const replaceIdx = Math.floor(peakIdx / step);
        if (replaceIdx >= 0 && replaceIdx < data.length) {
          data[replaceIdx] = { bpm: samples[peakIdx].bpm, time: samples[peakIdx].timestamp };
        }
      }
    }

    const bpms = data.map((d) => d.bpm);
    const rawMin = Math.min(...bpms);
    const rawMax = Math.max(...bpms);
    const computedMin = Math.max(40, rawMin - 6);
    const computedMax = Math.min(225, rawMax + 8);

    // Identificar coordenadas para destacar min y max
    let pMax: ChartPoint | null = null;
    let pMin: ChartPoint | null = null;

    const plotWidth = chartWidth - paddingLeft - paddingRight;
    const plotHeight = chartHeight - paddingTop - paddingBottom;

    data.forEach((d, i) => {
      const x = paddingLeft + (i / Math.max(1, data.length - 1)) * plotWidth;
      const y =
        chartHeight -
        paddingBottom -
        ((d.bpm - computedMin) / (computedMax - computedMin)) * plotHeight;
      if (!pMax || d.bpm > pMax.bpm) pMax = { x, y, bpm: d.bpm };
      if (!pMin || d.bpm < pMin.bpm) pMin = { x, y, bpm: d.bpm };
    });

    return {
      downsampled: data,
      yMin: computedMin,
      yMax: computedMax,
      maxPoint: pMax,
      minPoint: pMin,
    };
  }, [samples, chartWidth]);

  // Generar paths SVG
  const { linePath, areaPath } = useMemo(() => {
    if (downsampled.length < 2) return { linePath: '', areaPath: '' };

    const plotWidth = chartWidth - paddingLeft - paddingRight;
    const plotHeight = chartHeight - paddingTop - paddingBottom;
    const baselineY = chartHeight - paddingBottom;

    const points = downsampled.map((d, i) => {
      const x = paddingLeft + (i / (downsampled.length - 1)) * plotWidth;
      const y = baselineY - ((d.bpm - yMin) / (yMax - yMin)) * plotHeight;
      return { x, y };
    });

    const line = points.reduce(
      (acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`,
      ''
    );
    const firstX = points[0].x.toFixed(1);
    const lastX = points[points.length - 1].x.toFixed(1);
    const area = `${line} L ${lastX},${baselineY} L ${firstX},${baselineY} Z`;

    return { linePath: line, areaPath: area };
  }, [downsampled, yMin, yMax, chartWidth]);

  // Cálculo de zonas cardíacas
  const totalZoneSeconds = useMemo(() => {
    if (!zoneSeconds) return 0;
    return Object.values(zoneSeconds).reduce((a, b) => a + b, 0);
  }, [zoneSeconds]);

  const zoneKeys: HeartRateZone[] = ['suave', 'moderada', 'intensa', 'maxima'];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
      ]}
    >
      {/* Cabecera / Métricas clave */}
      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Media</Text>
          <Text style={[styles.metricValue, { color: colors.primary }]}>
            {avgBpm || 0} <Text style={styles.metricUnit}>bpm</Text>
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Máxima</Text>
          <Text style={[styles.metricValue, { color: colors.error }]}>
            {maxBpm || 0} <Text style={styles.metricUnit}>bpm</Text>
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Mínima</Text>
          <Text style={[styles.metricValue, { color: colors.secondary }]}>
            {minBpm === 999 || !minBpm ? 0 : minBpm} <Text style={styles.metricUnit}>bpm</Text>
          </Text>
        </View>
      </View>

      {/* Gráfica de pulso */}
      {downsampled.length >= 2 ? (
        <View style={styles.chartWrapper}>
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <LinearGradient id="hrGradient" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#F44336" stopOpacity="0.45" />
                <Stop offset="60%" stopColor="#FF6B35" stopOpacity="0.2" />
                <Stop offset="100%" stopColor="#FF6B35" stopOpacity="0.0" />
              </LinearGradient>
            </Defs>

            {/* Líneas guía de fondo */}
            <Line
              x1={paddingLeft}
              y1={paddingTop}
              x2={chartWidth - paddingRight}
              y2={paddingTop}
              stroke={colors.border}
              strokeDasharray="4,4"
              strokeWidth={1}
            />
            <SvgText
              x={paddingLeft - 6}
              y={paddingTop + 4}
              fontSize="9"
              fill={colors.textMuted}
              textAnchor="end"
            >
              {Math.round(yMax)}
            </SvgText>

            <Line
              x1={paddingLeft}
              y1={(paddingTop + chartHeight - paddingBottom) / 2}
              x2={chartWidth - paddingRight}
              y2={(paddingTop + chartHeight - paddingBottom) / 2}
              stroke={colors.border}
              strokeDasharray="4,4"
              strokeWidth={1}
            />
            <SvgText
              x={paddingLeft - 6}
              y={(paddingTop + chartHeight - paddingBottom) / 2 + 3}
              fontSize="9"
              fill={colors.textMuted}
              textAnchor="end"
            >
              {Math.round((yMax + yMin) / 2)}
            </SvgText>

            <Line
              x1={paddingLeft}
              y1={chartHeight - paddingBottom}
              x2={chartWidth - paddingRight}
              y2={chartHeight - paddingBottom}
              stroke={colors.border}
              strokeWidth={1}
            />
            <SvgText
              x={paddingLeft - 6}
              y={chartHeight - paddingBottom + 3}
              fontSize="9"
              fill={colors.textMuted}
              textAnchor="end"
            >
              {Math.round(yMin)}
            </SvgText>

            {/* Área rellena con degradado */}
            <Path d={areaPath} fill="url(#hrGradient)" />

            {/* Línea de pulso */}
            <Path
              d={linePath}
              fill="none"
              stroke="#FF5252"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Punto Máximo */}
            {maxPoint && (
              <>
                <Circle
                  cx={maxPoint.x}
                  cy={maxPoint.y}
                  r={4.5}
                  fill="#F44336"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
                <SvgText
                  x={maxPoint.x}
                  y={Math.max(12, maxPoint.y - 7)}
                  fontSize="10"
                  fontWeight="bold"
                  fill="#F44336"
                  textAnchor="middle"
                >
                  {maxPoint.bpm}
                </SvgText>
              </>
            )}

            {/* Punto Mínimo */}
            {minPoint && minPoint.x !== maxPoint?.x && (
              <Circle
                cx={minPoint.x}
                cy={minPoint.y}
                r={3.5}
                fill={colors.secondary}
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            )}
          </Svg>
        </View>
      ) : (
        <View style={styles.noDataBox}>
          <Text style={[styles.noDataText, { color: colors.textMuted }]}>
            Gráfica disponible al registrar pulsaciones continuas
          </Text>
        </View>
      )}

      {/* Barra de Zonas Cardíacas */}
      {totalZoneSeconds > 0 && (
        <View style={styles.zonesSection}>
          <Text style={[styles.zonesTitle, { color: colors.textSecondary }]}>Zonas cardíacas</Text>
          <View style={styles.zoneBar}>
            {zoneKeys.map((key) => {
              const secs = zoneSeconds?.[key] || 0;
              const pct = totalZoneSeconds > 0 ? (secs / totalZoneSeconds) * 100 : 0;
              if (pct === 0) return null;
              return (
                <View
                  key={key}
                  style={{
                    flex: pct,
                    height: 8,
                    backgroundColor: HEART_RATE_ZONES[key].color,
                    borderRadius: 2,
                    marginHorizontal: 1,
                  }}
                />
              );
            })}
          </View>

          {/* Leyenda de Zonas */}
          <View style={styles.zoneLegend}>
            {zoneKeys.map((key) => {
              const secs = zoneSeconds?.[key] || 0;
              const pct = totalZoneSeconds > 0 ? Math.round((secs / totalZoneSeconds) * 100) : 0;
              return (
                <View key={key} style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, { backgroundColor: HEART_RATE_ZONES[key].color }]}
                  />
                  <Text style={[styles.legendLabel, { color: colors.textMuted }]}>
                    {HEART_RATE_ZONES[key].label}
                  </Text>
                  <Text style={[styles.legendValue, { color: colors.text }]}>
                    {formatHeartRateZoneTime(secs)} ({pct}%)
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    fontSize: 11,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(150,150,150,0.2)',
  },
  chartWrapper: {
    alignItems: 'center',
    marginVertical: 4,
  },
  noDataBox: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  zonesSection: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150,150,150,0.15)',
  },
  zonesTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  zoneBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
    backgroundColor: 'rgba(150,150,150,0.1)',
  },
  zoneLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: '48%',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  legendValue: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 'auto',
    fontVariant: ['tabular-nums'],
  },
});
