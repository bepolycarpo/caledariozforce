// Sons do chat/gamificação sintetizados via WebAudio (sem asset).
// Paleta amável, discreta e não-agressiva.
// - playSoftSend: mensagem ENVIADA — "tap" suave e claro.
// - playDragonRoar: mensagem RECEBIDA — sininho curto de duas notas ascendentes.
//   (nome mantido por compatibilidade de import; o som já não é mais de dragão)
// - playQuestComplete: quest resgatada — arpejo curto e alegre.
// - playXpSparkle: micro brilho pontual para eventos leves de XP.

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

// RECEBIDO — dois sininhos ascendentes, distintos do envio, amigáveis.
// Nome mantido para não quebrar imports existentes.
export function playDragonRoar(volume = 0.22) {
  const ac = getCtx();
  if (!ac) return;
  // C6 → E6 (mi maior alegre), com harmônico suave.
  tone(ac, 1046.5, 0.00, 0.22, volume, "sine");
  tone(ac, 2093.0, 0.005, 0.18, volume * 0.28, "sine");
  tone(ac, 1318.5, 0.12, 0.28, volume, "sine");
  tone(ac, 2637.0, 0.125, 0.20, volume * 0.25, "sine");
}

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
