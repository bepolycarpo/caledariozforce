import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { type Equipment } from "./equipment";
import { getLabelSettings, profileFor, type LabelSettings } from "./equipment-label-settings";

const PX_PER_MM = 12; // resolução de renderização (~300dpi)

function qrValueFor(equipment: Equipment) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return equipment.id && equipment.id !== "new"
    ? `${origin}/equipamento/${equipment.id}`
    : `${origin}/equipamento/buscar?n=${encodeURIComponent(equipment.number)}`;
}

async function qrDataUrl(equipment: Equipment, sizePx: number) {
  return QRCode.toDataURL(qrValueFor(equipment), {
    margin: 0,
    width: Math.max(120, Math.round(sizePx)),
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = next;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return lines.length * lineHeight;
}

/** Renderiza uma etiqueta em um canvas com o tamanho do perfil configurado. */
export async function renderLabelCanvas(equipment: Equipment, settings?: LabelSettings) {
  const profile = profileFor(settings ?? getLabelSettings());
  const w = Math.round(profile.widthMm * PX_PER_MM);
  const h = Math.round(profile.heightMm * PX_PER_MM);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  const padMm = profile.continuous ? Math.max(1, profile.heightMm * 0.06) : 3;
  const pad = padMm * PX_PER_MM;
  const qrMm = profile.continuous
    ? Math.max(14, Math.min(profile.heightMm - 6, profile.widthMm * 0.42)) * profile.scale
    : 26;
  const qrSize = Math.min(qrMm * PX_PER_MM, h - pad * 2);

  const img = await loadImage(await qrDataUrl(equipment, qrSize));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, pad, (h - qrSize) / 2, qrSize, qrSize);

  const textX = pad + qrSize + pad;
  const maxTextWidth = w - textX - pad;
  const nameSize = (profile.continuous ? Math.max(7, profile.heightMm * 0.36) : 11) * profile.scale;
  const numberSize = (profile.continuous ? Math.max(6, profile.heightMm * 0.26) : 9) * profile.scale;
  const brandSize = (profile.continuous ? Math.max(4.5, profile.heightMm * 0.16) : 7) * profile.scale;
  const ptToPx = (pt: number) => pt * 0.3528 * PX_PER_MM;

  const showBrand = !(profile.continuous && profile.heightMm < 30);
  ctx.fillStyle = "#000000";
  ctx.textBaseline = "top";

  let y = h / 2 - (showBrand ? ptToPx(nameSize) : ptToPx(nameSize) * 0.6);
  if (showBrand) {
    ctx.font = `800 ${ptToPx(brandSize)}px Inter, system-ui, sans-serif`;
    ctx.fillText("ZFORCE OPS", textX, y);
    y += ptToPx(brandSize) * 1.6;
  }

  ctx.font = `700 ${ptToPx(nameSize)}px Inter, system-ui, sans-serif`;
  const nameLineHeight = ptToPx(nameSize) * 1.12;
  const used = drawWrappedText(ctx, equipment.name ?? "", textX, y, maxTextWidth, nameLineHeight, 3);
  y += used + ptToPx(numberSize) * 0.3;

  ctx.font = `700 ${ptToPx(numberSize)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillText(`#${equipment.number}`, textX, y);

  return { canvas, profile };
}

function slug(text: string) {
  return (text || "etiqueta")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function download(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

/** Baixa a etiqueta como imagem JPEG. */
export async function exportEquipmentLabelJpeg(equipment: Equipment, settings?: LabelSettings) {
  const { canvas } = await renderLabelCanvas(equipment, settings);
  download(canvas.toDataURL("image/jpeg", 0.95), `etiqueta-${slug(equipment.name)}-${slug(equipment.number)}.jpg`);
}

/**
 * Gera um PDF onde CADA PÁGINA tem exatamente o tamanho da etiqueta.
 * Nada de A4 com a etiqueta minúscula no canto: a etiqueta ocupa 100% da página,
 * tanto para uma única etiqueta quanto para lotes (uma por página).
 */
export async function exportEquipmentLabelsPdf(
  items: Equipment[],
  settings?: LabelSettings,
  filename?: string,
) {
  if (items.length === 0) return;
  const resolved = settings ?? getLabelSettings();
  const profile = profileFor(resolved);

  const rendered = await Promise.all(items.map((e) => renderLabelCanvas(e, resolved)));

  const w = profile.widthMm;
  const h = profile.heightMm;

  const pdf = new jsPDF({
    unit: "mm",
    format: [w, h],
    orientation: w >= h ? "landscape" : "portrait",
  });

  rendered.forEach(({ canvas }, i) => {
    if (i > 0) pdf.addPage([w, h], w >= h ? "landscape" : "portrait");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, w, h);
  });

  const name =
    filename ??
    (items.length === 1
      ? `etiqueta-${slug(items[0].name)}-${slug(items[0].number)}.pdf`
      : `etiquetas-${items.length}-itens.pdf`);
  pdf.save(name);
}

