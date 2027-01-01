'use client';

import Image from 'next/image';
import { useEffect, useRef, type CSSProperties } from 'react';
import { PROJECTS, type Project } from '@/lib/content';

const N = PROJECTS.length;
const pad = (n: number) => String(n).padStart(2, '0');
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function Pic({ p }: { p: Project }) {
  const { img } = p;
  const pic = (src: string, cls?: string) => (
    <Image className={cls} src={src} width={img.w} height={img.h} sizes="(max-width: 1000px) 92vw, 60vw" quality={90} alt={img.alt} />
  );
  return img.dark ? <>{pic(img.src, 'only-light')}{pic(img.dark, 'only-dark')}</> : pic(img.src);
}

/** Featured projects as a deck: each card slides over the one before it as the page scrolls. */
export default function Stack() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const cards = [...list.current!.children] as HTMLElement[];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const frame = () => {
      raf = 0;
      const h = innerHeight;
      const rects = cards.map((el) => el.getBoundingClientRect());
      cards.forEach((el, i) => {
        const r = rects[i], next = rects[i + 1];
        // a card taller than the screen sticks higher up, so its bottom can still be read
        el.style.top = `${Math.min((innerWidth < 760 ? 12 : 56) + i * 5, h - r.height - 12)}px`;
        el.style.setProperty('--in', String(still.matches ? 1 : clamp((h - r.top) / (h * 0.7))));
        el.style.setProperty('--out', String(still.matches || !next ? 0 : clamp((r.bottom - next.top) / r.height)));
      });
    };
    const ask = () => { raf ||= requestAnimationFrame(frame); };
    frame();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, []);

  // a link on a covered card can take keyboard focus: scroll that card back into view
  const reveal = (i: number) => {
    const ol = list.current!;
    const cards = [...ol.children] as HTMLElement[];
    if (!Number(cards[i].style.getPropertyValue('--out'))) return;
    const gap = parseFloat(getComputedStyle(ol).rowGap) || 0;
    const before = cards.slice(0, i).reduce((sum, el) => sum + el.offsetHeight + gap, 0);
    scrollTo({ top: ol.getBoundingClientRect().top + scrollY + before - parseFloat(cards[i].style.top), behavior: 'instant' });
  };

  return (
    <div className="stack">
      <h2>Featured projects</h2>
      <ol ref={list}>
        {PROJECTS.map((p, i) => (
          <li key={p.name} style={{ '--c': p.color } as CSSProperties} onFocus={() => reveal(i)}>
            <article>
              <div className="sc-pic"><Pic p={p} /></div>
              <div className="sc-info">
                <p className="count"><i />{pad(i + 1)} / {pad(N)}{p.year ? ` · ${p.year}` : ''}</p>
                <h3>{p.name}</h3>
                <p className="line">{p.line}</p>
                <p>{p.summary}</p>
                {p.facts && (
                  <dl className="nums">{p.facts.map(([n, d]) => <div key={d}><dt>{n}</dt><dd>{d}</dd></div>)}</dl>
                )}
                <dl className="rows">
                  <div><dt>Built with</dt><dd>{p.tech.join(' · ')}</dd></div>
                  {p.note && <div><dt>Note</dt><dd>{p.note}</dd></div>}
                </dl>
                {(p.live || p.code) && (
                  <div className="sc-foot">
                    <a className="btn" href={p.live?.href ?? p.code} target="_blank" rel="noopener">{p.live?.label ?? 'Source code'} ↗</a>
                    {p.live && p.code && <a className="src" href={p.code} target="_blank" rel="noopener">Source code</a>}
                  </div>
                )}
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
