import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useExerciseStore } from '../../store/exerciseStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { MuscleSilhouette } from '../../components/ui/MuscleSilhouette';
import { Spacing, BorderRadius } from '../../constants/theme';
import { MUSCLE_LABELS, BODY_MUSCLES } from '../../constants/muscles';
import { EQUIPMENT_LABELS, GYM_EQUIPMENT_OPTIONS } from '../../constants/equipment';
import { generateId } from '../../lib/workoutUtils';
import { MuscleGroup, EquipmentType, Exercise, MuscleInvolvement } from '../../types';

export default function CreateExerciseScreen() {
  const { colors } = useTheme();
  const { containerStyle, horizontalPadding } = useResponsive();
  const router = useRouter();
  const { addExercise } = useExerciseStore();

  const [name, setName] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>('pecho');
  const [secondaryMuscles, setSecondaryMuscles] = useState<MuscleGroup[]>([]);
  const [equipment, setEquipment] = useState<EquipmentType>('barra');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Estados de modales desplegables
  const [showMusclePicker, setShowMusclePicker] = useState(false);
  const [showSecondaryPicker, setShowSecondaryPicker] = useState(false);
  const [showEquipmentPicker, setShowEquipmentPicker] = useState(false);

  const toggleSecondaryMuscle = (muscle: MuscleGroup) => {
    if (muscle === primaryMuscle) return;
    setSecondaryMuscles((prev) =>
      prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showAlert('Campo obligatorio', 'Por favor introduce el nombre del ejercicio.');
      return;
    }

    setIsSaving(true);
    const muscleInvolvement: MuscleInvolvement[] = [
      { muscle: primaryMuscle, percentage: secondaryMuscles.length > 0 ? 65 : 100 },
      ...secondaryMuscles.map((m) => ({
        muscle: m,
        percentage: Math.floor(35 / Math.max(1, secondaryMuscles.length)),
      })),
    ];

    const total = muscleInvolvement.reduce((s, m) => s + m.percentage, 0);
    if (muscleInvolvement.length > 0) {
      muscleInvolvement[0].percentage += 100 - total;
    }

    const exercise: Exercise = {
      id: generateId('ex_custom'),
      name: name.trim(),
      primaryMuscle,
      secondaryMuscles,
      muscleInvolvement,
      equipment,
      difficulty: 'intermedio',
      description: description.trim() || 'Ejercicio personalizado.',
      emoji: '',
      isFavorite: false,
      isCustom: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addExercise(exercise);
    setIsSaving(false);
    router.back();
  };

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
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          Crear Ejercicio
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
        {/* Vista previa en tiempo real estilo Hevy */}
        <View style={styles.previewContainer}>
          <MuscleSilhouette
            primaryMuscle={primaryMuscle}
            secondaryMuscles={secondaryMuscles}
            size={110}
          />
          <Text style={[styles.previewMuscleTitle, { color: colors.text }]}>
            {MUSCLE_LABELS[primaryMuscle]}
          </Text>
          <Text style={[styles.previewMuscleSub, { color: colors.textSecondary }]}>
            {secondaryMuscles.length > 0
              ? `Secundarios: ${secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}`
              : 'Músculo principal enfocado'}
          </Text>
        </View>

        {/* Nombre del ejercicio */}
        <Card style={styles.card}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            NOMBRE DEL EJERCICIO *
          </Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
            ]}
            value={name}
            onChangeText={setName}
            placeholder="Ej: Press de banca con mancuernas"
            placeholderTextColor={colors.textMuted}
            autoFocus
          />
        </Card>

        {/* Selector Desplegable: Grupo Muscular Principal */}
        <Card style={styles.card}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>MÚSCULO PRINCIPAL</Text>
          <TouchableOpacity
            onPress={() => setShowMusclePicker(true)}
            style={[
              styles.dropdownTrigger,
              { borderColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.dropdownLeft}>
              <MuscleSilhouette primaryMuscle={primaryMuscle} size={36} />
              <Text style={[styles.dropdownValue, { color: colors.text }]}>
                {MUSCLE_LABELS[primaryMuscle]}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Selector Desplegable: Músculos Secundarios (Opcional) */}
        <Card style={styles.card}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            MÚSCULOS SECUNDARIOS (OPCIONAL)
          </Text>
          <TouchableOpacity
            onPress={() => setShowSecondaryPicker(true)}
            style={[
              styles.dropdownTrigger,
              { borderColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.dropdownLeft}>
              <Ionicons
                name="body-outline"
                size={24}
                color={colors.primary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.dropdownValue,
                  { color: secondaryMuscles.length > 0 ? colors.text : colors.textMuted },
                ]}
              >
                {secondaryMuscles.length > 0
                  ? secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')
                  : 'Ninguno seleccionado (toca para elegir)'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Selector Desplegable: Equipamiento */}
        <Card style={styles.card}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>EQUIPAMIENTO</Text>
          <TouchableOpacity
            onPress={() => setShowEquipmentPicker(true)}
            style={[
              styles.dropdownTrigger,
              { borderColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.dropdownLeft}>
              <Ionicons
                name="barbell-outline"
                size={22}
                color={colors.primary}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.dropdownValue, { color: colors.text }]}>
                {EQUIPMENT_LABELS[equipment] || equipment}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Instrucciones opcionales */}
        <Card style={styles.card}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            INSTRUCCIONES / NOTAS DE TÉCNICA (OPCIONAL)
          </Text>
          <TextInput
            style={[
              styles.textarea,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
            ]}
            value={description}
            onChangeText={setDescription}
            placeholder="Añade recordatorios de postura, agarre o técnica..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={3}
          />
        </Card>
      </ScrollView>

      {/* Modal Desplegable Músculo Principal con vista visual */}
      <Modal visible={showMusclePicker} animationType="slide" presentationStyle="pageSheet">
        <View
          style={[styles.modalContainer, containerStyle, { backgroundColor: colors.background }]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Selecciona Músculo Principal
            </Text>
            <TouchableOpacity onPress={() => setShowMusclePicker(false)}>
              <Ionicons name="close" size={26} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {BODY_MUSCLES.map((muscle) => {
              const isSelected = primaryMuscle === muscle;
              return (
                <TouchableOpacity
                  key={muscle}
                  onPress={() => {
                    setPrimaryMuscle(muscle);
                    setSecondaryMuscles((prev) => prev.filter((m) => m !== muscle));
                    setShowMusclePicker(false);
                  }}
                  style={[
                    styles.muscleOptionRow,
                    {
                      borderColor: isSelected ? colors.primary : colors.border,
                      backgroundColor: isSelected ? colors.primary + '18' : colors.surface,
                    },
                  ]}
                >
                  <MuscleSilhouette primaryMuscle={muscle} size={50} />
                  <Text
                    style={[
                      styles.muscleOptionText,
                      { color: isSelected ? colors.primary : colors.text },
                    ]}
                  >
                    {MUSCLE_LABELS[muscle]}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color={colors.primary}
                      style={{ marginLeft: 'auto' }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Desplegable Músculos Secundarios */}
      <Modal visible={showSecondaryPicker} animationType="slide" presentationStyle="pageSheet">
        <View
          style={[styles.modalContainer, containerStyle, { backgroundColor: colors.background }]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Músculos Secundarios</Text>
            <TouchableOpacity onPress={() => setShowSecondaryPicker(false)}>
              <Ionicons name="checkmark" size={26} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {BODY_MUSCLES.filter((m) => m !== primaryMuscle).map((muscle) => {
              const isSelected = secondaryMuscles.includes(muscle);
              return (
                <TouchableOpacity
                  key={muscle}
                  onPress={() => toggleSecondaryMuscle(muscle)}
                  style={[
                    styles.muscleOptionRow,
                    {
                      borderColor: isSelected ? colors.primary : colors.border,
                      backgroundColor: isSelected ? colors.primary + '18' : colors.surface,
                    },
                  ]}
                >
                  <MuscleSilhouette primaryMuscle={muscle} size={46} />
                  <Text
                    style={[
                      styles.muscleOptionText,
                      { color: isSelected ? colors.primary : colors.text },
                    ]}
                  >
                    {MUSCLE_LABELS[muscle]}
                  </Text>
                  <Ionicons
                    name={isSelected ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isSelected ? colors.primary : colors.textMuted}
                    style={{ marginLeft: 'auto' }}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Desplegable Equipamiento */}
      <Modal visible={showEquipmentPicker} animationType="slide" presentationStyle="pageSheet">
        <View
          style={[styles.modalContainer, containerStyle, { backgroundColor: colors.background }]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Selecciona Equipamiento</Text>
            <TouchableOpacity onPress={() => setShowEquipmentPicker(false)}>
              <Ionicons name="close" size={26} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {GYM_EQUIPMENT_OPTIONS.map((eq) => {
              const isSelected = equipment === eq;
              return (
                <TouchableOpacity
                  key={eq}
                  onPress={() => {
                    setEquipment(eq);
                    setShowEquipmentPicker(false);
                  }}
                  style={[
                    styles.eqOptionRow,
                    {
                      borderColor: isSelected ? colors.primary : colors.border,
                      backgroundColor: isSelected ? colors.primary + '18' : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.eqOptionText,
                      { color: isSelected ? colors.primary : colors.text },
                    ]}
                  >
                    {EQUIPMENT_LABELS[eq]}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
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
  title: { fontSize: 18, fontWeight: '700' },
  scroll: { padding: Spacing.md, paddingBottom: 60 },
  previewContainer: { alignItems: 'center', marginVertical: Spacing.md },
  previewMuscleTitle: { fontSize: 20, fontWeight: '800', marginTop: 10 },
  previewMuscleSub: { fontSize: 13, marginTop: 2, textAlign: 'center' },
  card: { marginBottom: Spacing.md },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
    minWidth: 0,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: 12,
    fontSize: 14,
    minHeight: 70,
    textAlignVertical: 'top',
    minWidth: 0,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  dropdownValue: { fontSize: 15, fontWeight: '600', marginLeft: 10, flexShrink: 1 },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalList: { padding: Spacing.md, gap: 10 },
  muscleOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    gap: 14,
  },
  muscleOptionText: { fontSize: 16, fontWeight: '700' },
  eqOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
  },
  eqOptionText: { fontSize: 16, fontWeight: '600' },
});
