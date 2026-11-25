export const Colors = {
  dark: {
    background: '#0F0F0F',
    surface: '#1A1A1A',
    surfaceElevated: '#252525',
    primary: '#FF6B35',
    primaryMuted: '#FF6B3520',
    secondary: '#4ECDC4',
    accent: '#FFE66D',
    text: '#FFFFFF',
    textSecondary: '#A0A0A0',
    textMuted: '#606060',
    border: '#2A2A2A',
    success: '#4CAF50',
    warning: '#FFC107',
    error: '#F44336',
    card: '#1E1E1E',
    tabBar: '#141414',
    separator: '#2A2A2A',
  },
  light: {
    background: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceElevated: '#FAFAFA',
    primary: '#FF6B35',
    primaryMuted: '#FF6B3520',
    secondary: '#4ECDC4',
    accent: '#F0A500',
    text: '#0F0F0F',
    textSecondary: '#606060',
    textMuted: '#A0A0A0',
    border: '#E0E0E0',
    success: '#4CAF50',
    warning: '#FFC107',
    error: '#F44336',
    card: '#FFFFFF',
    tabBar: '#FFFFFF',
    separator: '#E0E0E0',
  },
};

export type ColorScheme = typeof Colors.dark;

export const Typography = {
  h1: { fontSize: 32, fontWeight: '700' as const },
  h2: { fontSize: 24, fontWeight: '700' as const },
  h3: { fontSize: 20, fontWeight: '600' as const },
  h4: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  caption: { fontSize: 11, fontWeight: '400' as const },
  button: { fontSize: 16, fontWeight: '600' as const },
  number: { fontSize: 48, fontWeight: '700' as const },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};
