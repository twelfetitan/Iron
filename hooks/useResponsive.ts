import { useWindowDimensions } from 'react-native';

export const MAX_CONTENT_WIDTH = 720;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isSmallMobile = width < 380;
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const horizontalPadding = isSmallMobile ? 12 : 16;

  return {
    width,
    height,
    isSmallMobile,
    isMobile,
    isTablet,
    isDesktop,
    maxContentWidth: MAX_CONTENT_WIDTH,
    contentWidth,
    horizontalPadding,
    /** Estilo reutilizable para centrar el contenido en pantallas grandes */
    containerStyle: {
      width: '100%' as const,
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center' as const,
    },
  };
}
