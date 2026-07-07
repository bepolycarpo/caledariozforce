import type { DailyItem } from "@/lib/daily";
import { KIND_META, type ProductionData, type ScriptData, type RecordingDayData, type ProductionEquipItem } from "@/lib/daily";

function esc(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(iso: string): string {
  try { return new Date(iso + "T00:00:00").toLocaleDateString("pt-BR"); } catch { return iso; }
}

function checklistBlock(title: string, items: ProductionEquipItem[]): string {
  if (!Array.isArray(items) || items.length === 0) return "";
  const rows = items.map((it) => `
    <li class="row">
      <span class="box ${it.checked ? "chk" : ""}">${it.checked ? "✓" : ""}</span>
      <span class="lbl ${it.checked ? "done" : ""}">${esc(it.label)}</span>
      ${it.detail ? `<span class="detail">— ${esc(it.detail)}</span>` : ""}
    </li>`).join("");
  const done = items.filter((i) => i.checked).length;
  return `
    <section class="group">
      <h3>${esc(title)} <span class="count">${done}/${items.length}</span></h3>
      <ul>${rows}</ul>
    </section>`;
}

function renderProduction(d: ProductionData): string {
  return [
    d.usage ? `<p><b>Utilização:</b> ${esc(d.usage)}</p>` : "",
    checklistBlock("Câmeras", d.cameras ?? []),
    checklistBlock("Áudio", d.audio ?? []),
    checklistBlock("Estabilização", d.stabilization ?? []),
    checklistBlock("Iluminação", d.lighting ?? []),
    checklistBlock("Energia", d.energy ?? []),
    checklistBlock("Configuração de gravação", d.config ?? []),
    checklistBlock("Finalização", d.finalization ?? []),
    checklistBlock("Outros equipamentos", d.extra_equipment ?? []),
    (d.linked_equipment_ids && d.linked_equipment_ids.length > 0)
      ? `<section class="group"><h3>Equipamentos cadastrados vinculados</h3><p>${d.linked_equipment_ids.length} item(s) vinculado(s) do acervo.</p></section>`
      : "",
  ].join("");
}

function renderScript(d: ScriptData): string {
  return [
    d.estimated_duration_min ? `<p><b>Duração estimada:</b> ${esc(d.estimated_duration_min)} min</p>` : "",
    d.script_text ? `<section class="group"><h3>Roteiro</h3><pre class="script">${esc(d.script_text)}</pre></section>` : "",
    checklistBlock("Checklist", d.checklist ?? []),
    (d.actor_ids && d.actor_ids.length > 0)
      ? `<section class="group"><h3>Atores</h3><p>${d.actor_ids.length} pessoa(s) convidada(s).</p></section>`
      : "",
  ].join("");
}

function renderRecordingDay(d: RecordingDayData): string {
  const meta = [
    d.location ? `<b>Local:</b> ${esc(d.location)}` : "",
    d.start_time ? `<b>Início:</b> ${esc(d.start_time)}` : "",
    d.end_time ? `<b>Fim:</b> ${esc(d.end_time)}` : "",
  ].filter(Boolean).join(" · ");
  const videos = (d.videos ?? []).map((v) => `
    <li class="row">
      <span class="box ${v.done ? "chk" : ""}">${v.done ? "✓" : ""}</span>
      <span class="lbl ${v.done ? "done" : ""}">${esc(v.name || "(sem nome)")}</span>
      ${v.estimated_duration_min ? `<span class="detail">— ${esc(v.estimated_duration_min)} min</span>` : ""}
    </li>`).join("");
  const done = (d.videos ?? []).filter((v) => v.done).length;
  return [
    meta ? `<p>${meta}</p>` : "",
    videos
      ? `<section class="group"><h3>Vídeos a gravar <span class="count">${done}/${d.videos.length}</span></h3><ul>${videos}</ul></section>`
      : "",
  ].join("");
}

function renderBody(item: DailyItem): string {
  if (item.kind === "production") return renderProduction(item.data as unknown as ProductionData);
  if (item.kind === "script") return renderScript(item.data as unknown as ScriptData);
  return renderRecordingDay(item.data as unknown as RecordingDayData);
}

export function printDailyItem(item: DailyItem) {
  const meta = KIND_META[item.kind];
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(item.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; margin: 32px; }
  header { border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
  .kind { text-transform: uppercase; letter-spacing: 0.08em; font-size: 11px; color: #666; }
  h1 { font-size: 22px; margin: 4px 0 6px; }
  .sub { color: #444; font-size: 13px; }
  .progress { margin-top: 8px; height: 6px; background: #eee; border-radius: 4px; overflow: hidden; }
  .progress > div { height: 100%; background: #111; }
  .group { margin-top: 18px; page-break-inside: avoid; }
  .group h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #333; margin: 0 0 6px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  .count { color: #888; font-weight: normal; font-size: 11px; margin-left: 6px; }
  ul { list-style: none; padding: 0; margin: 0; }
  .row { display: flex; align-items: baseline; gap: 8px; padding: 3px 0; font-size: 13px; }
  .box { display: inline-block; width: 14px; height: 14px; border: 1.5px solid #333; border-radius: 3px; text-align: center; line-height: 12px; font-size: 11px; flex-shrink: 0; }
  .box.chk { background: #111; color: #fff; }
  .lbl.done { text-decoration: line-through; color: #888; }
  .detail { color: #666; font-size: 12px; }
  pre.script { white-space: pre-wrap; word-wrap: break-word; background: #fafafa; border: 1px solid #eee; padding: 12px; font-family: inherit; font-size: 13px; margin: 0; }
  footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #eee; color: #888; font-size: 11px; }
  @media print { body { margin: 12mm; } }
</style></head><body>
<header>
  <div class="kind">${esc(meta.label)}</div>
  <h1>${esc(item.title)}</h1>
  <div class="sub">
    ${esc(fmtDate(item.date))}
    ${item.responsible ? ` · Responsável: ${esc(item.responsible)}` : ""}
  </div>
  <div class="progress"><div style="width:${Math.max(0, Math.min(100, item.progress))}%"></div></div>
</header>
${renderBody(item)}
${item.notes ? `<section class="group"><h3>Observações</h3><p>${esc(item.notes)}</p></section>` : ""}
<footer>Dia a Dia ZForce · impresso em ${esc(new Date().toLocaleString("pt-BR"))}</footer>
<script>window.onload = () => setTimeout(() => window.print(), 200);</script>
</body></html>`;
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
}
