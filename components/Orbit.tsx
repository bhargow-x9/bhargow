'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { PROJECTS, type Project } from '@/lib/content';

const N = PROJECTS.length;
const pad = (n: number) => String(n).padStart(2, '0');
const FRONT = (215 * Math.PI) / 180; // where the nearest card sits: upper left of the light
const TILT = (58 * Math.PI) / 180; // how far the ring leans toward the viewer

function Pic({ p, sizes }: { p: Project; sizes: string }) {
  const { img } = p;
  const pic = (src: string, cls?: string) => (
    <Image className={cls} src={src} width={img.w} height={img.h} sizes={sizes} quality={90} alt={img.alt} />
  );
  return img.dark ? <>{pic(img.src, 'only-light')}{pic(img.dark, 'only-dark')}</> : pic(img.src);
}

export default function Orbit() {
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const panelPic = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const from = useRef<DOMRect | null>(null);
  const openAt = useRef(0);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [live, setLive] = useState(false);

  // where the page must be scrolled for card i to sit at the front
  const scrollFor = (i: number) => {
    const t = track.current!;
    const top = t.getBoundingClientRect().top + scrollY;
    return top + (i / (N - 1)) * (t.offsetHeight - innerHeight);
  };

  useEffect(() => {
    const t = track.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setLive(true);
    let offset = 0, shown = -1, raf = 0;

    const frame = () => {
      const r = t.getBoundingClientRect();
      const span = Math.max(1, t.offsetHeight - innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      const target = p * (N - 1);
      offset = still ? target : offset + (target - offset) * 0.09;

      const w = innerWidth, h = innerHeight, phone = w < 760;
      const R = phone ? w * 0.4 : Math.min(w * 0.3, h * 0.42);
      const base = phone ? w * 0.38 : Math.min(w * 0.2, 340);
      const P = phone ? 520 : 760;
      const cx = w * (phone ? 0.5 : 0.53), cy = h * (phone ? 0.4 : 0.47);
      const squash = phone ? 1.45 : 0.86; // a tall ring on a tall screen
      const ux = Math.cos(FRONT), uy = Math.sin(FRONT);

      cards.current.forEach((el, i) => {
        if (!el) return;
        const th = (i - offset) * ((2 * Math.PI) / N) + FRONT;
        const x = R * Math.cos(th), y = R * Math.sin(th) * squash;
        const a = x * ux + y * uy; // distance along the lean
        const z = a * Math.sin(TILT);
        const s = P / (P - z);
        const sx = (x - ux * a * (1 - Math.cos(TILT))) * s;
        const sy = (y - uy * a * (1 - Math.cos(TILT))) * s;
        const near = Math.min(1, Math.max(0, (a / R + 1) / 2)); // 0 at the back, 1 at the front
        el.style.width = `${base}px`;
        el.style.transform =
          `translate3d(${cx + sx}px, ${cy + sy}px, 0) translate(-50%, -50%) scale(${s}) ` +
          `perspective(900px) rotateY(${(-x / R) * 22}deg) rotateX(${(y / R) * 10}deg) rotateZ(${(x / R) * -6}deg)`;
        el.style.zIndex = String(Math.round(near * 100));
        el.style.setProperty('--near', (near ** 1.4).toFixed(3));
      });

      const now = Math.round(offset) % N;
      if (now !== shown) { shown = now; setActive(now); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // open: fly the picture from the card into the panel, then close if the visitor scrolls away
  useLayoutEffect(() => {
    if (open === null) return;
    closeBtn.current?.focus({ preventScroll: true });
    const to = panelPic.current?.getBoundingClientRect();
    if (from.current && to && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const f = from.current;
      panelPic.current!.animate([
        { transform: `translate(${f.left - to.left}px, ${f.top - to.top}px) scale(${f.width / to.width}, ${f.height / to.height})`, transformOrigin: '0 0' },
        { transform: 'none', transformOrigin: '0 0' },
      ], { duration: 700, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    }
    from.current = null;
    const onScroll = () => { if (Math.abs(scrollY - openAt.current) > 120) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('keydown', onKey);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('keydown', onKey); };
  }, [open]);

  const show = (i: number) => {
    const el = cards.current[i];
    from.current = el?.querySelector('.oc-pic')?.getBoundingClientRect() ?? null;
    const y = scrollFor(i);
    scrollTo({ top: y, behavior: 'instant' });
    openAt.current = y;
    setOpen(i);
  };
  const close = () => {
    const i = open;
    setOpen(null);
    if (i !== null) cards.current[i]?.focus({ preventScroll: true });
  };

  const p = PROJECTS[active];
  const c = open === null ? null : PROJECTS[open];
  const link = (q: Project) => q.live ?? (q.code ? { label: 'Source code', href: q.code } : null);
  const tick = Math.round((active / Math.max(1, N - 1)) * (N * 4 - 1));

  return (
    <div ref={track} className={`orbit${live ? ' live' : ''}${c ? ' opened' : ''}`} style={{ '--n': N } as CSSProperties}>
      <div className="orbit-stage">
        <h2>Featured projects</h2>
        <div className="glow" aria-hidden="true" />

        <ul className="ring">
          {PROJECTS.map((q, i) => (
            <li key={q.name}>
              <button
                ref={(el) => { cards.current[i] = el; }}
                className="oc"
                style={{ '--c': q.color } as CSSProperties}
                onClick={() => show(i)}
                onFocus={() => { if (live && open === null) scrollTo({ top: scrollFor(i), behavior: 'instant' }); }}
                aria-label={`${q.name}: ${q.line}. Open the case`}
              >
                <span className="oc-pic"><Pic p={q} sizes="(max-width: 760px) 70vw, 40vw" /></span>
                <span className="chip" aria-hidden="true">{q.name}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="now" aria-hidden={c ? true : undefined}>
          <p className="count">{pad(active + 1)} / {pad(N)}</p>
          <p className="title" key={p.name} style={{ '--c': p.color } as CSSProperties}><i />{p.name}</p>
          <p className="meta">{[p.line, ...p.tech.slice(0, 3), p.year].filter(Boolean).join(' · ')}</p>
          <p className="hint">Scroll to spin · click a card to open it</p>
        </div>

        <div className="ticks" aria-hidden="true" style={{ '--c': p.color } as CSSProperties}>
          {Array.from({ length: N * 4 }, (_, k) => <i key={k} className={k === tick ? 'on' : undefined} />)}
        </div>

        {c && open !== null && (
          <div className="case" role="dialog" aria-label={`${c.name} case`} style={{ '--c': c.color } as CSSProperties}>
            <div className="case-pic" ref={panelPic}>
              <Pic p={c} sizes="(max-width: 760px) 92vw, 58vw" />
              <span className="chip">{c.name}</span>
            </div>
            <div className="case-info">
              <p className="count"><i />Case {pad(open + 1)} / {pad(N)} {c.year ? ` · ${c.year}` : ''}</p>
              <h3>{c.name}</h3>
              <p className="line">{c.line}</p>
              <p>{c.summary}</p>
              {c.facts && (
                <dl className="nums">{c.facts.map(([n, d]) => <div key={d}><dt>{n}</dt><dd>{d}</dd></div>)}</dl>
              )}
              <dl className="rows">
                <div><dt>Built with</dt><dd>{c.tech.join(' · ')}</dd></div>
                {c.note && <div><dt>Note</dt><dd>{c.note}</dd></div>}
              </dl>
              <div className="case-foot">
                {link(c) && <a className="btn" href={link(c)!.href} target="_blank" rel="noopener">{link(c)!.label} ↗</a>}
                {c.live && c.code && <a className="src" href={c.code} target="_blank" rel="noopener">Source code</a>}
                <span className="arrows">
                  <button onClick={() => show((open + N - 1) % N)} aria-label="Previous project">←</button>
                  <button onClick={() => show((open + 1) % N)} aria-label="Next project">→</button>
                </span>
              </div>
            </div>
            <button ref={closeBtn} className="case-x" onClick={close} aria-label="Close the case">×</button>
          </div>
        )}
      </div>
    </div>
  );
}
