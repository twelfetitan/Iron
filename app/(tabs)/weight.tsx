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
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
import { showAlert } from '../../lib/alert';
import { useBodyWeightStore } from '../../store/bodyWeightStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spacing, BorderRadius } from '../../constants/theme';
import { generateId, getTodayString } from '../../lib/workoutUtils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function WeightScreen() {
  const { colors } = useTheme();
  const { contentWidth, containerStyle, horizontalPadding } = useResponsive();
  const { entries, addEntry, deleteEntry, weightGoal, setWeightGoal } = useBodyWeightStore();
  const [showAdd, setShowAdd] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [goalInput, setGoalInput] = useState(weightGoal?.toString() ?? '');

  const latestWeight = entries[0]?.weight;
  const firstWeight = entries[entries.length - 1]?.weight;
  const diff = latestWeight && firstWeight ? latestWeight - firstWeight : null;
  const goalDiff = latestWeight && weightGoal ? latestWeight - weightGoal : null;

  const handleAddEntry = async () => {
    const weight = parseFloat(weightInput.replace(',', '.'));
    if (isNaN(weight) || weight <= 0) {
      showAlert('Error', 'Introduce un peso válido en kg.');
      return;
    }
    await addEntry({
      id: generateId('bw'),
      date: getTodayString(),
      weight,
      notes: notesInput,
      createdAt: new Date().toISOString(),
    });
    setWeightInput('');
    setNotesInput('');
    setShowAdd(false);
  };

  const handleSetGoal = () => {
    const goal = parseFloat(goalInput.replace(',', '.'));
    if (!isNaN(goal) && goal > 0) {
      setWeightGoal(goal);
      showAlert('Objetivo fijado', `Tu peso objetivo se ha guardado en ${goal} kg.`);
    } else {
      setWeightGoal(undefined);
    }
  };

  // Coordenadas para mini-gráfica nativa SVG/View
  const last30 = entries.slice(0, 30).reverse();
  const minW = last30.length > 0 ? Math.min(...last30.map((e) => e.weight)) - 1 : 50;
  const maxW = last30.length > 0 ? Math.max(...last30.map((e) => e.weight)) + 1 : 100;
  const graphW = Math.max(200, contentWidth - 64);
  const graphH = 110;

  const toX = (i: number) => (last30.length <= 1 ? graphW / 2 : (i / (last30.length - 1)) * graphW);
  const toY = (w: number) => graphH - ((w - minW) / Math.max(1, maxW - minW)) * graphH;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          containerStyle,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.topHeader}>
          <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
            <Text style={[styles.title, { color: colors.text }]}>Peso Corporal</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Control de evolución y peso objetivo
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAdd(true)}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Resumen principal */}
        {latestWeight && (
          <Card style={styles.card}>
            <Text style={[styles.currentLabel, { color: colors.textSecondary }]}>
              Último registro
            </Text>
            <Text style={[styles.currentWeight, { color: colors.text }]}>
              {latestWeight} <Text style={{ fontSize: 24 }}>kg</Text>
            </Text>
            <View style={styles.diffs}>
              {diff !== null && (
                <View style={styles.diffItem}>
                  <Text
                    style={[styles.diffValue, { color: diff <= 0 ? colors.success : colors.error }]}
                  >
                    {diff > 0 ? '+' : ''}
                    {diff.toFixed(1)} kg
                  </Text>
                  <Text style={[styles.diffLabel, { color: colors.textMuted }]}>
                    vs primer registro
                  </Text>
                </View>
              )}
              {goalDiff !== null && weightGoal && (
                <View style={styles.diffItem}>
                  <Text
                    style={[
                      styles.diffValue,
                      { color: Math.abs(goalDiff) < 1 ? colors.success : colors.warning },
                    ]}
                  >
                    {goalDiff > 0 ? '+' : ''}
                    {goalDiff.toFixed(1)} kg
                  </Text>
                  <Text style={[styles.diffLabel, { color: colors.textMuted }]}>
                    vs objetivo ({weightGoal} kg)
                  </Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Gráfica de evolución */}
        {last30.length >= 2 && (
          <Card style={styles.card}>
            <Text style={[styles.graphTitle, { color: colors.textSecondary }]}>
              Evolución reciente ({last30.length} registros)
            </Text>
            <View style={[styles.graph, { height: graphH + 24 }]}>
              <View style={{ width: graphW, height: graphH, position: 'relative' }}>
                {last30.map((entry, i) => {
                  if (i === 0) return null;
                  const x1 = toX(i - 1);
                  const y1 = toY(last30[i - 1].weight);
                  const x2 = toX(i);
                  const y2 = toY(entry.weight);
                  const len = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
                  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
                  return (
                    <View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: x1,
                        top: y1,
                        width: len,
                        height: 2,
                        backgroundColor: colors.primary,
                        transformOrigin: '0 50%',
                        transform: [{ rotate: `${angle}deg` }],
                      }}
                    />
                  );
                })}
                {last30.map((entry, i) => (
                  <View
                    key={i}
                    style={{
                      position: 'absolute',
                      left: toX(i) - 4,
                      top: toY(entry.weight) - 4,
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.primary,
                    }}
                  />
                ))}
              </View>
              <View style={styles.graphLabels}>
                <Text style={[styles.graphLabel, { color: colors.textMuted }]}>
                  {last30[0] ? format(new Date(last30[0].date), 'd MMM', { locale: es }) : ''}
                </Text>
                <Text style={[styles.graphLabel, { color: colors.textMuted }]}>
                  {last30[last30.length - 1]
                    ? format(new Date(last30[last30.length - 1].date), 'd MMM', { locale: es })
                    : ''}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Peso objetivo */}
        <Card style={styles.card}>
          <Text style={[styles.goalTitle, { color: colors.text }]}>Fijar peso objetivo</Text>
          <View style={styles.goalRow}>
            <TextInput
              style={[
                styles.goalInput,
                { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
              ]}
              value={goalInput}
              onChangeText={setGoalInput}
              placeholder="Ej: 75.0"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
            <Text style={[styles.goalUnit, { color: colors.textSecondary }]}>kg</Text>
            <Button
              onPress={handleSetGoal}
              title="Fijar"
              size="sm"
              style={{ marginLeft: 'auto' }}
            />
          </View>
        </Card>

        {/* Historial */}
        <Text style={[styles.histTitle, { color: colors.text }]}>Historial de pesajes</Text>
        {entries.slice(0, 30).map((entry) => (
          <Card key={entry.id} style={styles.entryCard}>
            <View style={styles.entryRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.entryDate, { color: colors.text }]}>
                  {format(new Date(entry.date), "EEEE, d 'de' MMMM", { locale: es })}
                </Text>
                {entry.notes ? (
                  <Text style={[styles.entryNotes, { color: colors.textSecondary }]}>
                    {entry.notes}
                  </Text>
                ) : null}
              </View>
              <View style={styles.entryRight}>
                <Text style={[styles.entryWeight, { color: colors.text }]}>{entry.weight} kg</Text>
                <TouchableOpacity
                  onPress={() => deleteEntry(entry.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        ))}

        {entries.length === 0 && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>⚖️</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sin registros de peso</Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Añade tu peso de hoy para llevar el control de tu evolución corporal.
            </Text>
          </Card>
        )}
      </ScrollView>

      {/* Modal añadir peso */}
      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, containerStyle, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Registrar peso</Text>
            <View style={styles.modalInputRow}>
              <TextInput
                style={[
                  styles.modalInput,
                  { color: colors.text, borderBottomColor: colors.primary },
                ]}
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="0.0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                autoFocus
              />
              <Text style={[styles.modalUnit, { color: colors.textSecondary }]}>kg</Text>
            </View>
            <TextInput
              style={[styles.modalNotes, { color: colors.text, borderColor: colors.border }]}
              value={notesInput}
              onChangeText={setNotesInput}
              placeholder="Notas opcionales (ej: en ayunas, después de entrenar)..."
              placeholderTextColor={colors.textMuted}
              multiline
            />
            <View style={styles.modalButtons}>
              <Button
                onPress={() => setShowAdd(false)}
                title="Cancelar"
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button onPress={handleAddEntry} title="Guardar peso" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: Spacing.md, paddingBottom: 90 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { marginBottom: Spacing.md },
  currentLabel: { fontSize: 13, marginBottom: 4, fontWeight: '500' },
  currentWeight: { fontSize: 44, fontWeight: '800' },
  diffs: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.sm },
  diffItem: { alignItems: 'flex-start' },
  diffValue: { fontSize: 16, fontWeight: '700' },
  diffLabel: { fontSize: 12 },
  graphTitle: { fontSize: 13, marginBottom: Spacing.sm, fontWeight: '600' },
  graph: { alignItems: 'center' },
  graphLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 6,
  },
  graphLabel: { fontSize: 11 },
  goalTitle: { fontSize: 15, fontWeight: '700', marginBottom: Spacing.sm },
  goalRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  goalInput: {
    width: 100,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  goalUnit: { fontSize: 16, marginLeft: 8 },
  histTitle: { fontSize: 16, fontWeight: '700', marginBottom: Spacing.sm },
  entryCard: { marginBottom: Spacing.sm },
  entryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  entryDate: { fontSize: 14, fontWeight: '600' },
  entryNotes: { fontSize: 12, marginTop: 2 },
  entryRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  entryWeight: { fontSize: 18, fontWeight: '700' },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: Spacing.xs },
  emptyDesc: { fontSize: 13, textAlign: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: Spacing.xl },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: Spacing.lg, textAlign: 'center' },
  modalInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  modalInput: {
    width: 140,
    fontSize: 36,
    fontWeight: '800',
    borderBottomWidth: 2,
    paddingBottom: 6,
    textAlign: 'center',
  },
  modalUnit: { fontSize: 24, marginLeft: 8, fontWeight: '600' },
  modalNotes: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    minHeight: 60,
    marginBottom: Spacing.md,
    fontSize: 14,
  },
  modalButtons: { flexDirection: 'row', gap: Spacing.sm },
});
