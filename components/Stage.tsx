'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { NAV, PROFILE, SOCIALS } from '@/lib/content';
import { startStage } from '@/lib/stage';
import Eyes from './Eyes';

const FACES = ['', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(270deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];

function Cube({ id, labels }: { id: string; labels: string[] }) {
  return (
    <div className={`cube ${id}`} aria-hidden="true">
      {FACES.map((turn, i) => <i key={turn} style={{ transform: `${turn} translateZ(calc(var(--s) / 2))` }}>{labels[i % 3]}</i>)}
    </div>
  );
}

function Portrait({ alt }: { alt: string }) {
  return <Image src="/img/bhargow-illustration.webp" width={2200} height={1837} sizes="(max-width: 760px) 200vw, 75vw" quality={90} loading="eager" alt={alt} />;
}

export default function Stage() {
  const track = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => startStage(track.current!), []);
  const close = () => { menu.current!.open = false; };

  return (
    <div className="track" id="top" ref={track}>
      <div className="stage">
        {/* Hero: sits under the intro and is opened by it */}
        <section className="hero" aria-label="Introduction">
          <div className="sky" aria-hidden="true" />
          <div className="frame">
            <div className="statement" aria-hidden="true">
              <p className="line-a">Dream, dream, dream</p>
              <p className="line-b">Then build it</p>
            </div>
            <div className="card">
              <canvas className="contours" aria-hidden="true" />
              <div className="ghost" aria-hidden="true"><Portrait alt="" /></div>
              <div className="portrait"><Portrait alt="Illustrated portrait of Bhargow Kumar in glasses and a black polo shirt, arms crossed" /></div>
              <canvas className="trail" aria-hidden="true" />
            </div>
            <header className="bar">
              <a className="wordmark" href="#top"><span>Bhargow</span><b>Kumar</b></a>
              <span className="mono" aria-hidden="true">BK</span>
              <nav>
                <a className="btn" href="#work">Work</a>
                <details className="menu" ref={menu}>
                  <summary aria-label="Menu"><i /><i /></summary>
                  <div>
                    {NAV.map((n) => <a key={n.href} href={n.href} onClick={close}>{n.label}</a>)}
                  </div>
                </details>
              </nav>
            </header>
            <p className="role"><b>{PROFILE.title}</b>{PROFILE.tagline}</p>
            <div className="cta">
              <div className="cta-buttons">
                <a className="btn" href="#work">View my work</a>
                <a className="btn soft" href="#contact">Contact me</a>
              </div>
              <ul className="socials" aria-label="Social links">
                {SOCIALS.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noopener">{s.label}</a></li>)}
              </ul>
            </div>
          </div>
        </section>

        {/* Intro: the poster */}
        <section className="intro" aria-label="Portfolio cover">
          <Eyes />
          <div className="poster">
            <div className="row top"><span>/Innovator/</span><span className="mid">/AI, Robotics, Green tech/</span><span>/Bhargow Kumar/</span></div>
            <div className="title">
              <span className="year">/2026/</span>
              <h1 aria-label="Portfolio">
                {[...'PORTFOLIO'].map((letter, i) => (
                  <span key={i} className={i === 7 ? 'i' : undefined}>
                    {letter}
                    {i === 7 && <svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10Z" /></svg>}
                  </span>
                ))}
              </h1>
            </div>
            <div className="slot">
              <Cube id="c1" labels={['AI', 'ML', 'IoT']} />
              <Cube id="c2" labels={['BK', 'AI', 'IX']} />
              <Cube id="c3" labels={['ML', 'IoT', 'BK']} />
              <Cube id="c4" labels={['IoT', 'IX', 'AI']} />
            </div>
            <span className="welcome">/Welcome/</span>
            <div className="row bottom">
              <a href="https://github.com/bhargow-x9" target="_blank" rel="noopener">github.com/bhargow-x9</a>
              <span>Scroll to open</span>
            </div>
          </div>
          <div className="blank" />
        </section>
      </div>
    </div>
  );
}
