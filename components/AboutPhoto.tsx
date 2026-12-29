'use client';

import Image from 'next/image';
import { useRef } from 'react';

// The illustration by default; the real photo shows through a soft circle that follows the pointer.
export default function AboutPhoto() {
  const box = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, raf: 0 });

  const tick = () => {
    const s = at.current, el = box.current!;
    const k = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.18;
    s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.r += (s.tr - s.r) * k;
    el.style.setProperty('--x', `${s.x}px`);
    el.style.setProperty('--y', `${s.y}px`);
    el.style.setProperty('--r', `${s.r}px`);
    s.raf = s.tr === 0 && s.r < 0.5 ? 0 : requestAnimationFrame(tick);
  };
  const move = (e: React.PointerEvent, on = true) => {
    const r = box.current!.getBoundingClientRect(), s = at.current;
    s.tx = e.clientX - r.left; s.ty = e.clientY - r.top;
    if (on && s.tr === 0) { s.x = s.tx; s.y = s.ty; }
    s.tr = on ? r.width * 0.42 : 0;
    if (!s.raf) s.raf = requestAnimationFrame(tick);
  };

  const pic = (src: string, alt: string) => (
    <Image src={src} width={2200} height={1837} sizes="(max-width: 760px) 70vw, 30vw" quality={90} alt={alt} />
  );
  return (
    <div className="about-photo" ref={box} onPointerMove={(e) => move(e)} onPointerDown={(e) => move(e)} onPointerLeave={(e) => move(e, false)}>
      {pic('/img/bhargow-illustration.webp', 'An illustrated portrait of Bhargow Kumar in a black polo shirt')}
      <div className="real" aria-hidden="true">{pic('/img/bhargow-real.webp', '')}</div>
    </div>
  );
}
