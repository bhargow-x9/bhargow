// Geometry shared by the drawing (Eyes.tsx) and the scroll camera (stage.ts).
// Eye numbers are pixels in bhargow-illustration.webp scaled to 2640x2204.
export type Side = 'L' | 'R';

/** Size of the drawn eye against its own curves and iris, to fit the eyes in the art. */
export const EYE_SCALE = 0.7;
export const EYES = {
  L: { at: [1266, 485], a: [-71, 16], b: [77, 14], top: -26, bottom: 36, skin: '#5f3d32' },
  R: { at: [1504, 487], a: [-66, 10], b: [79, 10], top: -27, bottom: 34, skin: '#8b5843' },
} as const;

/** The bar on the cover, in scene units. */
export const PILL = { y: 258, h: 176 };

const k = 1;
/** Where the illustration sits in the scene: zoomed so the bar frames the eyes and brows only. */
export const ART = { w: 2640, h: 2204, k, x: 400 - 1385 * k, y: 362 - 486 * k };

/** The pupil the camera flies into. */
export const TARGET = [ART.x + EYES.R.at[0] * k, ART.y + EYES.R.at[1] * k] as const;

/** Lid curves for an opening: 0 shut, 1 as illustrated, above 1 wider. */
export function eyeShape(side: Side, open: number) {
  const { a, b, top, bottom } = EYES[side];
  const cx = (a[0] + b[0]) / 2, mid = (a[1] + b[1]) / 2;
  const up1 = 2 * top - mid, low1 = 2 * bottom - mid;
  const up = low1 + (up1 - low1) * open;
  const low = low1 + Math.max(0, open - 1) * 40;
  const A = `${a[0]} ${a[1]}`, B = `${b[0]} ${b[1]}`;
  const n = (v: number) => v.toFixed(2);
  return {
    eye: `M${A}Q${cx} ${n(up)} ${B}Q${cx} ${n(low)} ${A}Z`,
    lash: `M${A}Q${cx} ${n(up + 5)} ${B}Q${cx + 8} ${n(up - 17)} ${A}Z`,
    shade: `M${A}Q${cx} ${n(up + 6)} ${B}`,
    lower: `M${a[0] + 12} ${a[1] + 5}Q${cx} ${n(low + 1)} ${B}`,
    crease: `M${a[0] - 4} ${a[1] - 16}Q${cx} ${n(up - 44)} ${b[0] + 8} ${b[1] - 10}`,
    lid: open < 1 ? `M${A}Q${cx} ${n(up1 - 14)} ${B}Q${cx} ${n(up)} ${A}Z` : 'M0 0',
  };
}
