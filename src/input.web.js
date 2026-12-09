import { useEffect, useState } from 'react';

export function useTouchControls() {
  const [show, setShow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(any-pointer: coarse)').matches);
  useEffect(() => {
    const query = window.matchMedia('(any-pointer: coarse)');
    const change = () => setShow(query.matches);
    change();
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return show;
}

export function useControls(mode, api) {
  useEffect(() => {
    if (mode !== 'play') return;
    const surface = document.getElementById('duel-field');
    if (!surface) return;
    const keys = new Set();
    let mouseHeld = false;
    function key(e, down) {
      if (down && (e.ctrlKey || e.metaKey || e.altKey)) return;
      if (!['KeyA','KeyD','KeyS','KeyJ','KeyK','Escape'].includes(e.code)) return;
      if (!down && !keys.has(e.code)) return;
      e.preventDefault();
      if (down && e.repeat) return;
      if (down) keys.add(e.code);
      else keys.delete(e.code);
      if (e.code === 'KeyA' || e.code === 'KeyD') api.move(Number(keys.has('KeyD')) - Number(keys.has('KeyA')));
      if (e.code === 'KeyJ') down ? api.press() : api.release();
      if (e.code === 'KeyS') api.crouch(down);
      if (e.code === 'KeyK' && down) api.parry();
      if (e.code === 'Escape' && down) api.pause();
    }
    const keyDown = e => key(e,true);
    const keyUp = e => key(e,false);
    function down(e) {
      if (e.button === 0) { mouseHeld = true; api.press(); }
      if (e.button === 2) api.parry();
      e.preventDefault();
    }
    function up(e) {
      if (e.button === 0 && mouseHeld) { mouseHeld = false; api.release(); }
    }
    const menu = e => e.preventDefault();
    const visibility = () => { if (document.hidden) api.pause(); };
    surface.addEventListener('mousedown', down);
    surface.addEventListener('contextmenu', menu);
    window.addEventListener('mouseup', up);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', api.pause);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      surface.removeEventListener('mousedown', down);
      surface.removeEventListener('contextmenu', menu);
      window.removeEventListener('mouseup', up);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', api.pause);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [mode,api]);
}

export function touchEvents(start, end, cancel) {
  return {
    onPointerDown(e) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      start();
    },
    onPointerUp: end, onPointerCancel: cancel,
    style: { touchAction: 'none', userSelect: 'none' },
  };
}
