/**
 * Exportação de etiquetas carregada sob demanda.
 *
 * `equipment-export` puxa jsPDF e qrcode (~400 KB). Importar este módulo em
 * vez dele faz essas bibliotecas só baixarem quando alguém clica em exportar.
 */
import type * as Mod from "./equipment-export";

const load = () => import("./equipment-export");

export async function exportEquipmentLabelJpeg(
  ...args: Parameters<typeof Mod.exportEquipmentLabelJpeg>
): ReturnType<typeof Mod.exportEquipmentLabelJpeg> {
  return (await load()).exportEquipmentLabelJpeg(...args);
}

export async function exportEquipmentLabelsPdf(
  ...args: Parameters<typeof Mod.exportEquipmentLabelsPdf>
): ReturnType<typeof Mod.exportEquipmentLabelsPdf> {
  return (await load()).exportEquipmentLabelsPdf(...args);
}
