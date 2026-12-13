import { Alert, Platform } from 'react-native';
import { showAlert } from '../../lib/alert';
import { useAlertStore } from '../../store/alertStore';

describe('showAlert', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    useAlertStore.getState().hide();
    jest.restoreAllMocks();
  });

  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('opens GlobalAlertModal store on web', () => {
    Platform.OS = 'web';
    const onConfirm = jest.fn();
    showAlert('Cancelar sesión', '¿Seguro?', [
      { text: 'Volver', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: onConfirm },
    ]);

    const state = useAlertStore.getState();
    expect(state.visible).toBe(true);
    expect(state.title).toBe('Cancelar sesión');
    expect(state.message).toBe('¿Seguro?');
    expect(state.buttons).toHaveLength(2);
  });

  it('provides a default button when buttons are omitted on web', () => {
    Platform.OS = 'web';
    showAlert('Aviso', 'Mensaje simple');

    const state = useAlertStore.getState();
    expect(state.visible).toBe(true);
    expect(state.buttons).toEqual([{ text: 'Aceptar', style: 'default' }]);
  });

  it('delegates to Alert.alert on native platforms', () => {
    Platform.OS = 'ios';
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    showAlert('Título', 'Mensaje');
    expect(spy).toHaveBeenCalledWith('Título', 'Mensaje', undefined);
  });
});
