/**
 * Alerta de missões ao entrar no calendário.
 *
 * Mostra as missões da pessoa (responsável, colaboradora ou quem criou uma
 * missão sem responsável) com prazo até hoje e ainda não concluídas.
 * Para concluir pelo alerta, a pessoa marca e assina com o próprio nome.
 */

export interface AlertMission {
  id: string;
  title: string;
  due_date: string | null;
  status: string;
  owner_id: string | null;
  created_by: string | null;
  collaborator_ids: string[] | null;
}

export function isMine(m: AlertMission, userId: string): boolean {
  if (m.owner_id === userId) return true;
  if (m.collaborator_ids?.includes(userId)) return true;
  return !m.owner_id && m.created_by === userId;
}

/** Missões que precisam de atenção hoje, das mais atrasadas para as de hoje. */
export function missionsToAlert<T extends AlertMission>(missions: T[], userId: string, todayIso: string): T[] {
  return missions
    .filter((m) => m.due_date && m.due_date <= todayIso && m.status !== "done" && m.status !== "canceled" && isMine(m, userId))
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
}

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * A assinatura vale se bater com o nome do perfil: inteiro ou só o primeiro
 * nome, sem diferença de maiúsculas e acentos ("bê" = "Bê" = "be").
 */
export function signatureMatches(typed: string, names: Array<string | null | undefined>): boolean {
  const t = normalize(typed);
  if (t.length < 1) return false;
  for (const n of names) {
    if (!n) continue;
    const full = normalize(n);
    if (!full) continue;
    if (t === full || t === full.split(" ")[0]) return true;
  }
  return false;
}

export function daysLate(dueIso: string, todayIso: string): number {
  const [y1, m1, d1] = dueIso.split("-").map(Number);
  const [y2, m2, d2] = todayIso.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}
