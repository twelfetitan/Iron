import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { MuscleGroup } from '../../types';
import { MUSCLE_COLORS } from '../../constants/muscles';

interface MuscleSilhouetteProps {
  primaryMuscle: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  size?: number;
}

export function MuscleSilhouette({
  primaryMuscle,
  secondaryMuscles = [],
  size = 56,
}: MuscleSilhouetteProps) {
  const baseColor = '#2A2C33';
  const primaryHighlight = MUSCLE_COLORS[primaryMuscle] || '#FF6B35';
  const secondaryHighlight = '#FFA270';

  const getColor = (part: MuscleGroup) => {
    if (primaryMuscle === part) return primaryHighlight;
    if (secondaryMuscles.includes(part)) return secondaryHighlight;
    return baseColor;
  };

  const scale = size / 100;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Fondo / Tarjeta circular estética estilo Hevy */}
        <Circle cx="50" cy="50" r="48" fill="#18191E" stroke="#2B2D35" strokeWidth="2" />

        <G transform={`translate(0, 0)`}>
          {/* Cabeza / Cuello */}
          <Circle cx="50" cy="18" r="8" fill={getColor('cuello')} />
          <Rect x="47" y="24" width="6" height="6" rx="2" fill={getColor('cuello')} />

          {/* Hombros (deltoides) */}
          <Circle cx="32" cy="33" r="5.5" fill={getColor('hombros')} />
          <Circle cx="68" cy="33" r="5.5" fill={getColor('hombros')} />

          {/* Pecho (Pectoral mayor y menor) */}
          <Path
            d="M 37 32 C 43 32, 48 35, 49 39 L 49 43 C 44 43, 37 40, 36 34 Z"
            fill={getColor('pecho')}
          />
          <Path
            d="M 63 32 C 57 32, 52 35, 51 39 L 51 43 C 56 43, 63 40, 64 34 Z"
            fill={getColor('pecho')}
          />

          {/* Core / Abdomen / Zona media */}
          <Path
            d="M 43 45 L 57 45 L 54 57 L 46 57 Z"
            fill={getColor('core')}
          />

          {/* Espalda / Dorsal (visible en bordes del torso) */}
          {primaryMuscle === 'espalda' && (
            <Path
              d="M 34 35 L 40 46 L 37 53 L 32 39 Z M 66 35 L 60 46 L 63 53 L 68 39 Z"
              fill={primaryHighlight}
            />
          )}

          {/* Brazos: Bíceps / Tríceps */}
          <Path
            d="M 28 37 C 26 41, 26 46, 29 49 L 32 46 C 30 43, 30 39, 32 37 Z"
            fill={primaryMuscle === 'triceps' ? getColor('triceps') : getColor('biceps')}
          />
          <Path
            d="M 72 37 C 74 41, 74 46, 71 49 L 68 46 C 70 43, 70 39, 68 37 Z"
            fill={primaryMuscle === 'triceps' ? getColor('triceps') : getColor('biceps')}
          />

          {/* Antebrazos */}
          <Rect x="26" y="50" width="4.5" height="11" rx="2" fill={getColor('antebrazo')} />
          <Rect x="69.5" y="50" width="4.5" height="11" rx="2" fill={getColor('antebrazo')} />

          {/* Glúteos / Cadera */}
          <Path
            d="M 42 58 L 58 58 L 56 64 L 44 64 Z"
            fill={getColor('gluteo')}
          />

          {/* Piernas: Cuádriceps / Femoral */}
          <Path
            d="M 43 65 L 48 65 L 47 78 L 41 78 Z"
            fill={primaryMuscle === 'femoral' ? getColor('femoral') : getColor('cuadriceps')}
          />
          <Path
            d="M 52 65 L 57 65 L 59 78 L 53 78 Z"
            fill={primaryMuscle === 'femoral' ? getColor('femoral') : getColor('cuadriceps')}
          />

          {/* Gemelos / Pantorrillas */}
          <Path
            d="M 41 80 L 46 80 L 45 92 L 42 92 Z"
            fill={getColor('gemelos')}
          />
          <Path
            d="M 54 80 L 59 80 L 58 92 L 55 92 Z"
            fill={getColor('gemelos')}
          />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
