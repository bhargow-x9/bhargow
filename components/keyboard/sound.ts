// Keycap sounds, synthesised with Web Audio: no audio files to download.
// Browsers only allow sound after the visitor clicks or types, so the context starts on the first gesture.
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function unlockKeySound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.05), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
  } catch {
    ctx = null; // no Web Audio: stay silent
  }
}

/** Press: a short low "thock" with a click on top. Release: a lighter tick. */
export function keySound(pressed: boolean) {
  if (!ctx || !noise || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.value = 0.35;
  out.connect(ctx.destination);

  const click = ctx.createBufferSource();
  click.buffer = noise;
  click.playbackRate.value = pressed ? 1 : 1.5;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = pressed ? 2300 : 3800;
  band.Q.value = 0.8;
  const level = ctx.createGain();
  level.gain.value = pressed ? 1 : 0.55;
  click.connect(band).connect(level).connect(out);
  click.start(t);

  if (pressed) {
    const body = ctx.createOscillator();
    body.frequency.setValueAtTime(190, t);
    body.frequency.exponentialRampToValueAtTime(70, t + 0.06);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.7, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    body.connect(env).connect(out);
    body.start(t);
    body.stop(t + 0.1);
  }
}
