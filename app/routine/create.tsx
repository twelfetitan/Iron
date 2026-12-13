import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useRoutineStore } from '../../store/routineStore';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spacing, BorderRadius } from '../../constants/theme';
import { generateId } from '../../lib/workoutUtils';
import { MUSCLE_LABELS } from '../../constants/muscles';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { Routine, RoutineDay, RoutineExercise, RoutineSet, Exercise } from '../../types';

export default function CreateRoutineScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { addRoutine } = useRoutineStore();
  const { exercises } = useExerciseStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [days, setDays] = useState<RoutineDay[]>([
    { id: generateId('day'), name: 'Día 1: Empuje / Pecho', order: 0, exercises: [] },
  ]);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [activeDayId, setActiveDayId] = useState<string | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const addDay = () => {
    setDays((prev) => [
      ...prev,
      { id: generateId('day'), name: `Día ${prev.length + 1}`, order: prev.length, exercises: [] },
    ]);
  };

  const removeDay = (dayId: string) => {
    if (days.length <= 1) {
      showAlert('Requisito', 'La rutina debe contener al menos 1 día de entrenamiento.');
      return;
    }
    setDays((prev) => prev.filter((d) => d.id !== dayId));
  };

  const addExerciseToDay = (dayId: string, exercise: Exercise) => {
    const defaultSet: RoutineSet = {
      id: generateId('rs'),
      targetReps: 10,
      targetWeight: 0,
      restSeconds: 90,
      notes: '',
    };
    const routineExercise: RoutineExercise = {
      id: generateId('rex'),
      exerciseId: exercise.id,
      order: 0,
      sets: [
        defaultSet,
        { ...defaultSet, id: generateId('rs') },
        { ...defaultSet, id: generateId('rs') },
      ],
      notes: '',
      weightIncrement: 2.5,
    };
    setDays((prev) =>
      prev.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, routineExercise] } : d))
    );
    setShowExercisePicker(false);
    setExerciseSearch('');
  };

  const removeExerciseFromDay = (dayId: string, routineExId: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId ? { ...d, exercises: d.exercises.filter((e) => e.id !== routineExId) } : d
      )
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showAlert('Campo obligatorio', 'Por favor introduce el nombre de la rutina.');
      return;
    }
    setIsSaving(true);
    const routine: Routine = {
      id: generateId('routine'),
      name: name.trim(),
      description: description.trim(),
      days,
      isTemplate: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await addRoutine(routine);
    setIsSaving(false);
    router.back();
  };

  const filteredExercises = exercises.filter((e) =>
    exerciseSearch ? e.name.toLowerCase().includes(exerciseSearch.toLowerCase()) : true
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View
        style={[
          styles.header,
          containerStyle,
          { borderBottomColor: colors.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          Nueva Rutina
        </Text>
        <Button onPress={handleSave} title="Guardar" size="sm" isLoading={isSaving} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card}>
          <TextInput
            style={[styles.nameInput, { color: colors.text, borderBottomColor: colors.border }]}
            value={name}
            onChangeText={setName}
            placeholder="Nombre de la rutina (ej: Torso Pierna 4 días)"
            placeholderTextColor={colors.textMuted}
            autoFocus
          />
          <TextInput
            style={[styles.descInput, { color: colors.textSecondary }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Descripción opcional de la rutina..."
            placeholderTextColor={colors.textMuted}
            multiline
          />
        </Card>

        {days.map((day) => (
          <Card key={day.id} style={styles.card}>
            <View style={styles.dayHeader}>
              <TextInput
                style={[styles.dayName, { color: colors.text, borderBottomColor: colors.border }]}
                value={day.name}
                onChangeText={(text) =>
                  setDays((prev) => prev.map((d) => (d.id === day.id ? { ...d, name: text } : d)))
                }
              />
              <TouchableOpacity
                onPress={() => removeDay(day.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            </View>

            {day.exercises.map((rex) => {
              const ex = exercises.find((e) => e.id === rex.exerciseId);
              if (!ex) return null;
              return (
                <View key={rex.id} style={[styles.exRow, { borderBottomColor: colors.border }]}>
                  <MuscleSilhouette
                    primaryMuscle={ex.primaryMuscle}
                    secondaryMuscles={ex.secondaryMuscles}
                    size={40}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.exName, { color: colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.exInfo, { color: colors.textSecondary }]}>
                      {rex.sets.length} series · {MUSCLE_LABELS[ex.primaryMuscle]}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => removeExerciseFromDay(day.id, rex.id)}>
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              );
            })}

            <TouchableOpacity
              onPress={() => {
                setActiveDayId(day.id);
                setShowExercisePicker(true);
              }}
              style={[
                styles.addExBtn,
                { borderColor: colors.primary, backgroundColor: colors.primary + '10' },
              ]}
            >
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={[styles.addExText, { color: colors.primary }]}>
                Añadir ejercicio a {day.name}
              </Text>
            </TouchableOpacity>
          </Card>
        ))}

        <TouchableOpacity
          onPress={addDay}
          style={[
            styles.addDayBtn,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.addDayText, { color: colors.textSecondary }]}>
            Añadir otro día de entrenamiento
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal selector de ejercicio */}
      <Modal visible={showExercisePicker} animationType="slide" presentationStyle="pageSheet">
        <View
          style={[styles.pickerContainer, containerStyle, { backgroundColor: colors.background }]}
        >
          <View style={[styles.pickerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Seleccionar ejercicio</Text>
            <TouchableOpacity
              onPress={() => {
                setShowExercisePicker(false);
                setExerciseSearch('');
              }}
            >
              <Ionicons name="close" size={26} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View
            style={[
              styles.pickerSearch,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.pickerSearchInput, { color: colors.text }]}
              placeholder="Buscar ejercicio..."
              placeholderTextColor={colors.textMuted}
              value={exerciseSearch}
              onChangeText={setExerciseSearch}
              autoFocus
            />
          </View>
          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => activeDayId && addExerciseToDay(activeDayId, item)}
                style={[styles.pickerItem, { borderBottomColor: colors.border }]}
              >
                <MuscleSilhouette
                  primaryMuscle={item.primaryMuscle}
                  secondaryMuscles={item.secondaryMuscles}
                  size={44}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.pickerItemName, { color: colors.text }]}>{item.name}</Text>
                  <Text style={[styles.pickerItemMuscle, { color: colors.textSecondary }]}>
                    {MUSCLE_LABELS[item.primaryMuscle]}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '700' },
  scroll: { padding: Spacing.md, paddingBottom: 60 },
  card: { marginBottom: Spacing.md },
  nameInput: {
    fontSize: 18,
    fontWeight: '700',
    borderBottomWidth: 1,
    paddingBottom: 8,
    marginBottom: 8,
  },
  descInput: { fontSize: 14, minHeight: 36 },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  dayName: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    minWidth: 0,
    borderBottomWidth: 1,
    paddingBottom: 4,
    marginRight: 12,
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  exName: { fontSize: 14, fontWeight: '600' },
  exInfo: { fontSize: 12, marginTop: 1 },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    gap: 6,
    borderStyle: 'dashed',
  },
  addExText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  addDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    gap: 8,
  },
  addDayText: { fontSize: 14, fontWeight: '700' },
  pickerContainer: { flex: 1 },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
  },
  pickerTitle: { fontSize: 18, fontWeight: '700' },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.md,
    paddingHorizontal: Spacing.sm,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  pickerSearchInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  pickerItemName: { fontSize: 15, fontWeight: '600' },
  pickerItemMuscle: { fontSize: 12 },
});
