/**
 * Interruptor geral de sons do app (sino, chime de postagem, som de mensagem).
 * Preferência deste aparelho, guardada no navegador. Padrão: ligado.
 */
const KEY = "zforce:sounds";
const listeners = new Set<(on: boolean) => void>();

export function soundsEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundsEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* navegador sem armazenamento: vale só nesta sessão */
  }
  listeners.forEach((fn) => fn(on));
}

export function onSoundsChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
