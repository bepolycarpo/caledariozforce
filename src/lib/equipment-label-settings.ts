import { safeStorage } from "./safe-storage";

export type LabelProfileId = "a4-grid" | "thermal-50x30" | "thermal-40x30" | "thermal-62x40" | "thermal-custom";

export interface LabelProfile {
  id: LabelProfileId;
  label: string;
  hint: string;
  /** Uma etiqueta por página (impressoras térmicas de rolo) */
  continuous: boolean;
  widthMm: number;
  heightMm: number;
  /** Escala geral do conteúdo (1 = padrão) */
  scale: number;
}

export const LABEL_PROFILES: LabelProfile[] = [
  {
    id: "a4-grid",
    label: "Folha A4 (3 colunas)",
    hint: "Várias etiquetas por folha, para impressora comum.",
    continuous: false,
    widthMm: 63,
    heightMm: 40,
    scale: 1,
  },
  {
    id: "thermal-50x30",
    label: "Térmica 50 × 30 mm",
    hint: "Rolo de etiqueta Bluetooth (o mais comum).",
    continuous: true,
    widthMm: 50,
    heightMm: 30,
    scale: 1,
  },
  {
    id: "thermal-40x30",
    label: "Térmica 40 × 30 mm",
    hint: "Etiquetas pequenas de rolo.",
    continuous: true,
    widthMm: 40,
    heightMm: 30,
    scale: 1,
  },
  {
    id: "thermal-62x40",
    label: "Térmica 62 × 40 mm",
    hint: "Etiquetas maiores (Brother QL e similares).",
    continuous: true,
    widthMm: 62,
    heightMm: 40,
    scale: 1,
  },
  {
    id: "thermal-custom",
    label: "Personalizado",
    hint: "Defina a medida exata do seu rolo.",
    continuous: true,
    widthMm: 50,
    heightMm: 30,
    scale: 1,
  },
];

export interface LabelSettings {
  profileId: LabelProfileId;
  widthMm: number;
  heightMm: number;
  scale: number;
}

const KEY = "zforce.equipment.label-settings.v1";

export const DEFAULT_LABEL_SETTINGS: LabelSettings = {
  profileId: "a4-grid",
  widthMm: 63,
  heightMm: 40,
  scale: 1,
};

export function getLabelSettings(): LabelSettings {
  const raw = safeStorage.get(KEY);
  if (!raw) return DEFAULT_LABEL_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<LabelSettings>;
    const profile = LABEL_PROFILES.find((p) => p.id === parsed.profileId) ?? LABEL_PROFILES[0];
    return {
      profileId: profile.id,
      widthMm: Number(parsed.widthMm) > 0 ? Number(parsed.widthMm) : profile.widthMm,
      heightMm: Number(parsed.heightMm) > 0 ? Number(parsed.heightMm) : profile.heightMm,
      scale: Number(parsed.scale) > 0 ? Number(parsed.scale) : 1,
    };
  } catch {
    return DEFAULT_LABEL_SETTINGS;
  }
}

export function saveLabelSettings(settings: LabelSettings) {
  safeStorage.set(KEY, JSON.stringify(settings));
}

export function profileFor(settings: LabelSettings): LabelProfile {
  const base = LABEL_PROFILES.find((p) => p.id === settings.profileId) ?? LABEL_PROFILES[0];
  return { ...base, widthMm: settings.widthMm, heightMm: settings.heightMm, scale: settings.scale };
}
