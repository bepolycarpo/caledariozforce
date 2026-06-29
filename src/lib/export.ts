import type { Post } from "./posts";

function csvEscape(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportPostsCsv(posts: Post[], filename: string) {
  const header = ["Data", "Hora", "Título", "Tipo", "Status", "Responsável", "Campanha", "Legenda", "Notas", "Última alteração por"];
  const rows = posts
    .slice()
    .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))
    .map((p) => [p.date, p.time?.slice(0, 5) ?? "", p.title, p.type, p.status, p.owner, p.campaign, p.caption, p.notes, p.updated_by]);
  const csv = [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printPosts() {
  window.print();
}
