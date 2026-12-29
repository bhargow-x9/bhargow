'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import JourneyContent from '@/components/Journey';
import { SERVICES, type Milestone, type SmallProject } from '@/lib/content';
import type { Road } from './road/scene';

// Simple line icons, one per service in SERVICES order.
const ICONS: ReactNode[] = [
  <><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" /></>,
  <><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 8V4M9 16h6M2 13v3M22 13v3M9 12h.01M15 12h.01" /></>,
  <><path d="M12 21V11M12 13c0-5-4-7-8-7 0 5 3 7 8 7M12 11c0-5 4-7 8-7 0 5-3 7-8 7M7 21h10" /></>,
  <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" /></>,
  <><path d="M4 20l4-1 11-11-3-3L5 16zM14 7l3 3M4 4h6M4 4v6" /></>,
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const SERVICES_VH = 340; // the services part of the drive, in screen heights of track
const roadVh = (n: number) => n * 62 + 200; // the journey part
const UNLOAD_VH = 300; // the truck stops, the container flies up and opens, the small projects come out

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * "Ship it", then the road. One pinned drive: a container (the client's project) is lowered onto the truck,
 * the truck drives past the services, then the camera rises and the same truck turns onto the journey road.
 * Without WebGL or with reduced motion the journey is a plain list after the services.
 */
/** The small projects that come out of the container at the end of the drive. */
function SmallContent({ items }: { items: SmallProject[] }) {
  return (
    <>
      <div className="mr-head"><h2><span>More places</span> to look.</h2></div>
      <ul className="mr-list">
        {items.map((m) => (
          <li key={m.name}><a href={m.href} target="_blank" rel="noopener"><b>{m.name}</b><span>{m.line}</span><i aria-hidden="true">↗</i></a></li>
        ))}
      </ul>
    </>
  );
}

export default function Services({ journey, small }: { journey: Milestone[]; small: SmallProject[] }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const crate = useRef<HTMLDivElement>(null);
  const cable = useRef<HTMLSpanElement>(null);
  const belt = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const road = useRef<HTMLElement>(null);
  const speed = useRef<HTMLElement>(null);
  const truck = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const scene = useRef<Road | null>(null);
  const ready = useRef(false);
  const [live, setLive] = useState(false);
  const [roadOn, setRoadOn] = useState(false);
  const roadRef = useRef(false);

  useEffect(() => {
    const ok = !matchMedia('(prefers-reduced-motion: reduce)').matches && hasWebGL();
    roadRef.current = ok;
    setRoadOn(ok);
  }, []);

  // the 3D road loads once the drive is near the screen
  useEffect(() => {
    if (!roadOn) return;
    let cancelled = false;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      import('./road/scene')
        .then(({ startJourney }) => {
          if (cancelled) return;
          const road = startJourney(stage.current!, journey.map((m) => m.mark));
          scene.current = road;
          road.canvas.style.opacity = '0';
          // the 3D truck takes over from the photo truck once the model has loaded
          road.ready.then(() => { if (scene.current === road) { ready.current = true; road.canvas.style.opacity = '1'; } })
            .catch((err) => console.warn('Truck model unavailable', err));
        })
        .catch((err) => { console.warn('Journey road unavailable', err); roadRef.current = false; setRoadOn(false); });
    }, { rootMargin: '100% 0px' });
    near.observe(track.current!);
    return () => { cancelled = true; near.disconnect(); scene.current?.dispose(); scene.current = null; ready.current = false; };
  }, [roadOn, journey]);

  useEffect(() => {
    const t = track.current!;
    const st = stage.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rims = t.querySelectorAll<HTMLElement>('.tyre');
    const reveals = t.querySelectorAll<HTMLElement>('.svc-intro, .svc-belt li, .svc-end');
    setLive(true);
    let raf = 0, last = scrollY, kmh = 0, shown = -1, hover = 0, hovering = false, anchorAt = -1;
    const load = crate.current!;
    const enter = () => { hovering = true; }, leave = () => { hovering = false; };
    load.addEventListener('pointerenter', enter);
    load.addEventListener('pointerleave', leave);

    const frame = (now: number) => {
      const vh = innerHeight;
      const span = Math.max(1, t.offsetHeight - vh);
      const P = clamp(-t.getBoundingClientRect().top / span);
      // the services part is the first stretch of the track; the rest is the journey road
      const a = roadRef.current ? Math.min(1, ((SERVICES_VH - 100) / 100) * vh / span) : 1;
      const b = roadRef.current ? Math.min(1, a + (roadVh(journey.length) / 100) * vh / span) : 1;
      const p = clamp(P / a);
      const pj = a < 1 ? clamp((P - a) / (b - a)) : 0;
      const u = b < 1 ? clamp((P - b) / (1 - b)) : 0;
      const at = Math.round(a * span);
      if (anchor.current && at !== anchorAt) { anchorAt = at; anchor.current.style.top = `${at}px`; }

      // 0–12%: the container comes down on a cable; 13–19%: the cable goes back up
      const drop = ease(clamp(p / 0.12));
      // while it hangs it swings from the hook like a pendulum; hovering it swings it harder; it lands straight
      hover += ((hovering && drop < 1 ? 1 : 0) - hover) * 0.05;
      const hang = still ? 0 : (1 - drop) ** 0.6;
      const swing = hang * (Math.sin(now / 820) * (1.4 + hover * 3.2) + Math.sin(now / 310) * hover * 0.8);
      const sway = hang * Math.sin(now / 1100 + 1) * 4;
      const dropPx = (1 - drop) * -vh * 0.8;
      load.style.transform = `translate(${sway}px, ${dropPx}px) rotate(${swing}deg)`;
      load.style.cursor = drop < 1 ? 'grab' : '';
      const liftPx = -ease(clamp((p - 0.13) / 0.06)) * vh * 1.2;
      if (cable.current) cable.current.style.transform = `translateY(${liftPx}px)`;

      // the drive starts once the container is down (12%) and keeps rolling into the journey
      const LANDED = 0.12;
      const drive = clamp((p - LANDED) / (1 - LANDED));
      const dist = (Math.max(0, P / a - LANDED) / (1 - LANDED)) * 5300;
      const tyre = Math.max(1, (truck.current?.clientWidth ?? 600) * 0.033); // tyre radius: 3.3% of the rig
      const turn = `rotate(${(dist / tyre) * (180 / Math.PI)}deg)`;
      rims.forEach((w) => { w.style.transform = turn; });
      if (road.current) road.current.style.backgroundPositionX = `${-dist}px`;
      if (title.current) title.current.style.transform = `translateX(${-drive * Math.max(0, title.current.scrollWidth - innerWidth * 0.5)}px)`;
      if (belt.current) {
        const run = Math.max(0, belt.current.scrollWidth - belt.current.parentElement!.clientWidth);
        belt.current.style.transform = `translateX(${-ease(clamp((p - 0.14) / 0.82)) * run}px)`;
      }

      // text fades up as it rolls onto the screen, and none of it shows before the container is down
      const gate = clamp((p - 0.1) / 0.08);
      reveals.forEach((el) => {
        const enterAt = still ? 1 : clamp((innerWidth * 0.98 - el.getBoundingClientRect().left) / (innerWidth * 0.4));
        el.style.setProperty('--r', (Math.min(enterAt, gate)).toFixed(3));
      });

      // speed read-out follows how fast the visitor scrolls, settling back to zero
      const v = Math.abs(scrollY - last); last = scrollY;
      kmh += ((p > LANDED && P < 1 ? Math.min(140, v * 1.4) : 0) - kmh) * (still ? 1 : 0.08);
      const k = Math.round(kmh);
      if (k !== shown && speed.current) { shown = k; speed.current.textContent = String(k); }
      const bob = still || kmh < 1 ? 0 : Math.sin(now / 90) * Math.min(1.5, kmh / 40);
      if (truck.current) truck.current.style.transform = `translateY(${bob}px)`;

      // the 3D truck (once loaded) is the truck: it fills the services truck box, then drives on into the journey
      const sc = scene.current, on = ready.current && Boolean(sc);
      if (truck.current) truck.current.style.opacity = on ? '0' : '1';
      if (a < 1) {
        // the handoff: the services floor and text leave as the camera rises
        const away = smooth(0.004, 0.07, pj);
        if (floor.current) { floor.current.style.opacity = String(1 - away); floor.current.style.transform = `translateY(${away * 40}%)`; }
        if (title.current) title.current.style.opacity = String(1 - away);
      }
      if (sc && on) {
        const box = t.getBoundingClientRect();
        if (box.top < vh && box.bottom > 0) {
          const r = truck.current!.getBoundingClientRect(), s = st.getBoundingClientRect();
          sc.update(pj, { cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 - bob, w: r.width },
            { drop: dropPx, sway, swing, lift: liftPx, roll: dist, bob }, u);
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); load.removeEventListener('pointerenter', enter); load.removeEventListener('pointerleave', leave); };
  }, []);

  const tyre = (cls: string) => <img className={`tyre ${cls}`} src="/services/tyre.webp" alt="" />;
  const height: CSSProperties | undefined = roadOn ? { height: `${SERVICES_VH + roadVh(journey.length) + UNLOAD_VH}vh` } : undefined;

  return (
    <>
      <div ref={track} className={`svc${live ? ' live' : ''}`} style={height}>
        {roadOn && <span id="journey" className="svc-anchor" ref={anchor} aria-hidden="true" />}
        <div className="svc-stage" ref={stage}>
          <p className="svc-speed" aria-hidden="true"><b ref={speed}>0</b> km/h</p>
          <h2 className="svc-title" ref={title}>What I explore</h2>

          {/* the rig, laid out in container-width units (cqw); the photos are cut-outs of the supplied images */}
          <div className="svc-truck" ref={truck} aria-hidden="true">
            <div className="load" ref={crate}>
              <span className="crane" ref={cable}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path d="M50 0L.6 100M50 0l-36 100M50 0l36 100M50 0l49.4 100" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="hb"><img src="/services/hook-block.webp" alt="" /></span>
              </span>
              <img className="box" src="/services/container-40.webp" alt="" />
              <span className="label"><b>NEXT IDEA</b><small>BUILT BY BHARGOW KUMAR</small></span>
            </div>
            <i className="chassis" />
            {tyre('t1')}{tyre('t2')}{tyre('t3')}
            <img className="cab" src="/services/truck.webp" alt="" />
            {tyre('r-back')}{tyre('r-front')}
          </div>

          <div className="svc-floor" ref={floor}>
            <i className="svc-road" ref={road} aria-hidden="true" />
            <div className="svc-belt" ref={belt}>
              <div className="svc-intro">
                <p className="svc-big">Curiosity first.<span>Then innovation.</span></p>
                <p>Passionate about AI, robotics and solving real-world problems through technology and creativity.</p>
              </div>
              <ul>
                {SERVICES.map((s, i) => (
                  <li key={s.name}>
                    <svg viewBox="0 0 24 24" className="svc-icon" aria-hidden="true">{ICONS[i % ICONS.length]}</svg>
                    <h3>{s.name}</h3>
                    <p>{s.detail}</p>
                  </li>
                ))}
              </ul>
              <div className="svc-end"><a className="btn" href="#contact">Collaborate with me</a></div>
            </div>
          </div>

          {roadOn && <JourneyContent items={journey} />}
          {roadOn && <SmallContent items={small} />}
        </div>
      </div>

      {!roadOn && (
        <div className="jr" id="journey">
          <div className="jr-stage"><JourneyContent items={journey} /></div>
        </div>
      )}
      {!roadOn && (
        <section className="more" id="more">
          <h2>More places to look</h2>
          <ul>{small.map((m) => <li key={m.name}><a href={m.href} target="_blank" rel="noopener"><b>{m.name}</b><span>{m.line}</span></a></li>)}</ul>
        </section>
      )}
    </>
  );
}
