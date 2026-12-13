import { Alert, Platform } from 'react-native';
import { useAlertStore, AlertButton } from '../store/alertStore';

export type { AlertButton };

/**
 * Cross-platform alert/confirm dialog.
 * On native iOS/Android uses Alert.alert; on web uses GlobalAlertModal
 * because react-native-web's Alert.alert is a no-op.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS === 'web') {
    useAlertStore.getState().show(title, message, buttons);
    return;
  }
  Alert.alert(title, message, buttons as any);
}
