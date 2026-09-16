import { type Equipment } from "./equipment";
import { getLabelSettings, profileFor, type LabelSettings } from "./equipment-label-settings";

/**
 * Utilitário para impressão de etiquetas de equipamento.
 * Suporta folha A4 (grade) e impressoras térmicas de rolo (Bluetooth),
 * onde cada etiqueta ocupa exatamente uma "página" do tamanho do rolo.
 */
export function printEquipmentLabel(equipment: Equipment, settings?: LabelSettings) {
  printEquipmentLabelsGroup([equipment], settings);
}

export function printEquipmentLabelsGroup(items: Equipment[], settings?: LabelSettings) {
  if (items.length === 0) return;

  const profile = profileFor(settings ?? getLabelSettings());
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const pad = profile.continuous ? Math.max(1, profile.heightMm * 0.06) : 4;
  // Em térmica o QR cresce com a escala, mas nunca ultrapassa a área útil da etiqueta.
  const qrMm = profile.continuous
    ? Math.min(
        Math.max(14, Math.min(profile.heightMm - 6, profile.widthMm * 0.42)) * profile.scale,
        profile.heightMm - pad * 2,
      )
    : 26;
  const qrPx = Math.round(qrMm * 8); // resolução generosa para térmica
  const nameSize = (profile.continuous ? Math.max(7, profile.heightMm * 0.36) : 11) * profile.scale;
  const numberSize = (profile.continuous ? Math.max(6, profile.heightMm * 0.26) : 9) * profile.scale;
  const brandSize = (profile.continuous ? Math.max(4.5, profile.heightMm * 0.16) : 7) * profile.scale;

  const labelsHtml = items
    .map((equipment) => {
      const qrValue = equipment.id && equipment.id !== "new"
        ? `${origin}/equipamento/${equipment.id}`
        : `${origin}/equipamento/buscar?n=${encodeURIComponent(equipment.number)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrPx}x${qrPx}&margin=0&data=${encodeURIComponent(qrValue)}`;

      return `
      <div class="label-container">
        <img src="${qrUrl}" class="qr-code" alt="QR Code" />
        <div class="info">
          ${profile.continuous && profile.heightMm < 30 ? "" : `<div class="brand">ZFORCE OPS</div>`}
          <div class="name">${equipment.name}</div>
          <div class="number">#${equipment.number}</div>
        </div>
      </div>
    `;
    })
    .join("");

  const layoutCss = profile.continuous
    ? `
        @page {
          size: ${profile.widthMm}mm ${profile.heightMm}mm;
          margin: 0;
        }
        body {
          background: #fff;
          margin: 0;
          padding: 0;
        }
        .label-container {
          width: ${profile.widthMm}mm;
          height: ${profile.heightMm}mm;
          padding: ${pad}mm;
          display: flex;
          gap: ${pad}mm;
          align-items: center;
          box-sizing: border-box;
          page-break-after: always;
          break-after: page;
          overflow: hidden;
        }
        .label-container:last-child {
          page-break-after: auto;
          break-after: auto;
        }
        @media screen {
          body {
            background: #f5f5f5;
            padding: 6mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 3mm;
          }
          .label-container {
            background: #fff;
            border: 0.3mm dashed #9ca3af;
          }
        }
      `
    : `
        @page { size: A4; margin: 8mm; }
        body {
          margin: 0;
          padding: 10mm;
          background: #f5f5f5;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4mm;
          align-content: start;
        }
        .label-container {
          width: ${profile.widthMm}mm;
          height: ${profile.heightMm}mm;
          padding: ${pad}mm;
          display: flex;
          gap: 4mm;
          align-items: center;
          background: white;
          box-sizing: border-box;
          border: 0.3mm solid #d1d5db;
          border-radius: 1mm;
          justify-self: center;
        }
        @media print {
          body { background: white; padding: 0; gap: 3mm; }
          .label-container { page-break-inside: avoid; }
        }
      `;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Etiquetas ZFORCE - ${items.length} ${items.length === 1 ? "item" : "itens"}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&family=JetBrains+Mono&display=swap');

          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

          body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }

          ${layoutCss}

          .qr-code {
            width: ${qrMm}mm;
            height: ${qrMm}mm;
            flex: 0 0 auto;
            image-rendering: pixelated;
          }

          .info {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-width: 0;
          }

          .brand {
            font-size: ${brandSize}pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            color: #000;
            margin-bottom: 0.8mm;
          }

          .name {
            font-size: ${nameSize}pt;
            font-weight: 700;
            line-height: 1.05;
            color: #000;
            word-wrap: break-word;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          .number {
            font-family: 'JetBrains Mono', monospace;
            font-size: ${numberSize}pt;
            font-weight: 700;
            color: #000;
            margin-top: 0.8mm;
          }
        </style>
      </head>
      <body>
        ${labelsHtml}
        <script>
          window.onload = () => {
            setTimeout(() => {
              window.print();
              window.close();
            }, 700);
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
