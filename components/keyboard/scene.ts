// Adapted from Naresh Khatri's 3d-portfolio (MIT): https://github.com/Naresh-Khatri/3d-portfolio
// Kept: the keycap grid, case and pressed states. Dropped: 3D labels, counter, bongo cat, scroll choreography.
import { createKeyWell } from './key-well';
import {
  createDocument, createMaterial, newId,
  type ChibiDocument, type ChibiMaterial, type ChibiNode, type Vec3,
} from '@chibi3d/runtime/schema';
import type { KeySkill } from '@/lib/content';

export type KeyboardKey = {
  skill: KeySkill;
  nodeId: string;
  materialId: string;
  logoId: string;
  row: number;
  pressedStateId: string;
};

/* The site's palette on the keyboard: a dark case, and one keycap colour per row (cream, blush, ink),
   with logos printed in a colour that reads on each. glow lights a pressed key. */
export type Theme = 'light' | 'dark';
export const PALETTE = {
  light: { case: '#33262b', plate: '#2c0808', caps: ['#fdf5ec', '#a61313', '#691313'], logos: ['#33262b', '#ffffff', '#fdf5ec'], glow: '#8d1010' },
  dark: { case: '#1c0505', plate: '#0d0202', caps: ['#fbe6e2', '#af0000', '#390a0a'], logos: ['#2c0808', '#ffffff', '#b60000'], glow: '#a70000' },
} as const;

// Geometry contract of public/keyboard/keycaps.glb, in key-width units.
const KIT = {
  pitch: 1.04468, keyY: 1.21117, keyHeight: 0.7629, logoY: 0.13985,
  keyTop: 0.13102987408638,
  cutX: 3.189, cutZ: 2.053, halfW: 3.67448, halfD: 2.57744,
};

export const KEYBOARD_MODEL_URL = '/keyboard/keycaps.glb';
// The reference's resting angle in its skills section: tipped slightly toward the viewer.
const TILT: Vec3 = [0.119863065, 0.007200782, 0.119863065];

export function createKeyboardScene(skills: readonly KeySkill[], theme: Theme, columns = 6) {
  if (!skills.length || skills.length > 96) throw new RangeError('Choose between 1 and 96 keyboard skills');
  if (new Set(skills.map((s) => s.name)).size !== skills.length) throw new Error('Keyboard skill names must be unique');
  const cols = Math.min(columns, skills.length);
  const rows = Math.ceil(skills.length / cols);
  const doc: ChibiDocument = createDocument('Skills keyboard');
  doc.root = [];
  doc.nodes = {};
  doc.materials = {};
  doc.environment = {
    ...doc.environment, preset: 'product', shadows: true, softShadows: true,
    exposure: 0.84, toneMapping: 'linear', ao: false, bloom: false, contactShadows: false, vignette: false,
  };
  doc.camera = { position: [-9, 9.6, 9], target: [0, 0.6, 0], fov: 36, parallax: 0 };
  doc.editor.grid = false;
  const assetId = newId('as');
  doc.assets[assetId] = { id: assetId, kind: 'glb', name: 'keycaps.glb', hash: '0101f5f6f7ac426e0cca9bdbc1c96a752b06b03d9d24d3553209a44b028f3b8e', size: 204284 };

  const add = (node: ChibiNode, parent?: string) => {
    doc.nodes[node.id] = node;
    (parent ? doc.nodes[parent].children : doc.root).push(node.id);
    return node.id;
  };
  const transform = (position: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1], rotation: Vec3 = [0, 0, 0]) => ({ position, rotation, scale });
  const group = (name: string, parent?: string, position?: Vec3, scale?: Vec3) => add({
    id: newId('nd'), name, type: 'group', visible: true, transform: transform(position, scale), children: [],
  }, parent);
  const material = (name: string, patch: Partial<ChibiMaterial>) => {
    const id = newId('mt'); doc.materials[id] = { ...createMaterial(id, name), ...patch }; return id;
  };
  for (const [name, position, intensity, castShadow] of [
    ['Key light', [-6, 8, -3], 2.8, true], ['Fill', [4, 6, 6], 0.12, false],
  ] as const) add({ id: newId('nd'), name, type: 'light', visible: true, children: [],
    transform: transform([...position]), light: { kind: 'directional', color: '#ffffff', intensity, castShadow } });

  const boardId = group('Keyboard placement', undefined, doc.camera.target);
  doc.nodes[boardId].transform.rotation = TILT;
  doc.nodes[boardId].transform.scale = [1.4, 1.4, 1.4];
  const innerX = KIT.cutX + (cols - 6) * KIT.pitch / 2;
  const innerZ = KIT.cutZ + (rows - 4) * KIT.pitch / 2;
  const span = innerX + innerZ + KIT.halfW - KIT.cutX + KIT.halfD - KIT.cutZ;
  const fit = Math.min(1.2, (KIT.halfW + KIT.halfD) / span);
  const keyboardCenterY = (KIT.keyY + KIT.keyTop) / 2;
  const layout = group('Keyboard layout', boardId, [0, -keyboardCenterY * fit, 0], [fit, fit, fit]);
  const caseMaterial = material('Case', { color: PALETTE[theme].case, roughness: 0.64 });
  const outerX = innerX + KIT.halfW - KIT.cutX;
  const outerZ = innerZ + KIT.halfD - KIT.cutZ;
  const well = createKeyWell(outerX, outerZ, (cols - 1) * KIT.pitch + 1, (rows - 1) * KIT.pitch + 1);
  const plateMaterial = material('Recessed switch plate', { color: PALETTE[theme].plate, roughness: 0.82 });
  for (const [name, geometry, materialId, x] of [
    ['Case left edge', well.edge, caseMaterial, 0],
    ['Case top rim', well.shelf, caseMaterial, well.shelfCenter],
    ['Case body', well.body, caseMaterial, 0],
    ['Recessed switch plate', well.plate, plateMaterial, 0],
  ] as const) {
    add({
      id: newId('nd'), name, type: 'mesh', geometry, materialId,
      visible: true, castShadow: true, receiveShadow: true, children: [], transform: transform([x, 0, 0]),
    }, layout);
  }

  const keys = skills.map((skill, index): KeyboardKey => {
    const slot = group(`Slot ${skill.name}`, layout, [
      (index % cols - (cols - 1) / 2) * KIT.pitch, KIT.keyY,
      (Math.floor(index / cols) - (rows - 1) / 2) * KIT.pitch,
    ]);
    const motion = group(`Motion ${skill.name}`, slot);
    const row = Math.floor(index / cols) % 3;
    const materialId = material(`Key ${skill.name}`, { color: PALETTE[theme].caps[row], roughness: 0.34, clearcoat: 0.12, clearcoatRoughness: 0.38 });
    const nodeId = add({
      id: newId('nd'), name: skill.name, type: 'model', assetId, path: '0', materialId,
      visible: true, castShadow: true, receiveShadow: true, children: [], transform: transform(),
    }, motion);
    const iconId = newId('as');
    doc.assets[iconId] = { id: iconId, kind: 'texture', name: skill.icon, hash: `icon-${skill.name}`, size: 0 };
    const logoMaterial = material(`Logo ${skill.name}`, {
      color: PALETTE[theme].logos[row], roughness: 0.6, transparent: true,
      maps: { map: iconId, normalMap: null, roughnessMap: null },
    });
    add({ id: newId('nd'), name: `Logo ${skill.name}`, type: 'mesh', materialId: logoMaterial,
      geometry: { kind: 'plane', params: { width: 0.52, height: 0.52 } },
      transform: transform([0, KIT.logoY, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]),
      visible: true, castShadow: false, receiveShadow: true, children: [] }, nodeId);
    const pressedStateId = newId('st');
    doc.states[pressedStateId] = { id: pressedStateId, nodeId, name: 'Pressed', overrides: {
      [nodeId]: { 'transform.position': [0, -KIT.keyHeight * 0.6, 0] },
    } };
    return { skill, nodeId, materialId, logoId: logoMaterial, row, pressedStateId };
  });

  return { document: doc, keys, columns: cols, caseMaterial, plateMaterial, pointerTargets: keys.map((k) => k.nodeId) };
}

/** Material colours for a theme, to repaint a mounted keyboard without reloading it. */
export function themePaint(scene: ReturnType<typeof createKeyboardScene>, theme: Theme): [string, { color: string }][] {
  const p = PALETTE[theme];
  return [
    [scene.caseMaterial, { color: p.case }],
    [scene.plateMaterial, { color: p.plate }],
    ...scene.keys.flatMap((k): [string, { color: string }][] => [[k.materialId, { color: p.caps[k.row] }], [k.logoId, { color: p.logos[k.row] }]]),
  ];
}

export const resolveKeyboardAsset = async (asset: ChibiDocument['assets'][string]): Promise<string> =>
  asset.name === 'keycaps.glb' ? KEYBOARD_MODEL_URL : asset.name;
