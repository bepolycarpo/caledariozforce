import { soundsEnabled } from "@/lib/sound-settings";
// Sino curto (uma badalada) via WebAudio — sem asset externo, sem API.
let ctx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!soundsEnabled()) return null; // interruptor geral de sons
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// Uma badalada de sino: fundamental + parciais inarmônicas, envelope de decay longo.
export function playBellChime(volume = 0.35) {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const dur = 2.2;

  const master = ac.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.005);
  master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  master.connect(ac.destination);

  // Compressor leve pra "corpo"
  const comp = ac.createBiquadFilter();
  comp.type = "highpass";
  comp.frequency.value = 180;
  comp.connect(master);

  // Parciais tipicas de bell (ratios do sino de bronze)
  const partials: { ratio: number; gain: number; decay: number }[] = [
    { ratio: 1.0, gain: 1.0, decay: 2.0 },   // fundamental
    { ratio: 2.0, gain: 0.55, decay: 1.6 },  // octave
    { ratio: 2.4, gain: 0.35, decay: 1.2 },  // minor third-ish (bell character)
    { ratio: 3.0, gain: 0.28, decay: 1.0 },
    { ratio: 4.5, gain: 0.18, decay: 0.7 },
    { ratio: 5.8, gain: 0.12, decay: 0.55 },
  ];
  const base = 880; // A5 — sino cristalino

  partials.forEach((p) => {
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = base * p.ratio;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(p.gain, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(g).connect(comp);
    osc.start(now);
    osc.stop(now + p.decay + 0.05);
  });

  // Click inicial pra dar "attack" da badalada
  const noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
  const noise = ac.createBufferSource();
  noise.buffer = noiseBuf;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2500;
  const ng = ac.createGain();
  ng.gain.value = 0.25;
  noise.connect(hp).connect(ng).connect(master);
  noise.start(now);
  noise.stop(now + 0.06);
}

/**
 * Ping curto de notificação — duas notas suaves ascendentes (C6 → E6),
 * bem diferente do sino grave das missões.
 */
export function playNotificationPing(volume = 0.28) {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;

  const master = ac.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.005);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
  master.connect(ac.destination);

  // Duas notas curtas em sequência (arpejo suave)
  const notes: { freq: number; start: number; dur: number }[] = [
    { freq: 1046.5, start: 0.0,  dur: 0.35 },  // C6
    { freq: 1318.5, start: 0.12, dur: 0.55 },  // E6
  ];

  notes.forEach((n) => {
    const t0 = now + n.start;
    // Oscilador principal
    const osc = ac.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = n.freq;
    // Harmônico sutil pra brilho
    const osc2 = ac.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = n.freq * 2;

    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(1, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);

    const g2 = ac.createGain();
    g2.gain.value = 0.25;

    osc.connect(g).connect(master);
    osc2.connect(g2).connect(g);

    osc.start(t0);
    osc2.start(t0);
    osc.stop(t0 + n.dur + 0.02);
    osc2.stop(t0 + n.dur + 0.02);
  });
}

