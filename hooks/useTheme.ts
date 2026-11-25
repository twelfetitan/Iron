import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';
import { Colors, ColorScheme } from '../constants/theme';

export function useTheme(): { colors: ColorScheme; isDark: boolean } {
  const { settings } = useSettingsStore();
  const systemScheme = useColorScheme();
  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && systemScheme === 'dark');
  return { colors: isDark ? Colors.dark : Colors.light, isDark };
}
