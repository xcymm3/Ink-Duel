import { useEffect } from 'react';
import { AppState } from 'react-native';
export function useTouchControls() { return true; }

export function useControls(mode, api) {
  useEffect(() => {
    if (mode !== 'play') return;
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') api.pause();
    });
    return () => sub.remove();
  }, [mode, api]);
}

export function touchEvents(start, end, cancel) {
  return { onTouchStart: start, onTouchEnd: end, onTouchCancel: cancel };
}
