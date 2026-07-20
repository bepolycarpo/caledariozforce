/**
 * Pipeline de ideias estilo Trello. Etapas ordenadas — o valor de `board_stage`
 * na tabela `content_ideas` deve bater com um destes slugs.
 */
export type BoardStage =
  | "brainstorm"
  | "unload"
  | "structure"
  | "refine"
  | "record"
  | "edit"
  | "ready_to_post";

export interface BoardStageMeta {
  slug: BoardStage;
  index: number;
  title: string;
  short: string;
  hint: string;
  accent: string; // classe tailwind para a barra de topo
}

export const BOARD_STAGES: BoardStageMeta[] = [
  { slug: "brainstorm",   index: 0, title: "Tempestade de ideias", short: "Tempestade", hint: "Captura inicial. Só o título já basta.", accent: "bg-amber-400"  },
  { slug: "unload",       index: 1, title: "Descarregar",          short: "Descarregar", hint: "Texto livre, referências, links e anotações.", accent: "bg-orange-400" },
  { slug: "structure",    index: 2, title: "Estruturar",           short: "Estruturar",  hint: "Gancho, desenvolvimento, conclusão e CTA.",    accent: "bg-blue-400"   },
  { slug: "refine",       index: 3, title: "Lapidar",              short: "Lapidar",     hint: "Revisar clareza, tom e linha editorial.",       accent: "bg-violet-400" },
  { slug: "record",       index: 4, title: "Gravar",               short: "Gravar",      hint: "Pronta para produção: roteiro, equipamento.",    accent: "bg-rose-400"   },
  { slug: "edit",         index: 5, title: "Editar",               short: "Editar",      hint: "Conteúdo gravado, aguardando montagem.",          accent: "bg-fuchsia-400"},
  { slug: "ready_to_post",index: 6, title: "Pronto para postar",   short: "Pronto",      hint: "Finalizado. Converta em postagem da agenda.",    accent: "bg-emerald-400"},
];

export const BOARD_STAGE_BY_SLUG: Record<BoardStage, BoardStageMeta> =
  Object.fromEntries(BOARD_STAGES.map((s) => [s.slug, s])) as Record<BoardStage, BoardStageMeta>;

export function isBoardStage(v: string | null | undefined): v is BoardStage {
  return !!v && v in BOARD_STAGE_BY_SLUG;
}

/**
 * Calcula uma nova posição fracionária entre `before` e `after` (posições
 * dos cards vizinhos na coluna destino). Usar `null` quando não houver
 * vizinho naquele lado. Retorna um número que preserva a ordenação sem
 * precisar reordenar todos os registros.
 */
export function computeInsertPosition(before: number | null, after: number | null): number {
  if (before == null && after == null) return 1000;
  if (before == null) return (after as number) - 1000;
  if (after == null)  return (before as number) + 1000;
  return (before + after) / 2;
}
