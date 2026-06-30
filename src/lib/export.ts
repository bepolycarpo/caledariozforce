import type { Post } from "./posts";
import type { Equipment, EventTeam, EventTeamEquipment } from "./equipment";
import { statusLabel } from "./equipment";

function csvEscape(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadCsv(rows: (string | number | null | undefined)[][], filename: string) {
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPostsCsv(posts: Post[], filename: string) {
  const header = ["Data", "Hora", "Título", "Tipo", "Status", "Responsável", "Campanha", "Legenda", "Notas", "Última alteração por"];
  const rows = posts
    .slice()
    .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))
    .map((p) => [p.date, p.time?.slice(0, 5) ?? "", p.title, p.type, p.status, p.owner, p.campaign, p.caption, p.notes, p.updated_by]);
  downloadCsv([header, ...rows], filename);
}

export function exportEquipmentCsv(equipment: Equipment[], filename = "equipamentos") {
  const header = ["Número", "Nome", "Tipo", "Status", "Observações"];
  const rows = equipment
    .slice()
    .sort((a, b) => a.number.localeCompare(b.number, "pt-BR", { numeric: true }))
    .map((e) => [e.number, e.name, e.type, statusLabel(e.status), e.notes ?? ""]);
  downloadCsv([header, ...rows], filename);
}

export function printPosts() {
  window.print();
}

/** Imprime ficha de saída/devolução de uma equipe específica (handover). */
export function printTeamHandover(
  team: EventTeam,
  assignments: EventTeamEquipment[],
  equipmentById: Map<string, Equipment>,
  eventLabel: string,
  eventDate?: string,
) {
  const dateStr = eventDate ? new Date(eventDate + "T00:00:00").toLocaleDateString("pt-BR") : "—";
  const items = assignments
    .map((a) => ({ a, eq: equipmentById.get(a.equipment_id) }))
    .filter((x) => x.eq)
    .sort((a, b) => a.eq!.number.localeCompare(b.eq!.number, "pt-BR", { numeric: true }));

  const rowsHtml = items
    .map(({ a, eq }) => `
      <tr>
        <td>${a.returned ? "☑" : "☐"}</td>
        <td class="mono">#${eq!.number}</td>
        <td>${eq!.name}</td>
        <td>${eq!.type}</td>
        <td></td>
      </tr>`)
    .join("");

  const membersHtml = (team.members ?? []).length
    ? (team.members ?? []).map((m) => `<li>${m}</li>`).join("")
    : "<li><em>Nenhum participante cadastrado.</em></li>";

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ficha de Saída — ${team.team_name}</title>
<style>
  *{box-sizing:border-box} body{font-family:system-ui,sans-serif;color:#111;padding:24px;max-width:780px;margin:0 auto}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#555;margin:18px 0 6px}
  .meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;font-size:13px;border:1px solid #ddd;padding:10px;border-radius:6px}
  .meta b{color:#555;font-weight:600;margin-right:4px}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
  th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}
  th{background:#f5f5f5;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
  .mono{font-family:ui-monospace,monospace;font-size:12px}
  ul{margin:4px 0 0 18px;padding:0;font-size:13px}
  .sign{margin-top:30px;display:grid;grid-template-columns:1fr 1fr;gap:30px;font-size:12px}
  .sign div{border-top:1px solid #333;padding-top:4px;text-align:center}
  @media print{button{display:none}}
</style></head><body>
  <h1>Ficha de Saída de Equipamentos</h1>
  <div style="color:#666;font-size:12px;margin-bottom:10px">ZForces — emitida em ${new Date().toLocaleString("pt-BR")}</div>
  <div class="meta">
    <div><b>Evento:</b>${eventLabel}</div>
    <div><b>Data:</b>${dateStr}</div>
    <div><b>Equipe:</b>${team.team_name}</div>
    <div><b>Total de itens:</b>${items.length}</div>
  </div>
  <h2>Participantes</h2>
  <ul>${membersHtml}</ul>
  <h2>Equipamentos (${items.filter(i=>i.a.returned).length}/${items.length} devolvidos)</h2>
  <table><thead><tr><th>Dev.</th><th>Nº</th><th>Equipamento</th><th>Tipo</th><th>Observações</th></tr></thead>
  <tbody>${rowsHtml || `<tr><td colspan="5" style="text-align:center;color:#888;padding:14px">Nenhum equipamento atribuído.</td></tr>`}</tbody></table>
  ${team.notes ? `<h2>Observações da equipe</h2><div style="font-size:13px;white-space:pre-line;border:1px solid #ddd;padding:8px;border-radius:6px">${team.notes}</div>` : ""}
  <div class="sign"><div>Responsável pela saída</div><div>Responsável pela devolução</div></div>
  <div style="margin-top:18px;text-align:right"><button onclick="window.print()" style="padding:6px 14px;font-size:13px;cursor:pointer">Imprimir / Salvar PDF</button></div>
</body></html>`;

  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(html);
  w.document.close();
}

