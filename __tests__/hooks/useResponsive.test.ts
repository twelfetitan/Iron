import { Dimensions } from 'react-native';
import { renderHook, act } from '@testing-library/react-native';
import { useResponsive, MAX_CONTENT_WIDTH } from '../../hooks/useResponsive';

describe('useResponsive', () => {
  it('detects small mobile screens (< 380px)', () => {
    act(() => {
      Dimensions.set({ window: { width: 320, height: 568, scale: 2, fontScale: 1 } });
    });
    const { result } = renderHook(() => useResponsive());
    expect(result.current.isSmallMobile).toBe(true);
    expect(result.current.isMobile).toBe(true);
    expect(result.current.isDesktop).toBe(false);
    expect(result.current.horizontalPadding).toBe(12);
    expect(result.current.contentWidth).toBe(320);
  });

  it('detects standard mobile screens (380px - 767px)', () => {
    act(() => {
      Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
    });
    const { result } = renderHook(() => useResponsive());
    expect(result.current.isSmallMobile).toBe(false);
    expect(result.current.isMobile).toBe(true);
    expect(result.current.horizontalPadding).toBe(16);
    expect(result.current.contentWidth).toBe(390);
  });

  it('caps contentWidth to MAX_CONTENT_WIDTH on desktop', () => {
    act(() => {
      Dimensions.set({ window: { width: 1440, height: 900, scale: 1, fontScale: 1 } });
    });
    const { result } = renderHook(() => useResponsive());
    expect(result.current.isDesktop).toBe(true);
    expect(result.current.isMobile).toBe(false);
    expect(result.current.contentWidth).toBe(MAX_CONTENT_WIDTH);
    expect(result.current.containerStyle.maxWidth).toBe(MAX_CONTENT_WIDTH);
  });
});
