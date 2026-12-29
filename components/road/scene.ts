import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

/*
 * One truck for the whole drive. In the services part it stands beside the services list while a
 * container is lowered onto its trailer; then the camera swings from the side to straight overhead,
 * the truck turns at a T-junction and heads down the journey road. Each milestone is painted on the
 * asphalt and its card (DOM) rides beside the road at the same height.
 *
 * World: metres, y up, the road on y = 0. Seen from above, +x is screen right and +z is screen down.
 * Truck model: "Scania truck" by PAndras (CC BY 4.0), simplified, compressed and recoloured.
 */

const LANE = 2.5; // the truck's lane, off the centre line
const HALF = 5; // half the road's width
const R = 12; // turn radius, wide enough that the trailer stays on the asphalt
const L1 = 36; // the straight before the turn
const CX = -LANE - R; // centre of the turn
const CZ = LANE + R;
const ARC = (Math.PI / 2) * R;
const START_X = CX - L1;
const MARK0 = CZ + 22; // first milestone, down the long road
const GAP = 14; // between milestones
const S0 = 6; // where the truck's front bumper is on the path when the journey starts

type P = { x: number; z: number };

function along(s: number): P {
  if (s <= L1) return { x: START_X + s, z: LANE };
  if (s <= L1 + ARC) {
    const a = (s - L1) / R;
    return { x: CX + R * Math.sin(a), z: CZ - R * Math.cos(a) };
  }
  return { x: -LANE, z: CZ + (s - L1 - ARC) };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t: number) => 1 - (1 - t) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const dark = () => document.documentElement.dataset.theme === 'dark';
type Colors = { road: string; line: string; accent: string; plum: string; cream: string };
const readColors = (): Colors => (dark()
  ? { road: '#240606', line: '#fbe6e2', accent: '#a70000', plum: '#350909', cream: '#fbe6e2' }
  : { road: '#33262b', line: '#fbe6e2', accent: '#8d1010', plum: '#33262b', cream: '#fdf5ec' });

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function texture(c: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/* ---------- road artwork, drawn to canvases (k pixels per metre) ---------- */

const K = 24;
const DASH = 4, PERIOD = 12; // centre-line dashes: 4 m on, 8 m off, in step everywhere

function paintStraight(ctx: CanvasRenderingContext2D, col: Colors, vertical: boolean) {
  const len = PERIOD * K, wid = HALF * 2 * K;
  const [w, h] = vertical ? [wid, len] : [len, wid];
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = col.road; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = col.line;
  ctx.globalAlpha = 0.55;
  if (vertical) ctx.fillRect(wid / 2 - 0.09 * K, 0, 0.18 * K, DASH * K);
  else ctx.fillRect(0, wid / 2 - 0.09 * K, DASH * K, 0.18 * K);
  ctx.globalAlpha = 0.22;
  const e = 0.45 * K, t = 0.14 * K;
  if (vertical) { ctx.fillRect(e, 0, t, h); ctx.fillRect(wid - e - t, 0, t, h); }
  else { ctx.fillRect(0, e, w, t); ctx.fillRect(0, wid - e - t, w, t); }
  ctx.globalAlpha = 1;
}

const J = 24; // the junction tile covers x and z from -24 to 24
const FIL = 11; // radius of the rounded corners

function paintJunction(ctx: CanvasRenderingContext2D, col: Colors, k: number) {
  const px = (v: number) => (v + J) * k;
  ctx.clearRect(0, 0, J * 2 * k, J * 2 * k);
  ctx.fillStyle = col.road;
  ctx.fillRect(px(-J), px(-HALF), J * 2 * k, HALF * 2 * k); // the road across
  ctx.fillRect(px(-HALF), px(0), HALF * 2 * k, J * k); // the road down
  for (const side of [-1, 1]) { // rounded corners where they meet
    const cx = side * (HALF + FIL), cz = HALF + FIL;
    ctx.beginPath();
    ctx.moveTo(px(side * HALF), px(HALF));
    ctx.lineTo(px(cx), px(HALF));
    ctx.arc(px(cx), px(cz), FIL * k, -Math.PI / 2, side < 0 ? 0 : Math.PI, side > 0);
    ctx.lineTo(px(side * HALF), px(HALF));
    ctx.fill();
  }
  ctx.fillStyle = col.line;
  ctx.globalAlpha = 0.55;
  for (let x = -J; x < J; x += PERIOD) ctx.fillRect(px(x), px(-0.09), DASH * k, 0.18 * k);
  ctx.fillRect(px(-0.09), px(12), 0.18 * k, DASH * k);
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = col.line;
  ctx.lineWidth = 0.14 * k;
  const e = HALF - 0.45 - 0.07;
  ctx.fillRect(px(-J), px(-e - 0.07), J * 2 * k, 0.14 * k); // far edge
  for (const side of [-1, 1]) {
    const cx = side * (HALF + FIL), cz = HALF + FIL, r = FIL + 0.52;
    ctx.beginPath();
    ctx.moveTo(px(side * J), px(e));
    ctx.lineTo(px(cx), px(e));
    ctx.arc(px(cx), px(cz), r * k, -Math.PI / 2, side < 0 ? 0 : Math.PI, side > 0);
    ctx.lineTo(px(side * e), px(J));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintMark(ctx: CanvasRenderingContext2D, text: string, col: Colors, family: string) {
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  ctx.clearRect(0, 0, w, h);
  let size = 120;
  ctx.font = `800 ${size}px ${family}`;
  try { (ctx as unknown as { fontStretch: string }).fontStretch = 'expanded'; } catch { /* older browsers */ }
  const m = ctx.measureText(text).width;
  if (m > w * 0.92) { size = Math.floor(size * (w * 0.92) / m); ctx.font = `800 ${size}px ${family}`; }
  ctx.fillStyle = col.line;
  ctx.globalAlpha = 0.62;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + size * 0.04);
}

/* ---------- livery: the site's maroon and cream, its eye logo and name ---------- */

const stretch = (ctx: CanvasRenderingContext2D, v: string) => {
  try { (ctx as unknown as { fontStretch: string }).fontStretch = v; } catch { /* older browsers */ }
};
const spacing = (ctx: CanvasRenderingContext2D, v: string) => {
  try { (ctx as unknown as { letterSpacing: string }).letterSpacing = v; } catch { /* older browsers */ }
};

/** The site's eye: an almond, a plum iris and a star-shaped glint. */
function eye(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, col: Colors) {
  const h = w * 0.46;
  ctx.fillStyle = col.cream;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.quadraticCurveTo(cx, cy - h, cx + w / 2, cy);
  ctx.quadraticCurveTo(cx, cy + h, cx - w / 2, cy);
  ctx.fill();
  ctx.fillStyle = col.plum;
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col.accent;
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.1, 0, Math.PI * 2); ctx.fill();
  const g = w * 0.1;
  ctx.fillStyle = col.cream;
  ctx.beginPath();
  ctx.moveTo(cx, cy - g);
  ctx.quadraticCurveTo(cx + g * 0.1, cy - g * 0.1, cx + g, cy);
  ctx.quadraticCurveTo(cx + g * 0.1, cy + g * 0.1, cx, cy + g);
  ctx.quadraticCurveTo(cx - g * 0.1, cy + g * 0.1, cx - g, cy);
  ctx.quadraticCurveTo(cx - g * 0.1, cy - g * 0.1, cx, cy - g);
  ctx.fill();
}

/** Slanted stripes, like a racing livery: plum, cream, plum. */
function stripes(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, col: Colors, dir = 1) {
  const slant = (bottom - top) * 0.3 * dir;
  [[col.plum, 70], [col.cream, 26], [col.plum, 26]].reduce((at, [c, wd]) => {
    ctx.fillStyle = c as string;
    ctx.beginPath();
    ctx.moveTo(at + slant, top); ctx.lineTo(at + slant + (wd as number), top);
    ctx.lineTo(at + (wd as number), bottom); ctx.lineTo(at, bottom);
    ctx.fill();
    return at + (wd as number) + 18;
  }, x);
}

/** Corrugated steel: shaded ribs on the base colour, plum rails and corner castings. */
function ribs(ctx: CanvasRenderingContext2D, w: number, h: number, col: Colors, n: number, rail: number) {
  ctx.fillStyle = col.accent; ctx.fillRect(0, 0, w, h);
  const step = (w - rail * 2) / n;
  for (let i = 0; i < n; i++) {
    const x = rail + i * step;
    ctx.fillStyle = 'rgba(0,0,0,.11)'; ctx.fillRect(x, 0, step * 0.34, h);
    ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(x + step * 0.34, 0, step * 0.12, h);
  }
  ctx.fillStyle = col.plum;
  ctx.fillRect(0, 0, w, rail); ctx.fillRect(0, h - rail, w, rail);
  ctx.fillRect(0, 0, rail, h); ctx.fillRect(w - rail, 0, rail, h);
  for (const [x, y] of [[0, 0], [w - rail * 1.6, 0], [0, h - rail * 1.6], [w - rail * 1.6, h - rail * 1.6]]) {
    ctx.fillStyle = col.plum; ctx.fillRect(x, y, rail * 1.6, rail * 1.6);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + rail * 0.5, y + rail * 0.5, rail * 0.6, rail * 0.6);
  }
}

/** The container's long side: stripes, the eye, the "next idea" plate, BK and the role. */
function paintContainerSide(ctx: CanvasRenderingContext2D, col: Colors, family: string) {
  const W = ctx.canvas.width, H = ctx.canvas.height, rail = 26;
  ctx.clearRect(0, 0, W, H);
  stripes(ctx, 120, rail, H - rail, col);
  eye(ctx, 640, H / 2, 300, col);
  const pw = 760, ph = 210, px = W / 2 - pw / 2 + 40, py = H / 2 - ph / 2;
  ctx.fillStyle = col.cream;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 18); ctx.fill();
  ctx.fillStyle = col.plum;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  stretch(ctx, 'expanded'); spacing(ctx, '8px');
  ctx.font = `800 84px ${family}`;
  ctx.fillText('NEXT IDEA', px + pw / 2, py + 86);
  ctx.globalAlpha = 0.72; spacing(ctx, '7px');
  ctx.font = `600 34px ${family}`;
  ctx.fillText('BUILT BY BHARGOW KUMAR', px + pw / 2, py + 158);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = col.plum; ctx.lineWidth = 9; spacing(ctx, '0px');
  ctx.font = `800 230px ${family}`;
  ctx.strokeText('BK', 1890, H / 2 - 18);
  ctx.fillStyle = col.plum; spacing(ctx, '6px');
  ctx.font = `700 30px ${family}`;
  ctx.fillText('STUDENT INNOVATOR', 1890, H / 2 + 118);
  stripes(ctx, 2100, rail, H - rail, col);
  stretch(ctx, 'normal'); spacing(ctx, '0px');
}

/** The roof, seen from the journey camera: the eye and the name along its length. */
function paintContainerRoof(ctx: CanvasRenderingContext2D, col: Colors, family: string) {
  const W = ctx.canvas.width, H = ctx.canvas.height, rail = 24;
  ctx.clearRect(0, 0, W, H);
  eye(ctx, 330, H / 2, 330, col);
  ctx.fillStyle = col.cream;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  stretch(ctx, 'expanded'); spacing(ctx, '12px');
  ctx.font = `800 128px ${family}`;
  ctx.fillText('BHARGOW KUMAR', 590, H / 2 + 6);
  stretch(ctx, 'normal'); spacing(ctx, '0px');
  stripes(ctx, W - 290, rail, H - rail, col, -1);
}

/** The container's rear doors (both leaves): the eye on a plate, the "next idea" plate, a BK tag. */
function paintDoors(ctx: CanvasRenderingContext2D, col: Colors, family: string) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = col.cream;
  ctx.beginPath(); ctx.roundRect(60, 105, 250, 260, 16); ctx.fill();
  eye(ctx, 185, 235, 200, col);
  ctx.beginPath(); ctx.fillStyle = col.cream; ctx.roundRect(566, 415, 404, 450, 18); ctx.fill();
  ctx.fillStyle = col.plum; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  stretch(ctx, 'expanded');
  ctx.font = `800 62px ${family}`; spacing(ctx, '4px');
  ctx.fillText('NEXT', 768, 520); ctx.fillText('IDEA', 768, 590);
  ctx.globalAlpha = 0.72; ctx.font = `600 26px ${family}`; spacing(ctx, '5px');
  ctx.fillText('BUILT BY', 768, 690); ctx.fillText('BHARGOW KUMAR', 768, 730);
  ctx.globalAlpha = 1;
  ctx.fillStyle = col.plum; ctx.beginPath(); ctx.roundRect(26, 716, 250, 110, 14); ctx.fill();
  ctx.fillStyle = col.cream; ctx.font = `800 70px ${family}`; spacing(ctx, '2px');
  ctx.fillText('BK', 151, 774);
  stretch(ctx, 'normal'); spacing(ctx, '0px');
}

/** The cab doors: two sweeping bands and the eye; transparent elsewhere so the paint shows through. */
function paintCabLivery(ctx: CanvasRenderingContext2D, col: Colors) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  const band = (c: string, y0: number, y1: number, t: number) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, y0); ctx.bezierCurveTo(W * 0.35, y0, W * 0.6, y1, W, y1 - H * 0.42);
    ctx.lineTo(W, y1 - H * 0.42 + t); ctx.bezierCurveTo(W * 0.6, y1 + t, W * 0.35, y0 + t, 0, y0 + t);
    ctx.fill();
  };
  band(col.accent, H * 0.6, H * 0.8, H * 0.16);
  band(col.plum, H * 0.79, H * 0.99, H * 0.07);
  eye(ctx, W * 0.46, H * 0.34, W * 0.3, col);
}

/* ---------- the truck ---------- */

const lambert = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });

function shadow(len: number, wid: number) {
  const [c, ctx] = canvas(256, 96);
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.roundRect(28, 24, 200, 48, 20);
  ctx.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, opacity: 0.42, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

/** Site palette on the model, by material name (light and dark use the same paint; the trim is plum). */
const PAINT: Record<string, string> = {
  car_paint: '#efe4da',
  Black: '#8e6f7c',
  GC_Generic_Black_mqm: '#7a5f6b',
  'Material.003': '#3c0b0b',
  carbon_fiber: '#5a4650',
};

const WHEELS = ['kerek_elso_gumi', 'kerek_elso_csavarok', 'kerek_kozeps_kulso', 'kerek_kozepso_belso', 'kerek_hatso_kulso', 'kerek_hatso_belso'];

/** Turns the model to face +x, sizes it from its tyres, sits it on the ground, and gives each axle a pivot. */
function fitTractor(model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
  const centre = (name: string) => box(model.getObjectByName(name)!).getCenter(new THREE.Vector3());
  const front = centre('kerek_elso_gumi');
  const rear = centre('kerek_hatso_kulso');
  const fwd = new THREE.Vector3().subVectors(front, rear).setY(0).normalize();
  const tyre = box(model.getObjectByName('kerek_elso_gumi')!);
  const scale = 1.04 / (tyre.max.y - tyre.min.y); // a truck tyre is about 1.04 m tall

  const holder = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(model);
  inner.rotation.y = -Math.atan2(-fwd.z, fwd.x);
  inner.scale.setScalar(scale);
  holder.add(inner);
  holder.updateMatrixWorld(true);

  // origin between the two rear axles, on the ground
  const c = (name: string) => box(holder.getObjectByName(name)!).getCenter(new THREE.Vector3());
  const rearMid = c('kerek_kozeps_kulso').add(c('kerek_hatso_kulso')).multiplyScalar(0.5);
  const ground = box(holder.getObjectByName('kerek_elso_gumi')!).min.y;
  inner.position.set(-rearMid.x, -ground, -rearMid.z);
  holder.updateMatrixWorld(true);

  const all = box(inner);
  const bumper = all.max.x;
  const frontAxle = c('kerek_elso_gumi').x;
  const radius = (box(holder.getObjectByName('kerek_elso_gumi')!).max.y) / 2;

  // each wheel set turns about its own axle
  const pivots: THREE.Object3D[] = [];
  for (const name of WHEELS) {
    const node = holder.getObjectByName(name);
    if (!node) continue;
    const pivot = new THREE.Group();
    pivot.position.copy(box(node).getCenter(new THREE.Vector3()));
    holder.add(pivot);
    pivot.updateMatrixWorld(true);
    pivot.attach(node);
    pivots.push(pivot);
  }

  const mats = new Map<string, THREE.MeshStandardMaterial>();
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of ([] as THREE.Material[]).concat(mesh.material)) mats.set(m.name, m as THREE.MeshStandardMaterial);
  });
  for (const [name, hex] of Object.entries(PAINT)) mats.get(name)?.color.set(hex);
  // cab and frame share one grey atlas texture: map its dark parts to plum and its light parts to cream,
  // keeping the model's own shading, so the truck reads in the site's two tones
  const duo = mats.get('steel_painted');
  if (duo) {
    duo.color.set('#ffffff');
    duo.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(vec3(0.042, 0.023, 0.030), vec3(0.92, 0.86, 0.80), smoothstep(0.03, 0.2, lum))
          * (0.82 + 0.18 * smoothstep(0.0, 0.45, lum));`);
    };
  }
  // the cab is painted, not bare metal: drop the model's metal map so it reads cream-white, not mirror grey
  for (const name of ['steel_painted', 'car_paint']) {
    const m = mats.get(name);
    if (m) { m.metalness = 0; m.metalnessMap = null; m.roughness = 0.5; m.needsUpdate = true; }
  }

  // the livery, projected onto the cab's own surface on both sides
  const [lc, lctx] = canvas(1024, 640);
  const livery = texture(lc);
  const decalMat = new THREE.MeshStandardMaterial({ map: livery, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 });
  const skins: THREE.Mesh[] = [];
  model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && ([] as THREE.Material[]).concat(m.material).some((x) => x.name === 'steel_painted')) skins.push(m); });
  holder.updateMatrixWorld(true);
  for (const side of [1, -1]) {
    const at = new THREE.Vector3(bumper - 1.25, 1.85, side * 1.15);
    const turn = new THREE.Euler(0, side > 0 ? 0 : Math.PI, 0);
    for (const skin of skins) {
      const geo = new DecalGeometry(skin, at, turn, new THREE.Vector3(2.3, 1.45, 1.1));
      if (geo.getAttribute('position').count) holder.add(new THREE.Mesh(geo, decalMat));
    }
  }

  holder.add(shadow(all.max.x - all.min.x + 0.6, 3.1));
  holder.children.at(-1)!.position.x = (all.max.x + all.min.x) / 2;
  return { holder, pivots, bumper, frontAxle, radius, height: all.max.y, liveryCtx: lctx, livery };
}

/* ---------- the scene ---------- */

/** Where the services truck box is on screen (px, relative to the stage): the 3D truck fills it. */
export type SideFrame = { cx: number; cy: number; w: number };
/** The services part's own motion, in screen pixels and degrees, passed in by the services section. */
export type Services = { drop: number; sway: number; swing: number; lift: number; roll: number; bob: number };
export type Road = {
  canvas: HTMLCanvasElement;
  ready: Promise<void>;
  update: (p: number, side: SideFrame | null, svc: Services, u?: number) => void;
  dispose: () => void;
};

/**
 * Builds the road and the truck inside the shared services stage. The services section drives it every
 * frame: update(p) with the journey's progress (0 until the handoff, 1 at the last milestone).
 */
export function startJourney(stage: HTMLElement, marks: string[]): Road {
  const cards = [...stage.querySelectorAll<HTMLElement>('.jr-list li')];
  const head = stage.querySelector<HTMLElement>('.jr-head')!;
  const smallList = stage.querySelector<HTMLElement>('.mr-list');
  const small = [...stage.querySelectorAll<HTMLElement>('.mr-list li')];
  const smallHead = stage.querySelector<HTMLElement>('.mr-head');
  const count = stage.querySelector<HTMLElement>('.jr-count b');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2)); // phones: 1.5x is sharp enough and far cheaper
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'jr-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 1200); // narrow, so it reads close to the flat services look
  // physically based light levels; the room environment gives the truck's metal and paint something to reflect
  scene.add(new THREE.AmbientLight(0xffffff, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-14, 40, 26);
  scene.add(sun);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.85;

  let dirty = true;

  // road pieces
  let colors = readColors();
  const family = getComputedStyle(document.body).fontFamily;
  const [hc, hctx] = canvas(PERIOD * K, HALF * 2 * K);
  const [vc, vctx] = canvas(HALF * 2 * K, PERIOD * K);
  const JK = 20;
  const [jc, jctx] = canvas(J * 2 * JK, J * 2 * JK);
  const roadEnd = MARK0 + GAP * marks.length + 60;
  const tiles = Math.ceil((roadEnd - J) / PERIOD);
  const hTex = texture(hc, [8, 1]), hTexR = texture(hc, [5, 1]), vTex = texture(vc, [1, tiles]), jTex = texture(jc);
  const flat = (w: number, d: number, map: THREE.Texture, x: number, z: number, y = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map, transparent: true }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  flat(PERIOD * 8, HALF * 2, hTex, -J - PERIOD * 4, 0); // the road from the left
  flat(PERIOD * 5, HALF * 2, hTexR, J + PERIOD * 2.5, 0); // and on to the right
  flat(J * 2, J * 2, jTex, 0, 0, 0.002); // the junction
  flat(HALF * 2, PERIOD * tiles, vTex, 0, J + (PERIOD * tiles) / 2); // the long road down

  // the milestones, painted in the oncoming lane so the truck never covers them
  const markZ = marks.map((_, i) => MARK0 + GAP * i);
  const markPaint = marks.map((text, i) => {
    const [mc, mctx] = canvas(640, 160);
    const t = texture(mc);
    flat(4.3, 1.08, t, LANE, markZ[i], 0.01);
    return { text, ctx: mctx, t };
  });

  // the container: the "Shipping container" model with its own photographic texture (weathered steel, real ribs,
  // rust and dents); the livery as lit decals on the steel; real doors at the back, a dim corrugated inside with a
  // plywood floor, and cartons stacked to the roof behind the doors
  const BL = 12.2, BH = 2.4, BW = 2.39; // fitted size, metres
  const [sc, sctx] = canvas(2440, 480);
  const [rc, rctx] = canvas(2440, 478);
  const [dc, dctx] = canvas(1024, 1024);
  const sideTex = texture(sc), roofTex = texture(rc), doorTex = texture(dc);
  const paintBox = () => {
    paintContainerSide(sctx, colors, family);
    paintContainerRoof(rctx, colors, family);
    paintDoors(dctx, colors, family);
    sideTex.needsUpdate = roofTex.needsUpdate = doorTex.needsUpdate = true;
    if (fit) { paintCabLivery(fit.liveryCtx, colors); fit.livery.needsUpdate = true; }
    dirty = true;
  };

  // inside walls: grey painted corrugated steel, scuffed low down where loads rub
  const [wc, wctx] = canvas(256, 256);
  wctx.fillStyle = '#8d8a86'; wctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 64) {
    const g = wctx.createLinearGradient(x, 0, x + 64, 0);
    g.addColorStop(0, '#6f6c69'); g.addColorStop(0.18, '#9a9792'); g.addColorStop(0.5, '#a19e99'); g.addColorStop(0.68, '#7b7874'); g.addColorStop(1, '#6f6c69');
    wctx.fillStyle = g; wctx.fillRect(x, 0, 64, 256);
  }
  for (let i = 0; i < 260; i++) { wctx.fillStyle = `rgba(50,40,35,${0.05 + Math.random() * 0.12})`; wctx.fillRect(Math.random() * 256, 170 + Math.random() * 86, 2 + Math.random() * 14, 1 + Math.random() * 3); }
  const wallTex = texture(wc, [BL / 1.1, 1]);
  // the floor: worn hardwood planks
  const [pc, pctx] = canvas(1024, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    pctx.fillStyle = ['#4e3322', '#5a3b27', '#47301f', '#553826'][row % 4]; pctx.fillRect(0, y, 1024, 32);
    for (let g = 0; g < 40; g++) { pctx.fillStyle = `rgba(20,10,5,${0.05 + Math.random() * 0.1})`; pctx.fillRect(Math.random() * 1024, y + Math.random() * 30, 40 + Math.random() * 200, 1); }
    pctx.fillStyle = 'rgba(15,8,4,.85)'; pctx.fillRect(0, y + 31, 1024, 1);
    for (let x = (row * 173) % 330; x < 1024; x += 330) pctx.fillRect(x, y, 2, 31);
  }
  for (let i = 0; i < 90; i++) { pctx.fillStyle = `rgba(190,170,150,${0.03 + Math.random() * 0.05})`; pctx.fillRect(Math.random() * 1024, Math.random() * 256, 30 + Math.random() * 120, 2 + Math.random() * 4); }
  const plankTex = texture(pc, [3, 1]);

  const decal = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.62, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 });
  const container = new THREE.Group();
  const plane = (w: number, h: number, m: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  const sideA = plane(BL, BH, decal(sideTex)); sideA.position.z = BW / 2 + 0.012;
  const sideB = plane(BL, BH, decal(sideTex)); sideB.position.z = -BW / 2 - 0.012; sideB.rotation.y = Math.PI;
  const roofDecal = plane(BL, BW, decal(roofTex)); roofDecal.position.y = BH / 2 + 0.012; roofDecal.rotation.x = -Math.PI / 2;
  container.add(sideA, sideB, roofDecal);

  // the inside: open at the door end, darker the deeper you look (no light reaches far into a container)
  const IW = BW - 0.32; // inside width: clear of the model's side panels, which sit 0.12 m in from the outside
  const inner = new THREE.BoxGeometry(BL - 0.1, BH - 0.1, IW, 30, 1, 1);
  {
    const pos = inner.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const depth = pos.getX(i) + (BL - 0.1) / 2; // metres in from the doors
      const k = 0.16 + 0.84 * Math.exp(-depth / 1.6);
      col.set([k, k, k], i * 3);
    }
    inner.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const innerWall = new THREE.MeshStandardMaterial({ map: wallTex, bumpMap: wallTex, bumpScale: 1.2, roughness: 0.7, metalness: 0.2, vertexColors: true, side: THREE.BackSide });
  const innerFloor = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9, vertexColors: true, side: THREE.BackSide });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const interior = new THREE.Mesh(inner, [innerWall, hidden, innerWall, innerFloor, innerWall, innerWall]);
  container.add(interior);
  const work = new THREE.PointLight('#ffe9d2', 0, 7, 1.6); // a work lamp just inside the doors
  work.position.set(-BL / 2 + 0.7, BH / 2 - 0.25, 0);
  container.add(work);
  const mouth = new THREE.Object3D(); // where the small projects come out
  mouth.position.set(-BL / 2 + 0.4, 0, 0);
  container.add(mouth);

  // the cargo: cartons from the "Boxes" model, stacked in three rows behind the doors, the front row stepping down
  const cargo = new THREE.Group();
  cargo.visible = false;
  container.add(cargo);
  // fetched only when the drive reaches its end, so most visits never download it
  let cargoAsked = false;
  const loadCargo = () => { cargoAsked = true; new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/boxes.glb').then((gltf) => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const kinds: { parts: THREE.Mesh[]; base: THREE.Matrix4; size: THREE.Vector3; k: number }[] = [];
    root.traverse((o) => {
      const parts = o.children.filter((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh[];
      if (!parts.length) return;
      const bb = new THREE.Box3();
      parts.forEach((m) => bb.expandByObject(m));
      const c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
      kinds.push({ parts, base: new THREE.Matrix4().makeTranslation(-c.x, -bb.min.y, -c.z), size, k: 0.66 / Math.max(size.x, size.z) });
    });
    if (!kinds.length) return;
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const placed: THREE.Matrix4[][] = kinds.map(() => []);
    const lanes = 3, laneW = (IW - 0.06) / lanes, floor = -BH / 2 + 0.05, roof = BH / 2 - 0.1;
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s < 3; s++) for (let l = 0; l < lanes; l++) {
      const x = -BL / 2 + 1.4 + s * 0.76, z = -(IW - 0.06) / 2 + laneW * (l + 0.5);
      const limit = s === 0 ? roof - 0.35 - rnd() * 0.9 : roof;
      let y = floor;
      for (let n = 0; n < 12; n++) {
        const i = Math.floor(rnd() * kinds.length), kind = kinds[i];
        const h = kind.size.y * kind.k;
        if (y + h > limit) break;
        q.setFromAxisAngle(up, (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.07);
        placed[i].push(new THREE.Matrix4().compose(new THREE.Vector3(x + (rnd() - 0.5) * 0.04, y, z + (rnd() - 0.5) * 0.03), q, new THREE.Vector3(kind.k, kind.k, kind.k)).multiply(kind.base));
        y += h + 0.003;
      }
    }
    kinds.forEach((kind, i) => {
      if (!placed[i].length) return;
      for (const part of kind.parts) {
        const inst = new THREE.InstancedMesh(part.geometry, part.material, placed[i].length);
        placed[i].forEach((m, j) => inst.setMatrixAt(j, m.clone().multiply(part.matrixWorld)));
        cargo.add(inst);
      }
    });
    dirty = true;
  }).catch(() => { /* the container simply stays empty */ }); };

  // door leaves: hinged at the back corners; from behind, +z is the right-hand leaf. Each is a real panel: the
  // model's door artwork outside, plain painted steel inside, a steel edge all round and a rubber seal
  const DOOR = { u0: 796 / 2048, u1: 1572 / 2048, v0: 1256 / 2048, v1: 2020 / 2048 }; // door area of the model's texture
  const PLAIN = { u0: 120 / 2048, u1: 400 / 2048, v0: 1360 / 2048, v1: 1920 / 2048 }; // a plain stretch of side wall
  const T = 0.06; // door thickness
  const doorEdge = new THREE.MeshStandardMaterial({ color: '#530f0f', roughness: 0.55, metalness: 0.35 });
  const seal = new THREE.MeshStandardMaterial({ color: '#141213', roughness: 0.95 });
  const hingeMat = new THREE.MeshStandardMaterial({ color: '#3c3332', roughness: 0.5, metalness: 0.6 });
  const mapped = (w: number, h: number, mat: THREE.Material, r: { u0: number; u1: number; v0: number; v1: number }, ua: number, ub: number) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(r.u0, r.u1, lerp(ua, ub, uv.getX(i))), lerp(r.v1, r.v0, uv.getY(i)));
    return new THREE.Mesh(geo, mat);
  };
  const leaf = (right: boolean, steel: THREE.Material) => {
    const g = new THREE.Group(), W = BW / 2 - 0.01;
    // the atlas holds the doors mirrored, so each leaf reads its half back to front
    const face = mapped(W, BH, steel, DOOR, right ? 0.5 : 1, right ? 0 : 0.5);
    face.rotation.y = -Math.PI / 2; face.position.x = -T / 2;
    const back = mapped(W, BH, steel, PLAIN, 0, 1);
    back.rotation.y = Math.PI / 2; back.position.x = T / 2;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(T - 0.004, BH - 0.004, W - 0.004), doorEdge);
    const lgeo = new THREE.PlaneGeometry(W, BH);
    const luv = lgeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < luv.count; i++) luv.setX(i, right ? 0.5 + luv.getX(i) / 2 : luv.getX(i) / 2);
    const paint = new THREE.Mesh(lgeo, decal(doorTex));
    paint.rotation.y = -Math.PI / 2; paint.position.x = -T / 2 - 0.006;
    g.add(face, back, edge, paint);
    // the rubber seal round the inside face
    for (const [w, h, y, z] of [[W, 0.05, BH / 2 - 0.05, 0], [W, 0.05, -BH / 2 + 0.05, 0], [0.05, BH, 0, W / 2 - 0.05], [0.05, BH, 0, -W / 2 + 0.05]]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, h, w), seal);
      s.position.set(T / 2 + 0.006, y, z);
      g.add(s);
    }
    // four hinge blades on the outer edge
    for (const y of [-0.95, -0.32, 0.32, 0.95]) {
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.12), hingeMat);
      hb.position.set(-T / 2 - 0.02, y, (right ? 1 : -1) * (W / 2 - 0.02));
      g.add(hb);
    }
    g.position.z = right ? -BW / 4 : BW / 4;
    return g;
  };
  const hingeR = new THREE.Group(), hingeL = new THREE.Group();
  hingeR.position.set(-BL / 2 - T / 2 - 0.01, 0, BW / 2);
  hingeL.position.set(-BL / 2 - T / 2 - 0.01, 0, -BW / 2);
  container.add(hingeR, hingeL);
  const openDoors = (o: number) => {
    // like real container doors: they swing out and round until they rest flat against the sides
    hingeR.rotation.y = o * 4.55; hingeL.rotation.y = -o * 4.55;
    work.intensity = smooth(0.15, 0.7, o) * 6;
  };

  const boxLoaded = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/container.glb').then((gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const k = BL / size.x;
    model.scale.multiplyScalar(k);
    model.position.sub(mid.multiplyScalar(k));
    model.updateMatrixWorld(true);
    let mat: THREE.MeshStandardMaterial | null = null;
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mat = mesh.material as THREE.MeshStandardMaterial;
      // cut away the solid back so there is a real opening behind the doors
      const geo = mesh.geometry;
      const pos = geo.getAttribute('position');
      const index = geo.getIndex();
      const count = index ? index.count : pos.count;
      const keep: number[] = [];
      const a = new THREE.Vector3(), b2 = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
      for (let i = 0; i < count; i += 3) {
        const ia = index ? index.getX(i) : i, ib = index ? index.getX(i + 1) : i + 1, ic = index ? index.getX(i + 2) : i + 2;
        a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
        b2.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
        c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
        n.subVectors(c, b2).cross(e.subVectors(a, b2)).normalize();
        const atBack = Math.max(a.x, b2.x, c.x) < -BL / 2 + 0.25;
        if (!(atBack && Math.abs(n.x) > 0.7)) keep.push(ia, ib, ic);
      }
      geo.setIndex(keep);
    });
    if (mat) {
      const m = mat as THREE.MeshStandardMaterial;
      m.color.set('#ffdfe2'); // warmed a little toward the site's rose, still real painted steel
      hingeR.add(leaf(true, m)); hingeL.add(leaf(false, m));
    }
    container.add(model);
    dirty = true;
  });

  // the container's middle, behind the kingpin: its front sits 0.3 m ahead of the kingpin, leaving the cab room to turn
  const LOAD_X = 0.3 - 6.1;

  // the hook and its cables, which the container hangs from in the services part
  const HOOK = 2.1; // cable height above the container's roof
  const TOP = 1.3 + BH; // the container's roof, sitting on the trailer
  const crane = new THREE.Group();
  const cable = new THREE.LineBasicMaterial({ color: '#9b9b9b' });
  const lines = (pts: number[][]) => new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), cable);
  crane.add(lines([
    [0, 0, 0], [-6.05, -HOOK, 0], [0, 0, 0], [-3.6, -HOOK, 0], [0, 0, 0], [3.6, -HOOK, 0], [0, 0, 0], [6.05, -HOOK, 0],
    [-0.15, 0.85, 0], [-0.15, 90, 0], [0.15, 0.85, 0], [0.15, 90, 0],
  ]));
  const hookTex = new THREE.TextureLoader().load('/services/hook-block.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; dirty = true; });
  const hookBlock = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.07), new THREE.MeshBasicMaterial({ map: hookTex, transparent: true }));
  hookBlock.position.set(0, 0.42, 0.05);
  crane.add(hookBlock);

  // trailer: origin at the kingpin; the load hangs from a pivot at the hook so it can swing
  const trailer = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: '#1e1b1c', roughness: 0.6, metalness: 0.45 });
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = chassisMat) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    trailer.add(o);
    return o;
  };
  const REAR = LOAD_X - BL / 2; // the back of the trailer
  // two main beams, cross members, the outer rails
  for (const z of [-0.5, 0.5]) part(12.1, 0.34, 0.12, LOAD_X - 0.05, 1.12, z);
  for (let x = REAR + 0.3; x < 0.2; x += 1.05) part(0.08, 0.12, 2.3, x, 1.24, 0);
  for (const z of [-1.17, 1.17]) part(12.1, 0.12, 0.06, LOAD_X - 0.05, 1.24, z);
  // landing legs with their feet and crank
  for (const z of [-0.85, 0.85]) { part(0.13, 0.86, 0.13, -2.1, 0.75, z); part(0.32, 0.04, 0.26, -2.1, 0.3, z); }
  part(0.05, 0.05, 1.7, -2.1, 0.62, 0);
  // side guards between the legs and the wheels
  for (const z of [-1.18, 1.18]) for (const y of [0.55, 0.85]) part(4.6, 0.07, 0.04, -4.75, y, z, new THREE.MeshStandardMaterial({ color: '#8f8a88', roughness: 0.4, metalness: 0.7 }));
  // the rear: underride bar with red and white reflective tape, tail lights, plate
  const [tc, tctx] = canvas(256, 16);
  for (let i = 0; i < 16; i++) { tctx.fillStyle = i % 2 ? '#f4f1ec' : '#6a0b0b'; tctx.fillRect(i * 16, 0, 16, 16); }
  const tape = new THREE.MeshStandardMaterial({ map: texture(tc), roughness: 0.35 });
  part(0.12, 0.14, 2.2, REAR + 0.15, 0.52, 0, [chassisMat, tape, chassisMat, chassisMat, chassisMat, chassisMat] as unknown as THREE.Material); // tape on the back face
  for (const z of [-0.7, 0.7]) part(0.1, 0.62, 0.08, REAR + 0.2, 0.82, z);
  part(0.08, 0.18, 2.4, REAR + 0.06, 1.02, 0);
  const lamp = (color: string, glow: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.25 });
  for (const s of [-1, 1]) {
    part(0.03, 0.12, 0.26, REAR + 0.01, 1.02, s * 0.98, lamp('#630a0a', 0.5));
    part(0.03, 0.12, 0.09, REAR + 0.01, 1.02, s * 0.76, lamp('#d9820f', 0.25));
    part(0.03, 0.12, 0.07, REAR + 0.01, 1.02, s * 0.65, lamp('#e9e4dc', 0.15));
  }
  part(0.02, 0.11, 0.52, REAR + 0.01, 0.82, 0, new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.5 }));
  trailer.add(shadow(12.8, 3.2));
  const loadPivot = new THREE.Group();
  loadPivot.position.set(LOAD_X, TOP + HOOK, 0);
  container.position.set(0, -(BH / 2 + HOOK), 0);
  loadPivot.add(container, crane);
  trailer.add(loadPivot);

  // trailer wheels: three axles of twin tyres, each closed rubber with a tread, a steel rim and wheel nuts
  const trailerPivots: THREE.Object3D[] = [];
  const buildTrailerWheels = (r: number, cy: number) => {
    const w = r * 0.58, OUT = 1.25; // tyre width, outer face of the tyres from the middle
    const rr = r * 0.55; // rim radius
    const rubber = new THREE.MeshStandardMaterial({ color: '#1c1a1b', roughness: 0.88 });
    const [rc2, rctx2] = canvas(512, 64);
    rctx2.fillStyle = '#1d1b1c'; rctx2.fillRect(0, 0, 512, 64);
    rctx2.fillStyle = '#0b0a0a';
    for (const y of [14, 31, 48]) rctx2.fillRect(0, y, 512, 3);
    for (let x = 0; x < 512; x += 16) { rctx2.fillRect(x, 0, 3, 14); rctx2.fillRect(x + 8, 17, 3, 14); rctx2.fillRect(x, 34, 3, 14); rctx2.fillRect(x + 8, 51, 3, 13); }
    const treadTex = texture(rc2, [6, 1]);
    const tread = new THREE.MeshStandardMaterial({ map: treadTex, bumpMap: treadTex, bumpScale: 3, roughness: 0.92 });
    const steel = new THREE.MeshStandardMaterial({ color: '#c9c4c0', roughness: 0.32, metalness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2829', roughness: 0.6, metalness: 0.5 });
    // tyre section: bead, sidewall bulge, rounded shoulder, flat tread, and back
    const prof = [
      [rr, -w / 2 + 0.012], [r * 0.72, -w / 2 - 0.004], [r * 0.9, -w / 2 + 0.006], [r * 0.985, -w / 2 + 0.035],
      [r, -w / 2 + 0.06], [r, w / 2 - 0.06], [r * 0.985, w / 2 - 0.035], [r * 0.9, w / 2 - 0.006], [r * 0.72, w / 2 + 0.004], [rr, w / 2 - 0.012], [rr, -w / 2 + 0.012],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const tyreGeo = new THREE.LatheGeometry(prof, 48).rotateX(Math.PI / 2);
    const treadGeo = new THREE.CylinderGeometry(r + 0.002, r + 0.002, w - 0.12, 48, 1, true).rotateX(Math.PI / 2);
    const barrelGeo = new THREE.CylinderGeometry(rr, rr, w - 0.02, 32, 1, true).rotateX(Math.PI / 2);
    // the wheel's dish: hub, nuts' ring, a dip, the vent ring, and out to the rim edge
    const dish = [[0, 0.02], [r * 0.16, 0.02], [r * 0.2, 0], [r * 0.3, -0.02], [r * 0.36, -0.005], [r * 0.42, -0.03], [rr - 0.02, -0.035], [rr, 0.005]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const dishGeo = new THREE.LatheGeometry(dish, 32).rotateX(-Math.PI / 2);
    const nutGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6).rotateX(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(r * 0.1, r * 0.12, 0.07, 20).rotateX(Math.PI / 2);
    const closeGeo = new THREE.CircleGeometry(rr, 24);
    for (const x of [-7.6, -8.9, -10.2]) {
      const axle = new THREE.Group();
      axle.position.set(x, cy, 0);
      axle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2 * OUT - 0.2, 12).rotateX(Math.PI / 2), dark));
      for (const s of [-1, 1]) {
        for (const at of [OUT - w / 2, OUT - w * 1.5 - 0.03]) {
          const t = new THREE.Group();
          t.position.z = s * at;
          t.add(new THREE.Mesh(tyreGeo, rubber), new THREE.Mesh(treadGeo, tread), new THREE.Mesh(barrelGeo, steel));
          axle.add(t);
        }
        // the outer wheel's face, looking out
        const face = new THREE.Group();
        face.position.z = s * (OUT - 0.04);
        if (s < 0) face.rotation.y = Math.PI;
        face.add(new THREE.Mesh(dishGeo, steel));
        const cap = new THREE.Mesh(capGeo, steel); cap.position.z = 0.04; face.add(cap);
        for (let i = 0; i < 10; i++) {
          const nut = new THREE.Mesh(nutGeo, steel), a = (i / 10) * Math.PI * 2;
          nut.position.set(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, 0.01);
          face.add(nut);
        }
        // the inner wheel's back, closed off towards the axle
        const back = new THREE.Mesh(closeGeo, dark);
        back.position.z = s * (OUT - w * 2 - 0.02);
        back.rotation.y = s > 0 ? Math.PI : 0;
        axle.add(face, back);
      }
      trailer.add(axle);
      trailerPivots.push(axle);
    }
    // long flat mudguards over the wheels, and the mudflaps behind
    const guard = new THREE.MeshStandardMaterial({ color: '#151314', roughness: 0.7 });
    for (const s of [-1, 1]) {
      part(4.0, 0.03, 2 * w + 0.1, -8.9, cy + r + 0.1, s * (OUT - w), guard);
      for (const x of [-7.0, -10.8]) part(0.03, 0.18, 2 * w + 0.1, x, cy + r + 0.02, s * (OUT - w), guard);
      part(0.015, 0.55, 2 * w, -10.2 - r - 0.25, cy + r - 0.22, s * (OUT - w), guard);
    }
  };
  const tractor = new THREE.Group();
  let fit: ReturnType<typeof fitTractor> | null = null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const modelLoaded = loader.loadAsync('/models/truck.glb').then((gltf) => {
    fit = fitTractor(gltf.scene);
    tractor.add(fit.holder);
    const proto = fit.pivots.find((p) => p.children.some((c) => c.name === 'kerek_hatso_kulso'));
    buildTrailerWheels(fit.radius, proto ? proto.position.y : fit.radius);
    dirty = true;
  });
  scene.add(tractor, trailer);

  const paint = () => {
    colors = readColors();
    paintStraight(hctx, colors, false);
    paintStraight(vctx, colors, true);
    paintJunction(jctx, colors, JK);
    for (const t of [hTex, hTexR, vTex, jTex]) t.needsUpdate = true;
    for (const m of markPaint) { paintMark(m.ctx, m.text, colors, family); m.t.needsUpdate = true; }
    paintBox();
    dirty = true;
  };

  const nearAt = new THREE.Vector3();
  const sEnd = L1 + ARC + (markZ[markZ.length - 1] + 3 - CZ); // stop just past the last mark, its card in full view
  let w = 1, h = 1, phone = false, headBottom = 0, headTop = 0;
  const resize = () => {
    w = stage.clientWidth; h = stage.clientHeight; phone = w < 760 || (w < 1100 && h > w * 1.15); // portrait tablets share the phone framing
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    headBottom = head.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
    headTop = head.getBoundingClientRect().top - stage.getBoundingClientRect().top;
    dirty = true;
  };

  const v = new THREE.Vector3();
  const toScreen = (x: number, z: number) => {
    v.set(x, 0, z).project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind: v.z > 1 };
  };

  let passed = -1, side: SideFrame | null = null, svc: Services = { drop: 0, sway: 0, swing: 0, lift: 0, roll: 0, bob: 0 };
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  const boxAt = new THREE.Vector3();
  const place = (p: number, u: number) => {
    // after the last milestone the truck drives on a little and stops
    const s = S0 + p * (sEnd - S0) + ease(clamp(u / 0.25)) * 22;
    const bumper = fit?.bumper ?? 5.4, frontAxle = fit?.frontAxle ?? 4.2;
    const KING = 0.25; // fifth wheel, just ahead of the middle of the rear axles
    const length = bumper - (KING + LOAD_X - 6.1); // container rear to bumper
    const wpp = side && side.w > 0 ? length / side.w : 0.02; // metres per screen pixel at the truck, from the side

    // tractor: rear axles and front axle on the path; trailer from the kingpin, aimed at a point 6 m back
    // (so in the turn it swings out over the road behind instead of cutting the corner)
    const O = along(s - bumper), Fa = along(s - bumper + frontAxle), Kp = along(s - bumper + KING), Rr = along(s - bumper + KING - 6);
    const bob = -svc.bob * wpp;
    tractor.position.set(O.x, bob, O.z);
    tractor.rotation.y = Math.atan2(-(Fa.z - O.z), Fa.x - O.x);
    trailer.position.set(Kp.x, bob, Kp.z);
    trailer.rotation.y = Math.atan2(-(Kp.z - Rr.z), Kp.x - Rr.x);
    const turn = -(svc.roll * wpp + (s - S0)) / (fit?.radius ?? 0.52);
    for (const piv of fit?.pivots ?? []) piv.rotation.z = turn;
    for (const piv of trailerPivots) piv.rotation.z = turn;

    // the load: lowered on the cable, swinging while it hangs; the hook lifts away once it is down
    loadPivot.position.x = LOAD_X + svc.sway * wpp;
    loadPivot.position.y = TOP + HOOK - svc.drop * wpp;
    loadPivot.rotation.z = -THREE.MathUtils.degToRad(svc.swing);
    crane.position.y = -svc.lift * wpp;
    crane.visible = svc.lift > -innerHeight * 1.1;

    // camera: level with the truck, sized and placed to fill the services truck box; then up and over
    const up = ease(clamp((p - 0.03) / 0.13));
    const theta = THREE.MathUtils.degToRad(lerp(0, 90, up));
    const visH = phone ? 64 : 38;
    const visW = visH * camera.aspect;
    const topD = visH / (2 * tanHalf);
    let sideD = Math.max(24, 22 / (2 * tanHalf * camera.aspect)), sx = 0, sy = 1.95;
    if (side && side.w > 0) {
      sideD = (wpp * h) / (2 * tanHalf);
      sx = -(side.cx - w / 2) * wpp;
      sy = 1.95 + (side.cy - h / 2) * wpp;
    }
    const D = lerp(sideD, topD, up);
    const body = along(s - length / 2);
    const mid = along(s - 8);
    const turnIn = smooth(L1 - 16, L1 + ARC + 6, s - 8);
    const fx = phone ? 0.21 : 0.47, fy = phone ? 0.58 : 0.46;
    const tx = lerp(body.x + sx, lerp(mid.x, (0.5 - fx) * visW, turnIn), up);
    const tz = lerp(body.z, mid.z + (0.5 - fy) * visH, up);
    const ty = lerp(sy, 0, up);
    camera.position.set(tx, ty + D * Math.sin(theta), tz + D * Math.cos(theta));
    camera.up.set(0, Math.cos(theta), -Math.sin(theta));
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();

    // the heading arrives once the camera is overhead and (on desktop) the cross road has cleared it
    const crossBottom = toScreen(-30, HALF).y;
    const clear = phone ? 1 : smooth(headTop + 30, headTop - 20, crossBottom);
    head.style.opacity = String(smooth(0.55, 1, turnIn) * smooth(0.9, 1, up) * clear * (1 - smooth(0.02, 0.14, u)));

    // cards ride beside their painted marks, fading in from below and out at the top
    const gap = phone ? 14 : Math.max(24, w * 0.025);
    const topLimit = phone ? headBottom + 8 : h * 0.06;
    let now = 0;
    cards.forEach((card, i) => {
      const at = toScreen(HALF, markZ[i]);
      const inView = up > 0.96 && !at.behind;
      const vis = (inView ? smooth(h * 0.98, h * 0.74, at.y) * smooth(topLimit, topLimit + h * 0.14, at.y) : 0) * (1 - smooth(0.12, 0.24, u));
      card.style.opacity = vis.toFixed(3);
      card.style.transform = `translate3d(${(at.x + gap).toFixed(1)}px, ${(at.y - 12).toFixed(1)}px, 0) translateY(${((1 - Math.min(1, vis * 1.4)) * 18).toFixed(1)}px)`;
      card.style.setProperty('--gap', `${gap}px`);
      card.style.pointerEvents = vis > 0.5 ? 'auto' : 'none';
      if (s > L1 + ARC && Fa.z > markZ[i] - 2) now = i + 1;
    });
    if (now !== passed && count) { passed = now; count.textContent = String(Math.max(1, now)).padStart(2, '0'); }

    // once parked, the camera swings down from overhead to behind and beside the trailer, and the doors open
    const swing = smooth(0.25, 0.5, u);
    if (swing > 0) {
      trailer.updateMatrixWorld();
      const back = LOAD_X - BL / 2; // the doors, in the trailer's own frame
      const eyeAt = trailer.localToWorld(new THREE.Vector3(back - (phone ? 27 : 12.5), phone ? 5.2 : 3.4, phone ? 9 : 7.5));
      const lookAt = trailer.localToWorld(new THREE.Vector3(back + (phone ? 2.6 : 3.5), phone ? 2.1 : 1.9, phone ? 0.5 : -2.6));
      const k = swing * swing * (3 - 2 * swing);
      const target = new THREE.Vector3(tx, ty, tz).lerp(lookAt, k);
      camera.position.lerp(eyeAt, k);
      camera.up.lerp(new THREE.Vector3(0, 1, 0), k).normalize();
      camera.lookAt(target);
      // frame the open doors to one side, leaving room for the cards: left half on desktop, top on phones
      camera.setViewOffset(w, h, phone ? 0 : w * 0.24 * k, phone ? h * 0.13 * k : 0, w, h);
      camera.updateMatrixWorld();
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
    // keep the near plane just short of the truck: overhead the camera is up to 150 m away, and a fixed 0.5 m
    // near plane leaves phones (often a 16-bit depth buffer) unable to tell the chassis deck from the frame below it
    const near = Math.max(0.5, camera.position.distanceTo(trailer.getWorldPosition(nearAt)) - 24);
    if (Math.abs(near - camera.near) > 0.25) { camera.near = near; camera.far = near + 1200; camera.updateProjectionMatrix(); }
    openDoors(smooth(0.48, 0.63, u));
    if (u > 0.05 && !cargoAsked) loadCargo();
    cargo.visible = u > 0.3;

    // the small projects come out through the open doors, one after another, and settle into their grid
    mouth.getWorldPosition(boxAt);
    boxAt.project(camera);
    const bx = ((boxAt.x + 1) / 2) * w, by = ((1 - boxAt.y) / 2) * h;
    const lx = smallList?.offsetLeft ?? 0, ly = smallList?.offsetTop ?? 0;
    small.forEach((card, i) => {
      const t = smooth(0.64 + i * 0.035, 0.8 + i * 0.035, u);
      const cx = lx + card.offsetLeft + card.offsetWidth / 2, cy = ly + card.offsetTop + card.offsetHeight / 2;
      const e = ease(t);
      card.style.opacity = smooth(0, 0.3, t).toFixed(3);
      card.style.transform = `translate(${((bx - cx) * (1 - e)).toFixed(1)}px, ${((by - cy) * (1 - e)).toFixed(1)}px) scale(${lerp(0.15, 1, e).toFixed(3)}) rotate(${((1 - e) * (i % 2 ? 16 : -16)).toFixed(1)}deg)`;
      card.style.pointerEvents = t > 0.9 ? 'auto' : 'none';
    });
    if (smallHead) smallHead.style.opacity = smooth(0.68, 0.8, u).toFixed(3);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  resize();
  paint();
  void document.fonts?.ready.then(paint);

  let last = '';
  const update = (p: number, frame: SideFrame | null, motion: Services, u = 0) => {
    const key = `${p.toFixed(6)}|${u.toFixed(5)}|${frame ? `${frame.cx.toFixed(1)},${frame.cy.toFixed(1)},${frame.w.toFixed(1)}` : ''}|${Object.values(motion).map((n) => n.toFixed(2)).join(',')}`;
    if (!dirty && key === last) return;
    last = key;
    side = frame;
    svc = motion;
    place(p, u);
    renderer.render(scene, camera);
    dirty = false;
  };

  const dispose = () => {
    ro.disconnect(); theme.disconnect();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) {
        for (const t of Object.values(mat)) if (t instanceof THREE.Texture) t.dispose();
        mat.dispose();
      }
    });
    scene.environment?.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return { canvas: renderer.domElement, ready: Promise.all([modelLoaded, boxLoaded]).then(() => { paintBox(); }), update, dispose };
}
