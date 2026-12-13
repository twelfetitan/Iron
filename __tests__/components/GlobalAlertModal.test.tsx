import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { GlobalAlertModal } from '../../components/ui/GlobalAlertModal';
import { useAlertStore } from '../../store/alertStore';

describe('GlobalAlertModal', () => {
  beforeEach(() => {
    useAlertStore.getState().hide();
  });

  it('renders nothing when hidden', () => {
    const { queryByText } = render(<GlobalAlertModal />);
    expect(queryByText('Cancelar sesión')).toBeNull();
  });

  it('displays title, message, and executes button callback on press', () => {
    const onDiscard = jest.fn();
    useAlertStore.getState().show('Cancelar sesión', '¿Seguro que deseas descartar?', [
      { text: 'Continuar entrenando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: onDiscard },
    ]);

    const { getByText } = render(<GlobalAlertModal />);
    expect(getByText('Cancelar sesión')).toBeTruthy();
    expect(getByText('¿Seguro que deseas descartar?')).toBeTruthy();

    fireEvent.press(getByText('Descartar'));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(useAlertStore.getState().visible).toBe(false);
  });
});
