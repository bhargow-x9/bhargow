import { ART, EYE_SCALE, EYES, PILL, eyeShape, type Side } from '@/lib/eyes';

const STAR = 'M0-1Q.1-.1 1 0Q.1.1 0 1Q-.1.1-1 0Q-.1-.1 0-1Z';

// Iris fibres in three browns. Rounded so server and browser print the same numbers.
const FIBRES = ['#8a5227', '#b87a3c', '#3c1f0e'].map((stroke, tone) => {
  let d = '';
  for (let i = tone; i < 150; i += 3) {
    const t = (i / 150) * Math.PI * 2;
    const from = 13.5 + (i % 4) * 0.8, to = 24 + ((i * 7) % 8);
    d += `M${(Math.cos(t) * from).toFixed(2)} ${(Math.sin(t) * from).toFixed(2)}L${(Math.cos(t) * to).toFixed(2)} ${(Math.sin(t) * to).toFixed(2)}`;
  }
  return { stroke, d };
});

// Drawn over the illustration in its own pixel space, so the eyes can blink,
// follow the cursor and stay sharp however far the camera flies in.
function Eye({ side }: { side: Side }) {
  const [x, y] = EYES[side].at;
  const s = eyeShape(side, 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${EYE_SCALE})`} data-side={side}>
      <clipPath id={`lids-${side}`}><path data-eye d={s.eye} /></clipPath>
      <ellipse data-patch cx="6" cy="-14" rx="128" ry="76" fill={`url(#skin-${side})`} opacity="0" />
      <path data-crease d={s.crease} fill="none" stroke="#4f2512" strokeWidth="4" strokeLinecap="round" opacity="0" />
      <path data-lid d={s.lid} fill={EYES[side].skin} />
      <g clipPath={`url(#lids-${side})`}>
        <rect x="-110" y="-90" width="220" height="180" fill="url(#sclera)" />
        <g data-iris>
          <circle r="34" fill="url(#iris)" />
          {FIBRES.map((f) => <path key={f.stroke} d={f.d} stroke={f.stroke} strokeWidth=".55" opacity=".8" />)}
          <path id={`ring-${side}`} d="M0-21.5A21.5 21.5 0 1 1-.01-21.5" fill="none" />
          <text fontFamily="Menlo, Consolas, monospace" fontSize="3.5" fontWeight="700" fill="#ffe3bd" opacity=".9">
            <textPath href={`#ring-${side}`}>{'while (curious) { ask(); build(); test(); }  //  bhargow'}</textPath>
          </text>
          <circle r="33" fill="none" stroke="#160a05" strokeWidth="3.4" />
          <circle data-pupil r="13" fill="var(--pupil)" />
          <path data-star d={STAR} transform="scale(9)" fill="#fff" />
          <ellipse cx="-14" cy="-14" rx="5" ry="3.6" fill="#fff" opacity=".85" />
        </g>
        <path data-shade d={s.shade} fill="none" stroke="#1c0e0a" strokeWidth="18" opacity=".3" />
      </g>
      <path data-lower d={s.lower} fill="none" stroke="#4a2414" strokeWidth="3" strokeLinecap="round" />
      <path data-lash d={s.lash} fill="#1c0e0a" stroke="#1c0e0a" strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  );
}

export default function Eyes() {
  return (
    <svg className="eyes" aria-hidden="true">
      <defs>
        <linearGradient id="pill-fill"><stop stopColor="var(--pill1)" /><stop offset="1" stopColor="var(--pill2)" /></linearGradient>
        <clipPath id="pill"><rect data-pill y={PILL.y} height={PILL.h} rx={PILL.h / 2} /></clipPath>
        <radialGradient id="iris"><stop offset=".35" stopColor="#2a140a" /><stop offset=".62" stopColor="#7a4520" /><stop offset=".85" stopColor="#5a3016" /><stop offset="1" stopColor="#1e0e06" /></radialGradient>
        <radialGradient id="sclera"><stop offset=".3" stopColor="#f6ece4" /><stop offset="1" stopColor="#b3958a" /></radialGradient>
        {(['L', 'R'] as const).map((side) => (
          <radialGradient key={side} id={`skin-${side}`}><stop offset=".55" stopColor={EYES[side].skin} /><stop offset="1" stopColor={EYES[side].skin} stopOpacity="0" /></radialGradient>
        ))}
      </defs>
      <g clipPath="url(#pill)">
        <rect data-pill y={PILL.y} height={PILL.h} fill="url(#pill-fill)" />
        <g transform={`translate(${ART.x} ${ART.y}) scale(${ART.k})`}>
          <image data-art href="/img/bhargow-illustration.webp" width={ART.w} height={ART.h} />
          <Eye side="L" />
          <Eye side="R" />
        </g>
      </g>
    </svg>
  );
}
