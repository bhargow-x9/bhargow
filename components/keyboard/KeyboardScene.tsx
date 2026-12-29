'use client';

// Adapted from Naresh Khatri's 3d-portfolio (MIT): https://github.com/Naresh-Khatri/3d-portfolio
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChibiScene, type ChibiSceneApi, type RuntimeEvent, type ScenePointerEvent } from '@chibi3d/runtime';
import { KEYBOARD, type KeySkill } from '@/lib/content';
import { PALETTE, createKeyboardScene, resolveKeyboardAsset, themePaint, type KeyboardKey, type Theme } from './scene';
import { createKeyInput, isTypingTarget } from './input';
import { keySound, unlockKeySound } from './sound';

const Canvas = memo(ChibiScene);
const FILL = { width: '100%', height: '100%' };
const currentTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export default function KeyboardScene({ onFail, onReady }: { onFail: () => void; onReady: () => void }) {
  const api = useRef<ChibiSceneApi>(null);
  const box = useRef<HTMLDivElement>(null);
  const onScreen = useRef(false);
  const held = useRef<KeyboardKey[]>([]);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<KeySkill | null>(null);
  const theme = useRef<Theme>(currentTheme());
  const touch = useMemo(() => matchMedia('(hover: none)').matches, []); // phones and tablets: no hover, no keyboard
  const scene = useMemo(() => createKeyboardScene(KEYBOARD, theme.current), []);
  const input = useMemo(() => createKeyInput(scene.keys, scene.columns), [scene]);

  // press: sink the key and light it in its own colour; the last key still held is the one described
  useEffect(() => input.subscribe((key, pressed) => {
    api.current?.transitionNodeTo(key.nodeId, pressed ? key.pressedStateId : 'base', { duration: 0.1, ease: 'easeInOut' });
    api.current?.setMaterial(key.materialId, { emissive: PALETTE[theme.current].glow, emissiveIntensity: pressed ? 0.55 : 0 });
    held.current = held.current.filter((k) => k !== key);
    if (pressed) held.current.push(key);
    // on touch screens there is no hover, so the last key tapped stays described after the finger lifts
    setShown((cur) => held.current.at(-1)?.skill ?? (touch ? cur : null));
    keySound(pressed);
  }), [input, touch]);

  const onPointerEvent = useCallback((e: ScenePointerEvent) => {
    const pointer = `pointer:${e.pointerId}`;
    if (e.type === 'hoverEnter' && e.pointerType === 'mouse') input.press('hover', e.nodeId);
    else if (e.type === 'hoverExit') input.release('hover', e.nodeId);
    else if (e.type === 'pointerDown') input.press(pointer, e.nodeId);
    else if (e.type === 'pointerUp' || e.type === 'pointerCancel') input.release(pointer);
  }, [input]);
  const onError = useCallback((error: Error) => { console.warn('Keyboard scene unavailable', error); onFail(); }, [onFail]);
  const onEvent = useCallback((e: RuntimeEvent) => { if (e.type === 'contextLost') onError(new Error('WebGL context lost')); }, [onError]);
  const onLoad = useCallback(() => { setReady(true); onReady(); }, [onReady]);

  // follow the site's theme toggle
  useEffect(() => {
    if (!ready) return;
    const paint = () => {
      theme.current = currentTheme();
      for (const [id, patch] of themePaint(scene, theme.current)) api.current?.setMaterial(id, patch);
    };
    paint();
    const watch = new MutationObserver(paint);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, [ready, scene]);

  // typing on a real keyboard presses the matching key, but only while the keyboard is on screen
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting; if (!e.isIntersecting) input.releaseAll(); });
    seen.observe(box.current!);
    const unlock = () => unlockKeySound();
    addEventListener('pointerdown', unlock);
    const down = (e: KeyboardEvent) => {
      unlockKeySound();
      if (!onScreen.current || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      const key = input.shortcuts.get(e.code);
      if (key) input.press(`key:${e.code}`, key.nodeId);
    };
    const up = (e: KeyboardEvent) => input.release(`key:${e.code}`);
    const release = () => input.releaseAll();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', release);
    return () => {
      seen.disconnect();
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', release);
      release();
    };
  }, [input]);

  return (
    <div className={`kb${ready ? ' ready' : ''}`} ref={box}>
      <Canvas
        document={scene.document}
        resolveAsset={resolveKeyboardAsset}
        api={api}
        style={FILL}
        dpr={[1, 2]}
        transparent
        orthographic
        lazy
        pointerTargets={scene.pointerTargets}
        onPointerEvent={onPointerEvent}
        onLoad={onLoad}
        onError={onError}
        onEvent={onEvent}
      />
      <div className="kb-caption" aria-hidden="true">
        <p className="kb-name" key={shown?.name ?? 'none'}>{shown?.label ?? 'Press a key'}</p>
        <p>{shown?.line ?? (touch ? 'Tap a key to see where it fits.' : 'Hover or click a key, or type A to H or Z to N.')}</p>
      </div>
    </div>
  );
}
