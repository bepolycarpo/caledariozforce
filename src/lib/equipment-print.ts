import { type Equipment } from "./equipment";

/**
 * Utilitário para impressão de etiquetas de equipamento.
 * Gera uma janela de impressão com QR Code e informações essenciais.
 */
export function printEquipmentLabel(equipment: Equipment) {
  printEquipmentLabelsGroup([equipment]);
}

/**
 * Imprime um grupo de etiquetas de equipamentos.
 */
export function printEquipmentLabelsGroup(items: Equipment[]) {
  if (items.length === 0) return;

  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const labelsHtml = items.map((equipment) => {
    const qrValue = equipment.id && equipment.id !== "new"
      ? `${origin}/equipamento/${equipment.id}`
      : `${origin}/equipamento/buscar?n=${encodeURIComponent(equipment.number)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrValue)}`;

    return `
      <div class="label-container">
        <img src="${qrUrl}" class="qr-code" alt="QR Code" />
        <div class="info">
          <div class="brand">ZFORCE OPS</div>
          <div class="name">${equipment.name}</div>
          <div class="number">ID: #${equipment.number}</div>
        </div>
      </div>
    `;
  }).join("");

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Etiquetas ZFORCE - ${items.length} itens</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&family=JetBrains+Mono&display=swap');
          
          body {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            margin: 0;
            padding: 10mm;
            background: #f5f5f5;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0;
          }
          
          .label-container {
            width: 80mm;
            height: 40mm;
            padding: 5mm;
            display: flex;
            gap: 6mm;
            align-items: center;
            background: white;
            box-sizing: border-box;
            border: 0.2mm solid #e5e7eb;
            border-bottom: 0.2mm dashed #d1d5db;
          }

          .label-container:last-child {
            border-bottom: 0.2mm solid #e5e7eb;
          }
          
          .qr-code {
            width: 28mm;
            height: 28mm;
          }
          
          .info {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-width: 0;
          }
          
          .brand {
            font-size: 7pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            color: #8B5CF6;
            margin-bottom: 2mm;
          }
          
          .name {
            font-size: 14pt;
            font-weight: 700;
            line-height: 1.1;
            color: #000;
            word-wrap: break-word;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          
          .number {
            font-family: 'JetBrains Mono', monospace;
            font-size: 9pt;
            color: #666;
            margin-top: 2mm;
          }

          @media print {
            body { 
              background: white;
              padding: 0;
            }
            .label-container { 
              page-break-inside: avoid;
            }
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
            }, 500);
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
