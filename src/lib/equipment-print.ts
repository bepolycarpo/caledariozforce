import { type Equipment } from "./equipment";

/**
 * Utilitário para impressão de etiquetas de equipamento.
 * Gera uma janela de impressão com QR Code e informações essenciais.
 */
export function printEquipmentLabel(equipment: Equipment) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  // O QR aponta para a ficha do equipamento no app: ao escanear,
  // o celular abre direto todas as informações cadastradas.
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const qrValue = equipment.id && equipment.id !== "new"
    ? `${origin}/equipamento/${equipment.id}`
    : `${origin}/equipamento/buscar?n=${encodeURIComponent(equipment.number)}`;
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
            gap: 6mm;
            align-items: center;
            background: white;
            box-sizing: border-box;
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
            <div class="name">${equipment.name}</div>
            <div class="number">ID: #${equipment.number}</div>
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
