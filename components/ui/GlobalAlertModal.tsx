import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAlertStore, AlertButton } from '../../store/alertStore';
import { useTheme } from '../../hooks/useTheme';
import { BorderRadius, Spacing } from '../../constants/theme';

export function GlobalAlertModal() {
  const { visible, title, message, buttons, hide } = useAlertStore();
  const { colors } = useTheme();

  if (!visible) return null;

  const handlePress = (btn: AlertButton) => {
    hide();
    if (btn.onPress) {
      btn.onPress();
    }
  };

  const useColumnLayout = buttons.length > 2 || buttons.some((b) => (b.text?.length ?? 0) > 14);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={hide}>
      <View style={styles.overlay}>
        <View
          style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          {message ? (
            <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
          ) : null}
          <View style={[styles.actions, useColumnLayout && styles.actionsColumn]}>
            {buttons.map((btn, idx) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              const bgColor = isDestructive
                ? colors.error
                : isCancel
                  ? colors.surfaceElevated
                  : colors.primary;
              const textColor = isCancel ? colors.text : '#FFFFFF';
              const borderColor = isCancel ? colors.border : 'transparent';

              return (
                <TouchableOpacity
                  key={`${btn.text ?? 'btn'}-${idx}`}
                  onPress={() => handlePress(btn)}
                  activeOpacity={0.8}
                  style={[
                    styles.button,
                    !useColumnLayout && styles.buttonRow,
                    {
                      backgroundColor: bgColor,
                      borderColor,
                      borderWidth: isCancel ? 1 : 0,
                    },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: textColor }]}>
                    {btn.text || 'Aceptar'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  actionsColumn: {
    flexDirection: 'column',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  buttonRow: {
    flex: 1,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
