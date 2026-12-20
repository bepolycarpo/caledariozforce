/**
 * Gargalos de produção: onde os conteúdos empacam no fluxo de 10 status.
 *
 * Usa o histórico que o banco já grava a cada mudança (`post_history`):
 * - "parado agora": há quantos dias cada postagem aberta está no status atual;
 * - "tempo na etapa": quanto as postagens costumam ficar em cada status
 *   (média das passagens dos últimos 90 dias).
 *
 * Funções puras — sem Supabase — para poderem ser testadas.
 */

import { POST_STATUSES, type Post } from "@/lib/posts";

export interface StatusTransition {
  post_id: string;
  at: string; // ISO
  status: string; // status para o qual a postagem foi
}

/** Dias que cada etapa pode segurar um conteúdo antes de virar alerta. */
export const STAGE_LIMIT_DAYS: Record<string, number> = {
  para_comecar: 3,
  para_reparar: 2,
  para_gravar: 5,
  para_editar: 3,
  criando_arte: 3,
  para_revisar: 2,
  editado: 2,
  separado: 3,
};

/** Etapas que não contam como gargalo: programado espera a data; finalizado acabou. */
const EXCLUDED = new Set(["programado", "finalizado"]);

const DAY = 86_400_000;
const WINDOW_DAYS = 90;

export interface StuckPost {
  post: Post;
  days: number;
}

export interface StageStats {
  status: string;
  label: string;
  color: string;
  limitDays: number;
  stuck: StuckPost[]; // mais antigo primeiro
  stuckCount: number;
  avgStuckDays: number; // 0 quando vazio
  overLimitCount: number;
  avgStayDays: number | null; // média das passagens (90 dias); null sem dados
  passes: number;
  owners: string[];
  /** Peso para ordenar: conteúdos acima do limite × dias médios parados. */
  severity: number;
}

export interface BottleneckReport {
  stages: StageStats[]; // ordem do fluxo
  worst: StageStats | null; // maior gargalo agora
  totalStuck: number;
  totalOverLimit: number;
  avgLeadDays: number | null; // do primeiro status até Finalizado (90 dias)
  leadSamples: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeBottlenecks(
  posts: Post[],
  transitions: StatusTransition[],
  now: Date = new Date(),
): BottleneckReport {
  const nowMs = now.getTime();
  const windowStart = nowMs - WINDOW_DAYS * DAY;

  // Linha do tempo de status por postagem, em ordem.
  const byPost = new Map<string, StatusTransition[]>();
  for (const t of transitions) {
    if (!t.status) continue;
    const list = byPost.get(t.post_id);
    if (list) list.push(t);
    else byPost.set(t.post_id, [t]);
  }
  for (const list of byPost.values()) list.sort((a, b) => a.at.localeCompare(b.at));

  // Tempo de cada passagem por etapa e tempo total até finalizar.
  const stays = new Map<string, number[]>();
  const leads: number[] = [];
  for (const list of byPost.values()) {
    for (let i = 0; i < list.length - 1; i++) {
      const start = Date.parse(list[i].at);
      const end = Date.parse(list[i + 1].at);
      if (start < windowStart || !(end >= start)) continue;
      const arr = stays.get(list[i].status) ?? [];
      arr.push((end - start) / DAY);
      stays.set(list[i].status, arr);
    }
    const doneIdx = list.findIndex((t) => t.status === "finalizado");
    if (doneIdx > 0) {
      const start = Date.parse(list[0].at);
      const end = Date.parse(list[doneIdx].at);
      if (end >= windowStart && end >= start) leads.push((end - start) / DAY);
    }
  }

  // Desde quando cada postagem está no status atual.
  const sinceFor = (p: Post): number => {
    const list = byPost.get(p.id);
    if (list) {
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].status !== p.status) {
          return Date.parse(list[i + 1]?.at ?? list[list.length - 1].at);
        }
      }
      return Date.parse(list[0].at);
    }
    return Date.parse(p.created_at);
  };

  const open = posts.filter((p) => !p.completed && !EXCLUDED.has(p.status));

  const stages: StageStats[] = POST_STATUSES.filter((s) => !EXCLUDED.has(s.value)).map((s) => {
    const limitDays = STAGE_LIMIT_DAYS[s.value] ?? 3;
    const stuck = open
      .filter((p) => p.status === s.value)
      .map((post) => {
        const since = sinceFor(post);
        const days = Number.isFinite(since) ? Math.max(0, (nowMs - since) / DAY) : 0;
        return { post, days: round1(days) };
      })
      .sort((a, b) => b.days - a.days);
    const stuckCount = stuck.length;
    const avgStuckDays = stuckCount ? round1(stuck.reduce((acc, x) => acc + x.days, 0) / stuckCount) : 0;
    const overLimitCount = stuck.filter((x) => x.days > limitDays).length;
    const stayList = stays.get(s.value) ?? [];
    const avgStayDays = stayList.length ? round1(stayList.reduce((a, b) => a + b, 0) / stayList.length) : null;
    const owners = Array.from(new Set(stuck.map((x) => x.post.owner?.trim() || "Sem responsável")));
    return {
      status: s.value,
      label: s.label,
      color: s.color,
      limitDays,
      stuck,
      stuckCount,
      avgStuckDays,
      overLimitCount,
      avgStayDays,
      passes: stayList.length,
      owners,
      severity: overLimitCount * avgStuckDays,
    };
  });

  const ranked = [...stages].filter((s) => s.overLimitCount > 0).sort((a, b) => b.severity - a.severity);

  return {
    stages,
    worst: ranked[0] ?? null,
    totalStuck: stages.reduce((a, s) => a + s.stuckCount, 0),
    totalOverLimit: stages.reduce((a, s) => a + s.overLimitCount, 0),
    avgLeadDays: leads.length ? round1(leads.reduce((a, b) => a + b, 0) / leads.length) : null,
    leadSamples: leads.length,
  };
}
