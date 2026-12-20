import type { DailyItem } from "@/lib/daily";
import { KIND_META, STATUS_META, deriveStatus, cardMeta } from "@/lib/daily";
import { localDateISO } from "@/lib/task-core";

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v).replace(/"/g, '""');
  return /[",\n;]/.test(s) ? `"${s}"` : s;
}

export function exportDailyItemsToCSV(items: DailyItem[]): void {
  const header = ["Tipo", "Título", "Data", "Responsável", "Progresso (%)", "Status", "Detalhes", "Observações", "Atualizado em"];
  const rows = items.map((it) => [
    KIND_META[it.kind].label,
    it.title,
    it.date,
    it.responsible ?? "",
    it.progress,
    STATUS_META[deriveStatus(it)].label,
    cardMeta(it).join(" · "),
    (it.notes ?? "").replace(/\r?\n/g, " ⏎ "),
    it.updated_at,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n");
  // BOM helps Excel PT-BR
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dia-a-dia-zforce-${localDateISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
