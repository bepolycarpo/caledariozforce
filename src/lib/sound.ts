import { soundsEnabled } from "@/lib/sound-settings";
import { createLogger } from "@/lib/logger";

const log = createLogger("sound");
// Tocador de "ding" leve usando WebAudio — sem precisar de arquivo de áudio.
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!soundsEnabled()) return null; // interruptor geral de sons
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function beep(freq: number, startOffset: number, duration: number, gain = 0.18) {
  const audio = getCtx();
  if (!audio) return;
  const t0 = audio.currentTime + startOffset;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playNewPostChime() {
  try {
    beep(880, 0, 0.18);
    beep(1320, 0.12, 0.22);
  } catch (e) {
    log.warn("falha ao tocar alerta sonoro", e);
  }
}
