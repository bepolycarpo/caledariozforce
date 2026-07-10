// Sons do chat sintetizados via WebAudio (sem API, sem asset).
// - playDragonRoar: sopro/rugido de dragão para mensagens RECEBIDAS.
// - playSoftSend: "swoosh" curto e discreto para mensagens ENVIADAS.


let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function playDragonRoar(volume = 0.5) {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const dur = 1.1;

  // Master
  const master = ac.createGain();
  master.gain.value = 0;
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.06);
  master.gain.linearRampToValueAtTime(volume * 0.9, now + dur * 0.6);
  master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  master.connect(ac.destination);

  // Distorção (curva soft-clip) pra dar "growl"
  const shaper = ac.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1024) * 2 - 1;
    curve[i] = ((3 + 8) * x) / (Math.PI + 8 * Math.abs(x));
  }
  shaper.curve = curve;
  shaper.oversample = "4x";
  shaper.connect(master);

  // LFO grave pra vibrato do rugido
  const lfo = ac.createOscillator();
  lfo.frequency.value = 22;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 18;
  lfo.connect(lfoGain);
  lfo.start(now);
  lfo.stop(now + dur);

  // Osciladores graves — sweep descendente
  const freqs = [70, 105, 52];
  const types: OscillatorType[] = ["sawtooth", "square", "triangle"];
  freqs.forEach((f, i) => {
    const osc = ac.createOscillator();
    osc.type = types[i];
    osc.frequency.setValueAtTime(f * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + dur * 0.9);
    lfoGain.connect(osc.frequency);
    const g = ac.createGain();
    g.gain.value = 0.35 / (i + 1);
    osc.connect(g).connect(shaper);
    osc.start(now);
    osc.stop(now + dur);
  });

  // Ruído (fôlego rasgado)
  const noiseBuf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
  const noise = ac.createBufferSource();
  noise.buffer = noiseBuf;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1200, now);
  bp.frequency.exponentialRampToValueAtTime(400, now + dur);
  bp.Q.value = 0.8;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0, now);
  ng.gain.linearRampToValueAtTime(0.25, now + 0.08);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  noise.connect(bp).connect(ng).connect(master);
  noise.start(now);
  noise.stop(now + dur);

  // Lowpass no master pra soar mais "peitoral"
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1800;
  master.disconnect();
  master.connect(lp).connect(ac.destination);
}

// "Swoosh" suave para mensagem enviada — curto, agudo-para-médio, discreto.
export function playSoftSend(volume = 0.18) {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const dur = 0.22;

  const master = ac.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  master.connect(ac.destination);

  // Ruído filtrado (swoosh)
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 6;
  bp.frequency.setValueAtTime(2600, now);
  bp.frequency.exponentialRampToValueAtTime(900, now + dur);
  src.connect(bp).connect(master);
  src.start(now);
  src.stop(now + dur);

  // Bip senoidal quase inaudível pra dar corpo
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + dur);
  const og = ac.createGain();
  og.gain.setValueAtTime(0, now);
  og.gain.linearRampToValueAtTime(volume * 0.35, now + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(og).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur);
}
