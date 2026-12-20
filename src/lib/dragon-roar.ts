import { soundsEnabled } from "@/lib/sound-settings";
// Sons do chat/gamificação sintetizados via WebAudio (sem asset).
// Paleta amável, discreta e não-agressiva.
// - playSoftSend: mensagem ENVIADA — "tap" suave e claro.
// - playMessageReceived: mensagem RECEBIDA — "ronronar" de dragão grave e abafado.
// - playQuestComplete: quest resgatada — arpejo curto e alegre.
// - playXpSparkle: micro brilho pontual para eventos leves de XP.

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!soundsEnabled()) return null; // interruptor geral de sons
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

// Nota sinoidal com envelope suave (ADSR curto). Base de todos os sons amáveis.
function tone(
  ac: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gain = 0.18,
  type: OscillatorType = "sine",
) {
  const t0 = ac.currentTime + startOffset;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

// ENVIO — clique-sino curto, agudo médio, chama atenção sem incomodar.
export function playSoftSend(volume = 0.16) {
  const ac = getCtx();
  if (!ac) return;
  // Nota única + harmônico leve pra dar corpo. Curto (~180ms).
  tone(ac, 1180, 0, 0.14, volume, "sine");
  tone(ac, 1770, 0.005, 0.10, volume * 0.35, "sine");
}

// RECEBIDO — "ronronar" de dragão: um rosnado grave, curto e abafado,
// com um sopro leve no fim. Tem cara de dragão sem assustar ninguém.
export function playMessageReceived(volume = 0.22) {
  const ac = getCtx();
  if (!ac) return;
  const t0 = ac.currentTime;
  const dur = 0.55;

  const master = ac.createGain();
  master.gain.setValueAtTime(0, t0);
  master.gain.linearRampToValueAtTime(volume, t0 + 0.08);
  master.gain.setValueAtTime(volume, t0 + 0.25);
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  master.connect(ac.destination);

  // Filtro passa-baixa tira a aspereza: fica um ronco abafado, não um rugido.
  const lowpass = ac.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.setValueAtTime(420, t0);
  lowpass.Q.value = 0.8;
  lowpass.connect(master);

  // Voz grave que desce um pouco, como um "hmmm" de dragão.
  const voice = ac.createOscillator();
  voice.type = "sawtooth";
  voice.frequency.setValueAtTime(105, t0);
  voice.frequency.exponentialRampToValueAtTime(78, t0 + dur);

  // Vibração rápida no volume = textura de ronronar.
  const purr = ac.createGain();
  purr.gain.value = 0.6;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 24;
  const lfoDepth = ac.createGain();
  lfoDepth.gain.value = 0.4;
  lfo.connect(lfoDepth).connect(purr.gain);
  voice.connect(purr).connect(lowpass);

  // Sopro curto de fumaça no final.
  const len = Math.floor(ac.sampleRate * 0.3);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const breath = ac.createBufferSource();
  breath.buffer = buf;
  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900;
  band.Q.value = 0.7;
  const breathGain = ac.createGain();
  breathGain.gain.setValueAtTime(0, t0 + 0.25);
  breathGain.gain.linearRampToValueAtTime(volume * 0.35, t0 + 0.32);
  breathGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
  breath.connect(band).connect(breathGain).connect(ac.destination);

  voice.start(t0);
  lfo.start(t0);
  breath.start(t0 + 0.25);
  voice.stop(t0 + dur + 0.05);
  lfo.stop(t0 + dur + 0.05);
  breath.stop(t0 + 0.6);
}

/** Nome antigo, mantido para imports existentes. */
export const playDragonRoar = playMessageReceived;

// QUEST — arpejo curto (C-E-G-C) ascendente, celebração discreta.
export function playQuestComplete(volume = 0.18) {
  const ac = getCtx();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(ac, f, i * 0.07, 0.28, volume, "sine"));
  // Brilho harmônico no final
  tone(ac, 2093.0, 0.28, 0.35, volume * 0.3, "sine");
}

// XP — micro-sparkle: duas notinhas rápidas, praticamente subliminares.
export function playXpSparkle(volume = 0.12) {
  const ac = getCtx();
  if (!ac) return;
  tone(ac, 1568.0, 0, 0.09, volume, "sine");
  tone(ac, 2093.0, 0.05, 0.09, volume * 0.7, "sine");
}
