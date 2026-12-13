import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useRoutineStore } from '../../store/routineStore';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spacing, BorderRadius } from '../../constants/theme';
import { Routine } from '../../types';

export default function RoutinesScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { routines, deleteRoutine, duplicateRoutine } = useRoutineStore();

  const handleDelete = (routine: Routine) => {
    showAlert('Eliminar rutina', `¿Deseas eliminar la rutina "${routine.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => deleteRoutine(routine.id),
      },
    ]);
  };

  const renderRoutine = ({ item }: { item: Routine }) => {
    const totalExercises = item.days.reduce((sum, d) => sum + d.exercises.length, 0);

    return (
      <Card style={styles.card}>
        <TouchableOpacity
          onPress={() => router.push(`/routine/${item.id}` as any)}
          style={styles.routineMain}
          activeOpacity={0.7}
        >
          <View style={{ flex: 1 }}>
            <View style={styles.routineHeader}>
              <Text style={[styles.routineName, { color: colors.text }]}>{item.name}</Text>
              {item.isTemplate && (
                <View style={[styles.templateBadge, { backgroundColor: colors.secondary + '25' }]}>
                  <Text style={[styles.templateText, { color: colors.secondary }]}>Plantilla</Text>
                </View>
              )}
            </View>
            {item.description ? (
              <Text style={[styles.routineDesc, { color: colors.textSecondary }]}>
                {item.description}
              </Text>
            ) : null}
            <Text style={[styles.routineDays, { color: colors.textMuted }]}>
              {item.days.length} {item.days.length === 1 ? 'día' : 'días'} · {totalExercises}{' '}
              ejercicios
            </Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.routineActions, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => router.push(`/routine/${item.id}` as any)}
            style={styles.actionBtn}
          >
            <Ionicons name="eye-outline" size={16} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.primary }]}>Ver días</Text>
          </TouchableOpacity>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <TouchableOpacity onPress={() => duplicateRoutine(item.id)} style={styles.actionBtn}>
            <Ionicons name="copy-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.actionText, { color: colors.textSecondary }]}>Duplicar</Text>
          </TouchableOpacity>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={16} color={colors.error} />
            <Text style={[styles.actionText, { color: colors.error }]}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View
        style={[
          styles.header,
          containerStyle,
          { borderBottomColor: colors.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
          <Text style={[styles.title, { color: colors.text }]}>Rutinas</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Tus programas de entrenamiento
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/routine/create' as any)}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={routines}
        keyExtractor={(item) => item.id}
        renderItem={renderRoutine}
        contentContainerStyle={[
          styles.list,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
        ListEmptyComponent={
          <EmptyState
            emoji="📋"
            title="Sin rutinas"
            description="Crea tu propia rutina dividida por días o utiliza las plantillas predefinidas."
            actionLabel="Crear rutina"
            onAction={() => router.push('/routine/create' as any)}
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
  list: { padding: Spacing.md, paddingBottom: 90 },
  card: { marginBottom: Spacing.md, padding: 0, overflow: 'hidden' },
  routineMain: { padding: Spacing.md },
  routineHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  routineName: { fontSize: 17, fontWeight: '700', flex: 1, minWidth: 0 },
  templateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    flexShrink: 0,
  },
  templateText: { fontSize: 11, fontWeight: '700' },
  routineDesc: { fontSize: 13, marginBottom: 6, lineHeight: 18 },
  routineDays: { fontSize: 12 },
  routineActions: { flexDirection: 'row', borderTopWidth: 1 },
  actionBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 4,
  },
  actionText: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  divider: { width: 1, marginVertical: 8 },
});
