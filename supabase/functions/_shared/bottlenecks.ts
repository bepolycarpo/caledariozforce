// Gargalos de produção para os e-mails (versão Deno da lógica de
// src/lib/bottlenecks.ts — mantenha os limites e as regras iguais).
//
// "Parado" = dias desde a última mudança de status (histórico post_history).
// Programado e Finalizado não contam: um espera a data, o outro acabou.

export const STATUS_LABEL: Record<string, string> = {
  para_comecar: 'Para Começar',
  para_reparar: 'Para Reparar',
  para_gravar: 'Para Gravar',
  para_editar: 'Para Editar',
  criando_arte: 'Criando Arte',
  para_revisar: 'Para Revisar',
  editado: 'Editado',
  separado: 'Separado',
  programado: 'Programado',
  finalizado: 'Finalizado',
}

export const STAGE_LIMIT_DAYS: Record<string, number> = {
  para_comecar: 3,
  para_reparar: 2,
  para_gravar: 5,
  para_editar: 3,
  criando_arte: 3,
  para_revisar: 2,
  editado: 2,
  separado: 3,
}

export const statusLabel = (s: string | null | undefined) => (s ? STATUS_LABEL[s] ?? s : '—')

export interface OpenPost {
  id: string
  title: string
  status: string
  owner: string | null
  created_at: string
}

export interface Transition {
  post_id: string
  at: string
  status: string
}

export interface BottleneckStage {
  status: string
  label: string
  limitDays: number
  count: number
  overLimit: number
  avgDays: number
  owners: string[]
  oldest: { title: string; days: number; owner: string | null }[]
}

const DAY = 86_400_000
const round1 = (n: number) => Math.round(n * 10) / 10

/** Só as etapas com algum conteúdo acima do limite, da mais grave para a menos. */
export function computeEmailBottlenecks(posts: OpenPost[], transitions: Transition[], now = new Date()): BottleneckStage[] {
  const byPost = new Map<string, Transition[]>()
  for (const t of transitions) {
    const list = byPost.get(t.post_id)
    if (list) list.push(t)
    else byPost.set(t.post_id, [t])
  }
  for (const list of byPost.values()) list.sort((a, b) => a.at.localeCompare(b.at))

  const sinceFor = (p: OpenPost): number => {
    const list = byPost.get(p.id)
    if (!list || list.length === 0) return Date.parse(p.created_at)
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].status !== p.status) return Date.parse(list[i + 1]?.at ?? list[list.length - 1].at)
    }
    return Date.parse(list[0].at)
  }

  const stages: BottleneckStage[] = []
  for (const status of Object.keys(STAGE_LIMIT_DAYS)) {
    const limitDays = STAGE_LIMIT_DAYS[status]
    const items = posts
      .filter((p) => p.status === status)
      .map((p) => ({ p, days: round1(Math.max(0, (now.getTime() - sinceFor(p)) / DAY)) }))
      .sort((a, b) => b.days - a.days)
    const overLimit = items.filter((x) => x.days > limitDays).length
    if (overLimit === 0) continue
    stages.push({
      status,
      label: statusLabel(status),
      limitDays,
      count: items.length,
      overLimit,
      avgDays: round1(items.reduce((a, x) => a + x.days, 0) / items.length),
      owners: Array.from(new Set(items.map((x) => x.p.owner?.trim() || 'Sem responsável'))),
      oldest: items.slice(0, 3).map((x) => ({ title: x.p.title, days: x.days, owner: x.p.owner })),
    })
  }
  return stages.sort((a, b) => b.overLimit * b.avgDays - a.overLimit * a.avgDays)
}
