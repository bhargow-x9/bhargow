import { ART, EYE_SCALE, PILL, TARGET as T, eyeShape, type Side } from './eyes';

// How far the camera flies: until the pupil fills the screen, whatever the art's scale.
const ZOOM = 99 / (ART.k * EYE_SCALE);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

/** One wobbly closed loop: the contour shape on the card and in the trail. */
function loop(cx: number, cy: number, r: number, a: number, b: number, sx = 1.3) {
  const p = new Path2D();
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const k = r * (1 + 0.2 * Math.sin(2 * t + a) + 0.13 * Math.sin(3 * t + b));
    p.lineTo(cx + Math.cos(t) * k * sx, cy + Math.sin(t) * k);
  }
  p.closePath();
  return p;
}

// The face is slightly right of centre in the cutout, so the portrait hangs from it.
const FACE = 0.527;

/** Runs the pinned scroll sequence. Works on the DOM directly: it changes every frame, React does not need to. */
export function startStage(track: HTMLElement) {
  const $ = <E extends Element = HTMLElement>(s: string) => track.querySelector<E>(s)!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = new AbortController();
  const signal = off.signal;

  const stage = $('.stage'), intro = $('.intro'), hero = $('.hero'), poster = $('.poster'), slot = $('.slot'), blank = $('.blank');
  const card = $('.card'), portrait = $('.portrait'), ghost = $('.ghost'), bar = $('.bar'), lineA = $('.line-a'), lineB = $('.line-b');
  const fading = [$('.cta'), $('.role'), $('.mono')];
  const eyes = $<SVGSVGElement>('.eyes'), art = eyes.querySelector<SVGElement>('[data-art]')!;
  const contours = $<HTMLCanvasElement>('.contours'), trailCanvas = $<HTMLCanvasElement>('.trail');
  const lids = (['L', 'R'] as Side[]).map((side) => {
    const g = eyes.querySelector(`[data-side="${side}"]`)!;
    const q = (n: string) => g.querySelector(`[data-${n}]`)!;
    return { side, eye: q('eye'), lash: q('lash'), shade: q('shade'), lower: q('lower'), crease: q('crease'), lid: q('lid'), patch: q('patch'), iris: q('iris'), star: q('star') };
  });

  /* ---------- layout ---------- */
  let W = 0, H = 0, topo = '';
  let cam = { s: 1, fx: 0, fy: 0 };
  let box = { w: 0, h: 0, dpr: 1, pw: 0, ph: 0, px: 0, py: 0 };
  // What the cursor uncovers: contour print with the real photo on top.
  const reveal = document.createElement('canvas');
  const photo = new Image();
  photo.onload = () => paintReveal();
  photo.src = '/img/bhargow-real.webp';

  function paintReveal() {
    const css = getComputedStyle(root), c1 = css.getPropertyValue('--blob1'), c2 = css.getPropertyValue('--blob2');
    topo = css.getPropertyValue('--topo');
    const g = reveal.getContext('2d')!;
    g.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
    g.fillStyle = c1; g.fillRect(0, 0, box.w, box.h);
    const step = box.h * 0.085;
    for (const [x, y] of [[.12, .3], [.88, .7], [.3, .95], [.75, .15], [.5, .5]])
      for (let r = box.h * 0.5, i = 0; r > step; r -= step, i++) {
        g.fillStyle = i % 2 ? c1 : c2;
        g.fill(loop(x * box.w, y * box.h, r, x * 9 + r / 200, y * 7));
      }
    if (photo.complete && photo.naturalWidth) {
      g.imageSmoothingQuality = 'high';
      g.drawImage(photo, box.px, box.py, box.pw, box.ph);
    }
  }
  function layout() {
    W = innerWidth; H = stage.clientHeight;
    // Offsets, not getBoundingClientRect: the poster may be mid-zoom.
    const s = slot.offsetHeight / PILL.h, pw = slot.offsetWidth / s, px = 400 - pw / 2;
    cam = { s, fx: slot.offsetLeft + (T[0] - px) * s, fy: slot.offsetTop + (T[1] - PILL.y) * s };
    eyes.querySelectorAll('[data-pill]').forEach((r) => { r.setAttribute('x', `${px}`); r.setAttribute('width', `${pw}`); });

    const dpr = Math.min(devicePixelRatio || 1, 2), w = card.clientWidth, h = card.clientHeight;
    const iw = portrait.offsetWidth, ih = portrait.offsetHeight;
    box = { w, h, dpr, pw: iw, ph: ih, px: w / 2 - iw * FACE, py: h - ih };
    for (const c of [contours, trailCanvas, reveal]) { c.width = w * dpr; c.height = h * dpr; }
    paintReveal();
  }

  /* ---------- pointer trail ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, last: -1e9 };
  let trail: { x: number; y: number; t: number }[] = [];
  function push(x: number, y: number, now: number) {
    const p = trail[trail.length - 1];
    const n = p ? Math.min(40, Math.ceil(Math.hypot(x - p.x, y - p.y) / 9)) : 1;
    for (let i = 1; i <= n; i++) trail.push({ x: p ? lerp(p.x, x, i / n) : x, y: p ? lerp(p.y, y, i / n) : y, t: now });
  }
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.last = performance.now();
    if (prog < 2.6 || prog > 4.4) return;
    const r = card.getBoundingClientRect();
    push(e.clientX - r.left, e.clientY - r.top, mouse.last);
  }, { passive: true, signal });

  function drawTrail(now: number) {
    // Nobody touching it (or a phone): sweep the face so the real photo is still found.
    if (!reduced && now - mouse.last > 2500) {
      const t = now / 1000;
      push(box.w / 2 + Math.sin(t * 1.3) * box.ph * 0.3, box.py + box.ph * (0.32 + 0.24 * Math.sin(t * 2.1)), now);
    }
    const LIFE = 1100, R = Math.min(box.w, box.h) * 0.17;
    trail = trail.filter((p) => now - p.t < LIFE);
    const blob = new Path2D();
    for (const p of trail) {
      const r = R * Math.sqrt(clamp(1 - (now - p.t) / LIFE)) * (0.82 + 0.18 * Math.sin(p.x / 47 + now / 400) + 0.12 * Math.sin(p.y / 31));
      blob.moveTo(p.x + r, p.y); blob.arc(p.x, p.y, r, 0, 7);
    }
    const g = trailCanvas.getContext('2d')!;
    g.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, box.w, box.h);
    if (!trail.length) return;
    g.fill(blob);
    g.globalCompositeOperation = 'source-in';
    g.drawImage(reveal, 0, 0, box.w, box.h);
  }
  function drawContours(now: number) {
    const g = contours.getContext('2d')!, t = now / 5000;
    g.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
    g.clearRect(0, 0, box.w, box.h);
    g.strokeStyle = topo; g.lineWidth = 1.4;
    for (const [x, y, s] of [[.1, .25, 1], [.92, .6, 1.2], [.7, .02, .8], [.2, 1, .9]])
      for (let i = 1; i < 5; i++) g.stroke(loop(x * box.w, y * box.h, i * box.h * 0.12 * s, x * 9 + t + i * .25, y * 7 - t * .7));
  }

  /* ---------- eyes ---------- */
  const blink = (now: number) => { const t = now % 4300; return t < 200 ? Math.abs(t / 100 - 1) : 1; };
  function look(open: number, widen: number, steady: number) {
    const dx = clamp((mouse.x - cam.fx) / W * 2, -1, 1), dy = clamp((mouse.y - cam.fy) / H * 2, -1, 1);
    for (const l of lids) {
      const w = l.side === 'R' ? widen : 0, s = eyeShape(l.side, open + w);
      for (const n of ['eye', 'lash', 'shade', 'lower', 'crease', 'lid'] as const) l[n].setAttribute('d', s[n]);
      const wide = `${clamp(w * 4)}`;
      l.patch.setAttribute('opacity', wide); l.crease.setAttribute('opacity', wide);
      l.iris.setAttribute('transform', `translate(${dx * 13 * (1 - steady)} ${dy * 5 * (1 - steady)})`);
    }
  }

  /* ---------- frame ---------- */
  // Scroll is measured in screens: 0-2 zoom, 2-2.1 blank, 2.1-2.9 open, 2.9-3.8 play,
  // 3.8-5.1 shrink, 5.1-6 narrow so the statement can be read.
  let prog = 0, first = true, raf = 0;
  function render(now: number) {
    raf = requestAnimationFrame(render);
    if (scrollY > track.offsetHeight + H && !first) return;
    const raw = clamp(scrollY / (track.offsetHeight - H)) * 6;
    const target = reduced ? (raw < 2 ? 0 : raw < 4 ? 3.2 : 5.2) : raw;
    prog = first || reduced || Math.abs(target - prog) < 0.0005 ? target : prog + (target - prog) * 0.14;
    first = false;

    const inIntro = prog < 3;
    intro.style.visibility = inIntro ? '' : 'hidden';
    poster.inert = prog > 0.7;
    hero.inert = prog < 2.6;

    if (inIntro) {
      const k = span(prog, 0, 2), z = Math.exp(Math.pow(k, 1.2) * Math.log(ZOOM)), c = ease(clamp(k * 1.9));
      const fx = lerp(cam.fx, W / 2, c), fy = lerp(cam.fy, H / 2, c), q = cam.s * z;
      eyes.setAttribute('viewBox', `${T[0] - fx / q} ${T[1] - fy / q} ${W / q} ${H / q}`);
      art.style.visibility = z > ZOOM * 0.31 ? 'hidden' : ''; // the iris fills the screen by then
      poster.style.transformOrigin = `${cam.fx}px ${cam.fy}px`;
      poster.style.transform = `translate(${fx - cam.fx}px,${fy - cam.fy}px) scale(${z})`;
      poster.style.opacity = `${1 - span(z, 1.4, 4)}`;
      poster.style.visibility = z > 4 ? 'hidden' : '';
      look(k > 0.02 || reduced ? 1 : blink(now), ease(span(k, 0.08, 0.6)) * 0.6, span(k, 0, 0.3));
      // Light: the glint floods the screen white. Dark: it goes out and the pupil swallows it.
      const dark = root.dataset.theme === 'dark', late = ease(span(k, 0.68, 1));
      lids[1].star.setAttribute('transform', `scale(${dark ? 9 * (1 - ease(span(k, 0.45, 0.75))) : 9 + late * 90})`);
      blank.style.opacity = `${span(k, 0.93, 1)}`;
      // The blank screen parts like an eyelid.
      const o = ease(span(prog, 2.1, 2.9));
      hero.style.zIndex = prog > 2.1 ? '2' : '';
      hero.style.clipPath = `ellipse(${lerp(62, 110, o)}% ${o * 90}% at 50% 50%)`;
    } else hero.style.clipPath = '';

    if (prog > 2.1) {
      const s = ease(span(prog, 3.8, 5.1)), narrow = ease(span(prog, 5, 5.8)), phone = W <= 760;
      const ix = s * (phone ? 14 : 20) + narrow * (phone ? 16 : 17), iy = s * (phone ? 24 : 16) + narrow * 4;
      card.style.clipPath = `inset(${iy}% ${ix}% round ${s * 14}px)`;
      card.style.backgroundColor = `color-mix(in srgb, var(--grey) ${s * 100}%, var(--card))`;
      portrait.style.transform = `translate(${-FACE * 100}%, ${-s * iy}%) scale(${lerp(lerp(1.12, 1, ease(span(prog, 2.1, 3.1))), 0.84, s)})`;
      portrait.style.filter = s > 0.01 ? `grayscale(${s})` : '';
      ghost.style.opacity = `${s * 0.22}`;
      ghost.style.transform = `translate(${lerp(-FACE * 100, -30, s)}%, 0) scale(${lerp(1, 1.12, s)})`;
      const ui = 1 - span(prog, 3.8, 4.2);
      for (const n of fading) { n.style.opacity = `${ui}`; n.style.visibility = ui ? '' : 'hidden'; }
      bar.classList.toggle('over', s > 0.2);
      const m = span(prog, 3.7, 6);
      lineA.style.transform = `translateX(${lerp(W * 0.12, W * 0.92 - lineA.offsetWidth, m)}px)`;
      lineB.style.transform = `translateX(${lerp(W * 0.95 - lineB.offsetWidth, W * 0.02, m)}px)`;
      trailCanvas.style.opacity = `${ui}`;
      if (prog < 4.3) { drawContours(reduced ? 0 : now); drawTrail(now); }
    }
  }

  addEventListener('resize', layout, { signal });
  document.fonts.addEventListener('loadingdone', layout, { signal }); // the theme fonts swap in late and move the bar
  const themed = new MutationObserver(layout);
  themed.observe(root, { attributeFilter: ['data-theme'] });
  layout();
  raf = requestAnimationFrame(render);

  return () => { cancelAnimationFrame(raf); themed.disconnect(); off.abort(); photo.onload = null; };
}
