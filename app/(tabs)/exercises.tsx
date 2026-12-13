import React from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { MUSCLE_LABELS, ALL_MUSCLES } from '../../constants/muscles';
import { EQUIPMENT_LABELS } from '../../constants/equipment';
import { Spacing, BorderRadius } from '../../constants/theme';
import { Exercise, MuscleGroup } from '../../types';

const MUSCLE_OPTIONS: { value: MuscleGroup | 'todas'; label: string }[] = [
  { value: 'todas', label: 'Todos' },
  ...ALL_MUSCLES.map((m) => ({ value: m, label: MUSCLE_LABELS[m] })),
];

export default function ExercisesScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { getFilteredExercises, filters, setFilters, toggleFavorite } = useExerciseStore();
  const exercises = getFilteredExercises();

  const renderExercise = ({ item }: { item: Exercise }) => (
    <TouchableOpacity
      onPress={() => router.push(`/exercise/${item.id}` as any)}
      activeOpacity={0.7}
    >
      <Card style={styles.exerciseCard}>
        <View style={styles.exerciseRow}>
          <MuscleSilhouette
            primaryMuscle={item.primaryMuscle}
            secondaryMuscles={item.secondaryMuscles}
            size={52}
          />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.exerciseName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.exerciseMuscle, { color: colors.textSecondary }]}>
              {MUSCLE_LABELS[item.primaryMuscle]} ·{' '}
              {EQUIPMENT_LABELS[item.equipment] || item.equipment}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => toggleFavorite(item.id)}
            style={styles.favoriteBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={item.isFavorite ? 'heart' : 'heart-outline'}
              size={22}
              color={item.isFavorite ? colors.error : colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View
        style={[
          styles.header,
          containerStyle,
          { borderBottomColor: colors.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
          <Text style={[styles.title, { color: colors.text }]}>Ejercicios</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {exercises.length} disponibles
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/exercise/create' as any)}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Búsqueda */}
      <View
        style={[containerStyle, { paddingHorizontal: horizontalPadding, marginTop: Spacing.md }]}
      >
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Buscar por nombre o músculo..."
            placeholderTextColor={colors.textMuted}
            value={filters.search}
            onChangeText={(text) => setFilters({ search: text })}
          />
          {filters.search ? (
            <TouchableOpacity onPress={() => setFilters({ search: '' })}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filtros de músculos */}
      <View style={[styles.filtersWrapper, containerStyle]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filtersContent, { paddingHorizontal: horizontalPadding }]}
        >
          {MUSCLE_OPTIONS.map((opt) => {
            const isSelected = filters.muscle === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setFilters({ muscle: opt.value as any })}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? '#fff' : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Filtro favoritos */}
      <View style={[styles.favRow, containerStyle, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={() => setFilters({ onlyFavorites: !filters.onlyFavorites })}
          style={[
            styles.favChip,
            {
              backgroundColor: filters.onlyFavorites ? colors.error + '25' : colors.surface,
              borderColor: filters.onlyFavorites ? colors.error : colors.border,
            },
          ]}
        >
          <Ionicons
            name={filters.onlyFavorites ? 'heart' : 'heart-outline'}
            size={14}
            color={filters.onlyFavorites ? colors.error : colors.textMuted}
          />
          <Text
            style={[
              styles.favChipText,
              { color: filters.onlyFavorites ? colors.error : colors.textSecondary },
            ]}
          >
            Solo Favoritos
          </Text>
        </TouchableOpacity>
      </View>

      {/* Lista */}
      <FlatList
        data={exercises}
        keyExtractor={(item) => item.id}
        renderItem={renderExercise}
        contentContainerStyle={[
          styles.list,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
        ListEmptyComponent={
          <EmptyState
            emoji="🔍"
            title="No se encontraron ejercicios"
            description="Intenta cambiar los filtros o el término de búsqueda."
            actionLabel="Crear ejercicio"
            onAction={() => router.push('/exercise/create' as any)}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 1 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15 },
  filtersWrapper: { marginTop: Spacing.sm, height: 42 },
  filtersContent: { paddingHorizontal: Spacing.md, gap: 8, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  favRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  favChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    gap: 6,
  },
  favChipText: { fontSize: 12, fontWeight: '600' },
  list: { padding: Spacing.md, paddingTop: 4, paddingBottom: 90 },
  exerciseCard: { marginBottom: Spacing.sm },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  exerciseEmoji: { fontSize: 26, width: 36, textAlign: 'center' },
  exerciseName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  exerciseMuscle: { fontSize: 13 },
  favoriteBtn: { padding: 4 },
});
