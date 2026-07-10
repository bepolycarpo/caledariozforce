/**
 * RPG ZFORCE — tipos, constantes e utilitários (parser de dados).
 */

export type SheetVisibilityRole = "owner" | "admin";

export const RPG_CLASSES = [
  "Câmera",
  "Repórter",
  "Editor",
  "Social Media",
  "Estrategista",
  "Suporte",
  "Coringa",
  "Guardião",
  "Hacker Criativo",
  "Invocador de Pautas",
] as const;

export type RpgClass = (typeof RPG_CLASSES)[number];

export const RPG_ATTRIBUTES = [
  { key: "for", label: "Força" },
  { key: "des", label: "Destreza" },
  { key: "con", label: "Constituição" },
  { key: "int", label: "Inteligência" },
  { key: "sab", label: "Sabedoria" },
  { key: "car", label: "Carisma" },
  { key: "cri", label: "Criatividade" },
  { key: "tec", label: "Técnica" },
  { key: "pre", label: "Presença" },
  { key: "cao", label: "Caos" },
] as const;

export type AttrKey = (typeof RPG_ATTRIBUTES)[number]["key"];
export type AttributesJson = Partial<Record<AttrKey, number>>;

export type CombatJson = {
  melee?: number;
  ranged?: number;
  defense?: number;
  dodge?: number;
  bonus_damage?: string;
  critical?: string;
  equipped?: string;
};

export type Weapon = {
  id: string;
  name: string;
  type?: string;
  damage?: string; // ex: 1d6, 2d8+2
  range?: string;
  bonus?: string;
  description?: string;
};

export type Equipment = {
  id: string;
  name: string;
  category?: string;
  quantity?: number;
  weight?: string;
  description?: string;
};

export type InvItem = {
  id: string;
  name: string;
  quantity?: number;
  description?: string;
};

export type Skill = {
  id: string;
  name: string;
  type?: string;
  cost?: string;
  usage?: "passiva" | "ativa" | "diaria" | "especial";
  description?: string;
};

export type NotesJson = {
  history?: string;
  personality?: string;
  allies?: string;
  enemies?: string;
  goals?: string;
  free?: string;
};

export const BODY_PARTS = [
  { key: "head", label: "Cabeça" },
  { key: "arm_left", label: "Braço esquerdo" },
  { key: "arm_right", label: "Braço direito" },
  { key: "torso", label: "Torso" },
  { key: "leg_left", label: "Perna esquerda" },
  { key: "leg_right", label: "Perna direita" },
  { key: "overall", label: "Condição geral" },
] as const;

export type BodyKey = (typeof BODY_PARTS)[number]["key"];

export type BodyCondition = "ok" | "hurt" | "critical" | "out";

export type BodyDamageJson = Partial<Record<BodyKey, { condition: BodyCondition; note?: string }>>;

export const BODY_CONDITION_META: Record<
  BodyCondition,
  { label: string; cls: string; dot: string }
> = {
  ok: { label: "Saudável", cls: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", dot: "bg-emerald-500" },
  hurt: { label: "Ferido", cls: "bg-amber-500/10 text-amber-600 border-amber-500/30", dot: "bg-amber-500" },
  critical: { label: "Crítico", cls: "bg-orange-500/10 text-orange-600 border-orange-500/30", dot: "bg-orange-500" },
  out: { label: "Fora de combate", cls: "bg-destructive/10 text-destructive border-destructive/40", dot: "bg-destructive" },
};

// ============= Dice parser =============

export type DieResult = {
  sides: number;
  value: number;
  dropped?: boolean;
};

export type RollBreakdown = {
  formula: string;
  results: DieResult[];
  modifier: number;
  total: number;
  advantage?: "advantage" | "disadvantage";
};

/**
 * Suporta:
 *  - NdM (2d8, 1d20, 3d6)
 *  - NdM+K / NdM-K (1d20+5, 4d10-1)
 *  - "2d20 vantagem" / "2d20 desvantagem" (rola 2d20, mantém maior/menor)
 *  - Expressões combinadas: "2d6+1d4+3"
 */
export function parseAndRoll(input: string): RollBreakdown {
  const raw = (input || "").trim().toLowerCase();
  if (!raw) throw new Error("Fórmula vazia");

  let advantage: RollBreakdown["advantage"];
  let expr = raw
    .replace(/\s*vantagem\s*/g, () => { advantage = "advantage"; return ""; })
    .replace(/\s*desvantagem\s*/g, () => { advantage = "disadvantage"; return ""; })
    .replace(/\s+/g, "");

  // Vantagem/desvantagem canônico: 2d20 keep highest/lowest
  if (advantage) {
    const m = expr.match(/^(\d*)d(\d+)([+-]\d+)?$/);
    if (!m) throw new Error("Use no formato 'NdM' com vantagem/desvantagem");
    const count = Math.max(2, parseInt(m[1] || "2", 10));
    const sides = parseInt(m[2], 10);
    const mod = m[3] ? parseInt(m[3], 10) : 0;
    const rolls: DieResult[] = Array.from({ length: count }, () => ({ sides, value: rollDie(sides) }));
    const kept = advantage === "advantage"
      ? rolls.reduce((a, b) => (b.value > a.value ? b : a))
      : rolls.reduce((a, b) => (b.value < a.value ? b : a));
    for (const r of rolls) if (r !== kept) r.dropped = true;
    return {
      formula: input.trim(),
      results: rolls,
      modifier: mod,
      total: kept.value + mod,
      advantage,
    };
  }

  // Expressão geral: soma de termos NdM e constantes
  const tokens = expr.match(/[+-]?(?:\d*d\d+|\d+)/g);
  if (!tokens || tokens.join("") !== (expr.startsWith("+") || expr.startsWith("-") ? expr : "+" + expr).replace(/^\+/, "")) {
    // fallback validation
    if (!tokens) throw new Error("Fórmula inválida");
  }
  let modifier = 0;
  const results: DieResult[] = [];
  for (const t of tokens || []) {
    const sign = t.startsWith("-") ? -1 : 1;
    const body = t.replace(/^[+-]/, "");
    if (body.includes("d")) {
      const [nStr, sStr] = body.split("d");
      const n = parseInt(nStr || "1", 10);
      const sides = parseInt(sStr, 10);
      if (!sides || n < 1 || n > 100) throw new Error(`Dado inválido: ${body}`);
      for (let i = 0; i < n; i++) {
        const v = rollDie(sides);
        results.push({ sides, value: sign * v });
      }
    } else {
      modifier += sign * parseInt(body, 10);
    }
  }
  const dieSum = results.reduce((s, r) => s + r.value, 0);
  return {
    formula: input.trim(),
    results,
    modifier,
    total: dieSum + modifier,
  };
}

function rollDie(sides: number): number {
  const arr = new Uint32Array(1);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return (arr[0] % sides) + 1;
  }
  return Math.floor(Math.random() * sides) + 1;
}

export const QUICK_ROLLS: { label: string; formula: string; tone: string }[] = [
  { label: "Teste d20", formula: "1d20", tone: "from-primary/20 to-primary/5 border-primary/40" },
  { label: "Dano leve", formula: "1d6", tone: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/40" },
  { label: "Dano médio", formula: "2d8", tone: "from-amber-500/20 to-amber-500/5 border-amber-500/40" },
  { label: "Dano pesado", formula: "3d10", tone: "from-orange-500/20 to-orange-500/5 border-orange-500/40" },
  { label: "Sorte", formula: "1d100", tone: "from-fuchsia-500/20 to-fuchsia-500/5 border-fuchsia-500/40" },
  { label: "Caos", formula: "1d20", tone: "from-rose-500/20 to-rose-500/5 border-rose-500/40" },
];

export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export const DICE_COUNTS = [1, 2, 3, 4, 5, 6] as const;

export function newId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
