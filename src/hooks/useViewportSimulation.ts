import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { MobileOrientation, ViewportMode } from '../types/case';

interface ScreenOrientationWithLock extends ScreenOrientation {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
}

export function useViewportSimulation(showToast: (msg: string) => void) {
  const [viewportMode, setViewportMode] = useState<ViewportMode>('auto');
  const [mobileOrientation, setMobileOrientation] =
    useState<MobileOrientation>('portrait');
  const [tabletOrientation, setTabletOrientation] =
    useState<MobileOrientation>('landscape');
  const [windowSize, setWindowSize] = useState<{
    width: number;
    height: number;
  }>(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 }
  );
  const [forceLandscape, setForceLandscape] = useState(false);

  const windowPortrait =
    windowSize.height > windowSize.width && windowSize.width < 1024;

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      setWindowSize({ width, height });

      const portrait = height > width && width < 1024;
      if (!portrait && forceLandscape && viewportMode === 'auto') {
        setForceLandscape(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [forceLandscape, viewportMode]);

  const selectViewport = useCallback((mode: ViewportMode) => {
    setViewportMode(mode);
    setForceLandscape(false);
    if (mode === 'mobile') {
      setMobileOrientation('portrait');
    } else if (mode === 'tablet') {
      setTabletOrientation('landscape');
    }
  }, []);

  const toggleMobileOrientation = useCallback(() => {
    setForceLandscape(false);
    setMobileOrientation((prev) =>
      prev === 'portrait' ? 'landscape' : 'portrait'
    );
  }, []);

  const toggleTabletOrientation = useCallback(() => {
    setForceLandscape(false);
    setTabletOrientation((prev) =>
      prev === 'portrait' ? 'landscape' : 'portrait'
    );
  }, []);

  const activateLandscape = useCallback(async () => {
    if (viewportMode === 'mobile') {
      setForceLandscape(true);
      showToast('🔄 已將直式手機畫面強制旋轉 90° 為橫向簡報模式！');
      return;
    }

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = window.screen
        ?.orientation as ScreenOrientationWithLock | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape');
        return;
      }
    } catch {
      // iOS Safari 等不支援方向鎖定的瀏覽器，降級為 CSS 90 度旋轉
    }

    setForceLandscape(true);
    showToast('🔄 已切換為橫向簡報視野');
  }, [viewportMode, showToast]);

  const exitLandscape = useCallback(() => {
    setForceLandscape(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const isEffectivePortrait =
    viewportMode === 'mobile'
      ? mobileOrientation === 'portrait'
      : viewportMode === 'tablet'
      ? tabletOrientation === 'portrait'
      : viewportMode === 'auto'
      ? windowPortrait
      : false;

  const isCompactDevice =
    viewportMode === 'mobile' ||
    viewportMode === 'tablet' ||
    forceLandscape ||
    (viewportMode === 'auto' && windowSize.width < 1024);

  const isPortraitView = isEffectivePortrait && !forceLandscape;

  const getDeviceFrameStyle = (): CSSProperties => {
    if (viewportMode === 'auto' || viewportMode === 'desktop') {
      return { width: '100%', height: '100%' };
    }
    if (viewportMode === 'mobile') {
      return mobileOrientation === 'portrait'
        ? { width: '390px', height: '780px', maxWidth: '100%', maxHeight: '100%' }
        : { width: '844px', height: '390px', maxWidth: '100%', maxHeight: '100%' };
    }
    if (viewportMode === 'tablet') {
      return tabletOrientation === 'portrait'
        ? { width: '768px', height: '1024px', maxWidth: '100%', maxHeight: '100%' }
        : { width: '1024px', height: '720px', maxWidth: '100%', maxHeight: '100%' };
    }
    return { width: '1280px', height: '760px', maxWidth: '100%', maxHeight: '100%' };
  };

  return {
    viewportMode,
    mobileOrientation,
    tabletOrientation,
    forceLandscape,
    isCompactDevice,
    isPortraitView,
    selectViewport,
    toggleMobileOrientation,
    toggleTabletOrientation,
    activateLandscape,
    exitLandscape,
    getDeviceFrameStyle
  };
}
