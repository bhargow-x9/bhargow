'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { KEYBOARD } from '@/lib/content';

// WebGL and the 3D runtime load only in the browser, and only when the keyboard will be shown.
const KeyboardScene = dynamic(() => import('./keyboard/KeyboardScene'), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * The 3D keyboard on every screen with WebGL. The flat keycaps below are always in the page:
 * they are what anyone without WebGL sees, and what screen readers read.
 */
export default function SkillsKeyboard() {
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const fail = useCallback(() => { setFailed(true); setReady(false); }, []);
  const done = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!hasWebGL()) setFailed(true);
    setChecked(true);
  }, []);

  const live = checked && !failed;
  return (
    <>
      {live && <KeyboardScene onFail={fail} onReady={done} />}
      <ul className={`keys-flat${live && ready ? ' sr' : ''}`}>
        {KEYBOARD.map((k, i) => (
          <li key={k.name} data-row={Math.floor(i / 6) % 3} style={{ '--logo': `url(${k.icon})` } as CSSProperties}>
            <i aria-hidden="true" />
            <b>{k.label}</b>
            <span>{k.line}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
