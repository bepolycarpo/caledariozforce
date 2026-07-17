/**
 * Helpers de armazenamento do rascunho do PostDialog.
 * Extraídos na Onda 2.5 — a chave, o formato serializado e a decisão de quando
 * salvar/limpar continuam idênticos ao comportamento anterior.
 */

export const POST_DRAFT_KEY = "zforces:post-draft";

export function loadPostDraft(): unknown | null {
  try {
    const raw = localStorage.getItem(POST_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function savePostDraft(value: unknown): void {
  try {
    localStorage.setItem(POST_DRAFT_KEY, JSON.stringify(value));
  } catch { /* noop */ }
}

export function clearPostDraft(): void {
  try {
    localStorage.removeItem(POST_DRAFT_KEY);
  } catch { /* noop */ }
}
