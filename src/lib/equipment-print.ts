import { type Equipment } from "./equipment";

/**
 * Utilitário para impressão de etiquetas de equipamento.
 * Gera uma janela de impressão com QR Code e informações essenciais.
 */
export function printEquipmentLabel(equipment: Equipment) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const qrValue = `zforce:eq:${equipment.number}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrValue)}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Etiqueta - ${equipment.name}</title>
        <style>
          body {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
          }
          .label-container {
            width: 80mm;
            height: 40mm;
            border: 1px dashed #ccc;
            padding: 5mm;
            display: flex;
            gap: 5mm;
            align-items: center;
            background: white;
            box-sizing: border-box;
          }
          .qr-code {
            width: 30mm;
            height: 30mm;
          }
          .info {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
          }
          .brand {
            font-size: 8pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #8B5CF6;
            margin-bottom: 2mm;
          }
          .number {
            font-family: 'JetBrains Mono', monospace;
            font-size: 14pt;
            font-weight: bold;
            margin-bottom: 1mm;
          }
          .name {
            font-size: 10pt;
            font-weight: 600;
            line-height: 1.2;
            color: #111;
            margin-bottom: 1mm;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .type {
            font-size: 8pt;
            color: #666;
          }
          @media print {
            body { height: auto; }
            .label-container { border: none; }
          }
        </style>
      </head>
      <body>
        <div class="label-container">
          <img src="${qrUrl}" class="qr-code" alt="QR Code" />
          <div class="info">
            <div class="brand">ZFORCE OPS</div>
            <div class="number">#${equipment.number}</div>
            <div class="name">${equipment.name}</div>
            <div class="type">${equipment.type}${equipment.subtype ? ` · ${equipment.subtype}` : ''}</div>
          </div>
        </div>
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
