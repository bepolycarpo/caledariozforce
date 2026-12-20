/**
 * Lixeira de postagens: usa a cópia que o banco já guarda no histórico
 * (`post_history`, action = "delete") a cada exclusão. Nada é apagado de vez
 * aqui; restaurar recria a postagem com o mesmo id e os mesmos dados.
 */

export const TRASH_DAYS = 30;

/** Colunas de `posts` que podem voltar na restauração. */
const RESTORABLE = new Set([
  "id", "title", "date", "time", "type", "status", "owner", "caption", "campaign", "priority", "notes",
  "platforms", "drive_url", "drive_links", "cover_url", "script_id", "podcast_id", "podcast_stage",
  "completed", "completed_at", "completed_by", "completed_by_id", "is_blocked", "blocked_reason",
  "unblock_expected_at", "next_action", "birthday_user_ids", "is_system_generated", "google_event_id",
  "created_at", "created_by", "updated_by",
]);

/**
 * Monta a linha para reinserir: só colunas que existem hoje, e sem as marcas
 * de "lembrete/push já enviado", para os avisos voltarem a funcionar.
 */
export function restoreRow(snapshot: Record<string, unknown>, restoredBy: string): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snapshot)) if (RESTORABLE.has(k)) row[k] = v;
  row.updated_by = restoredBy;
  return row;
}

export function daysLeft(deletedAtIso: string, now: Date = new Date()): number {
  const elapsed = (now.getTime() - Date.parse(deletedAtIso)) / 86_400_000;
  return Math.max(0, Math.ceil(TRASH_DAYS - elapsed));
}
