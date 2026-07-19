import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link } from "react-router-dom";
import { ArrowRight, BellRing, ClipboardCheck, Users2, CalendarDays, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useOperationsPanel } from "@/hooks/use-operations-panel";
import {
  OperationsHeader,
  OperationsKpiCard,
  OperationsSection,
  SectionBoundary,
  OperationsItemRow,
  OperationsSkeleton,
  OperationsEmptyState,
  computeOperationsKpis,
  computeWeeklyIndicators,
  filterEventsInNextDays,
  filterTodayItems,
  groupItemsByResponsible,
  limitSectionItems,
  sortOperationItems,
  todayISO,
} from "@/components/operations-panel";
import { comparePending, isUrgentPriority } from "@/lib/operational-priority";
import type { OperationItem } from "@/components/operations-panel";
import type { CreateNewKind } from "@/components/CreateNewMenu";
import { BackHomeButtons } from "@/components/BackHomeButtons";

type PendingFilter = "all" | "urgent" | "blocked" | "overdue";
const PENDING_FILTERS: { id: PendingFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "urgent", label: "Urgentes" },
  { id: "blocked", label: "Bloqueadas" },
  { id: "overdue", label: "Atrasadas" },
];

const SECTION_LIMIT = 6;

export default function OperationsPanel() {
  const { isAdmin } = useAuth();
  const { items, events, alertsCount, loading } = useOperationsPanel();
  const navigate = useNavigate();

  const today = todayISO();
  const todayLabel = useMemo(
    () => format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR }),
    [],
  );

  /* ---------- Derivações memoizadas ---------- */
  const kpis = useMemo(() => computeOperationsKpis(items, alertsCount), [items, alertsCount]);
  const weekly = useMemo(() => computeWeeklyIndicators(items), [items]);
  const todayItems = useMemo(
    () => limitSectionItems(sortOperationItems(filterTodayItems(items, today)), SECTION_LIMIT),
    [items, today],
  );
  // Onda 6.2: pendências consideram atraso + prioridade + bloqueio.
  const [pendingFilter, setPendingFilter] = useState<PendingFilter>("all");
  const pendingBase = useMemo<OperationItem[]>(() => {
    const notCompleted = items.filter((i) => !i.completed);
    // Universo de pendências: qualquer item não concluído que esteja atrasado,
    // urgente ou bloqueado.
    const universe = notCompleted.filter(
      (i) => i.overdue || i.isBlocked || isUrgentPriority(i.priority),
    );
    return universe.slice().sort((a, b) => comparePending(
      { priority: a.priority, is_blocked: a.isBlocked, date: a.date, completed: a.completed, overdue: a.overdue, title: a.title },
      { priority: b.priority, is_blocked: b.isBlocked, date: b.date, completed: b.completed, overdue: b.overdue, title: b.title },
      today,
    ));
  }, [items, today]);
  const pendingCounts = useMemo(() => ({
    urgent: pendingBase.filter((i) => isUrgentPriority(i.priority)).length,
    blocked: pendingBase.filter((i) => i.isBlocked).length,
    overdue: pendingBase.filter((i) => i.overdue).length,
  }), [pendingBase]);
  const overdueItems = useMemo(() => {
    const filtered = pendingBase.filter((i) => {
      if (pendingFilter === "urgent") return isUrgentPriority(i.priority);
      if (pendingFilter === "blocked") return i.isBlocked;
      if (pendingFilter === "overdue") return i.overdue;
      return true;
    });
    return limitSectionItems(filtered, SECTION_LIMIT);
  }, [pendingBase, pendingFilter]);
  const teamRows = useMemo(
    () => limitSectionItems(groupItemsByResponsible(items), SECTION_LIMIT),
    [items],
  );
  const nextEvents = useMemo(() => filterEventsInNextDays(events, 7).slice(0, SECTION_LIMIT), [events]);

  /* ---------- Callbacks estáveis ---------- */
  const goHome = useCallback(() => navigate("/"), [navigate]);
  const goAlerts = useCallback(() => {
    if (isAdmin) navigate("/alertas");
    else toast.info("Alertas centralizados estão disponíveis para administradores.");
  }, [navigate, isAdmin]);

  const handleCreate = useCallback((_kind: CreateNewKind) => {
    // Os fluxos de criação vivem na home; navegamos para lá para reutilizá-los.
    navigate("/");
  }, [navigate]);

  return (
    <div className="min-h-dvh bg-background">
      <OperationsHeader today={todayLabel} onCreateNew={handleCreate} />

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        <BackHomeButtons />
        {/* KPIs */}
        <section aria-label="Resumo do dia" className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
          <OperationsKpiCard
            label="Para hoje"
            value={kpis.today}
            hint="Itens (posts, gravações, roteiros e eventos) com data de hoje ainda não concluídos."
            tone="default"
            loading={loading.any}
            onClick={goHome}
            ariaLabel="Ver itens de hoje na agenda"
          />
          <OperationsKpiCard
            label="Atrasados"
            value={kpis.overdue}
            hint="Itens com data anterior a hoje que ainda não foram concluídos ou finalizados."
            tone={kpis.overdue > 0 ? "danger" : "default"}
            loading={loading.any}
            onClick={goHome}
            ariaLabel="Ver itens atrasados na agenda"
          />
          <OperationsKpiCard
            label="Concluídos na semana"
            value={kpis.doneWeek}
            hint="Somatório de posts, produções e eventos concluídos na semana atual (segunda a domingo)."
            tone={kpis.doneWeek > 0 ? "success" : "default"}
            loading={loading.any}
          />
          <OperationsKpiCard
            label="Alertas"
            value={kpis.alerts}
            hint="Novidades ainda não lidas: novos posts publicados por outras pessoas na sessão."
            tone={kpis.alerts > 0 ? "warning" : "default"}
            onClick={goAlerts}
            ariaLabel="Abrir Central de Alertas"
          />
        </section>

        {/* Blocos principais em grade */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* MEU DIA */}
          <SectionBoundary label="Meu Dia">
            <OperationsSection
              helpId="operations-today"
              title="Meu Dia"
              description="O que precisa de atenção hoje — atrasados aparecem primeiro."
              action={
                <Button variant="ghost" size="sm" asChild aria-label="Ver todos os itens do dia">
                  <Link to="/">Ver todos <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              }
            >
              {loading.any && todayItems.length === 0 ? (
                <OperationsSkeleton />
              ) : todayItems.length === 0 ? (
                <OperationsEmptyState
                  title="Nada programado para hoje"
                  description="Quando uma atividade, publicação ou evento for marcado para hoje, ele aparecerá aqui."
                  actionLabel="Ir para a agenda"
                  actionHref="/"
                />
              ) : (
                <div className="space-y-1.5">
                  {todayItems.map((it) => <OperationsItemRow key={it.id} item={it} />)}
                </div>
              )}
            </OperationsSection>
          </SectionBoundary>

          {/* PENDÊNCIAS */}
          <SectionBoundary label="Pendências">
            <OperationsSection
              helpId="operations-pending"
              title="Pendências"
              description="Urgentes, bloqueadas e atrasadas — ordenadas por impacto."
              action={
                <Button variant="ghost" size="sm" asChild aria-label="Ver todas as pendências">
                  <Link to="/pendencias">Ver todas <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              }
            >
              <div
                className="mb-2 flex flex-wrap items-center gap-1"
                data-help-id="pending-filters"
                role="tablist"
                aria-label="Filtrar pendências"
              >
                {PENDING_FILTERS.map((f) => {
                  const active = pendingFilter === f.id;
                  const count =
                    f.id === "urgent" ? pendingCounts.urgent
                    : f.id === "blocked" ? pendingCounts.blocked
                    : f.id === "overdue" ? pendingCounts.overdue
                    : pendingBase.length;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPendingFilter(f.id)}
                      className={cn(
                        "text-[11px] rounded-full border px-2 py-0.5 transition-colors",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card hover:bg-accent border-border text-muted-foreground",
                      )}
                    >
                      {f.label}
                      <span className="ml-1 tabular-nums opacity-80">{count}</span>
                    </button>
                  );
                })}
              </div>
              {loading.any && overdueItems.length === 0 ? (
                <OperationsSkeleton />
              ) : overdueItems.length === 0 ? (
                <OperationsEmptyState
                  title="Nenhuma pendência encontrada"
                  description={
                    pendingFilter === "all"
                      ? "Não há itens urgentes, bloqueados ou atrasados no momento."
                      : "Nenhum item nesta categoria. Troque o filtro para ver outras pendências."
                  }
                />
              ) : (
                <div className="space-y-1.5">
                  {overdueItems.map((it) => (
                    <OperationsItemRow
                      key={it.id}
                      item={it}
                      hint={it.overdue && it.date ? `desde ${it.date}` : undefined}
                    />
                  ))}
                </div>
              )}
            </OperationsSection>
          </SectionBoundary>


          {/* APROVAÇÕES — estado educativo (Onda 6.1: sem workflow real dedicado) */}
          <SectionBoundary label="Aprovações">
            <OperationsSection
              helpId="operations-approvals"
              title="Aprovações"
              description="Trabalhos aguardando revisão ou decisão."
            >
              <OperationsEmptyState
                title="Aprovações ainda não estão configuradas"
                description="Quando o workflow de revisão estiver ativo, os itens aguardando decisão aparecerão aqui. Por enquanto, use o status Para revisar diretamente em cada post."
                actionLabel="Ver posts em revisão"
                actionHref="/"
              />
            </OperationsSection>
          </SectionBoundary>

          {/* EQUIPE */}
          <SectionBoundary label="Equipe">
            <OperationsSection
              helpId="operations-team"
              title="Equipe"
              description="Distribuição atual de itens em aberto. Use como apoio operacional, não como avaliação."
            >
              {loading.any && teamRows.length === 0 ? (
                <OperationsSkeleton />
              ) : teamRows.length === 0 ? (
                <OperationsEmptyState
                  title="Sem responsáveis atribuídos"
                  description="Ao definir responsáveis nos itens, a distribuição por pessoa aparecerá aqui."
                />
              ) : (
                <ul className="divide-y border rounded-md overflow-hidden">
                  {teamRows.map((row) => (
                    <li key={row.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                        {row.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="flex-1 min-w-0 truncate">{row.name}</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {row.open} aberto{row.open === 1 ? "" : "s"}
                      </span>
                      {row.overdue > 0 && (
                        <span
                          className="text-[11px] text-destructive font-medium tabular-nums"
                          aria-label={`${row.overdue} atrasado${row.overdue === 1 ? "" : "s"}`}
                        >
                          {row.overdue} atras.
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </OperationsSection>
          </SectionBoundary>

          {/* EVENTOS */}
          <SectionBoundary label="Próximos eventos">
            <OperationsSection
              helpId="operations-events"
              title="Próximos eventos"
              description="Coberturas e compromissos dos próximos 7 dias."
              action={
                <Button variant="ghost" size="sm" asChild aria-label="Ver agenda de eventos">
                  <Link to="/">Ver agenda <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              }
            >
              {loading.events && nextEvents.length === 0 ? (
                <OperationsSkeleton />
              ) : nextEvents.length === 0 ? (
                <OperationsEmptyState
                  title="Nenhum evento próximo"
                  description="Os eventos dos próximos dias aparecerão aqui."
                />
              ) : (
                <div className="space-y-1.5">
                  {nextEvents.map((e) => (
                    <Link
                      key={e.id}
                      to="/"
                      className="flex items-center gap-2.5 rounded-md border bg-card/40 px-3 py-2 text-sm hover:bg-accent/60 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
                      aria-label={`Abrir evento ${e.title}`}
                    >
                      <CalendarDays className="h-4 w-4 text-primary shrink-0" aria-hidden />
                      <span className="flex-1 min-w-0">
                        <span className="block truncate font-medium">{e.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                          <span>{e.date}</span>
                          {e.time && <span>{e.time}</span>}
                          {e.venue && <span className="truncate max-w-[10rem]">{e.venue}</span>}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </OperationsSection>
          </SectionBoundary>

          {/* ALERTAS */}
          <SectionBoundary label="Alertas">
            <OperationsSection
              helpId="operations-alerts"
              title="Alertas"
              description="Novidades e itens que precisam de atenção imediata."
              action={
                isAdmin ? (
                  <Button variant="ghost" size="sm" asChild aria-label="Abrir Central de Alertas">
                    <Link to="/alertas">Central de alertas <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
                  </Button>
                ) : undefined
              }
            >
              {alertsCount === 0 ? (
                <OperationsEmptyState
                  title="Nenhum alerta ativo"
                  description="A operação está sem alertas que precisam de atenção."
                />
              ) : (
                <div className="flex items-center gap-3 rounded-md border bg-amber-500/5 border-amber-500/40 px-3 py-3">
                  <BellRing className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden />
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-medium">
                      {alertsCount} novidade{alertsCount === 1 ? "" : "s"} desde a última visita
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Abra o sino de notificações ou a Central de Alertas para revisar.
                    </p>
                  </div>
                </div>
              )}
            </OperationsSection>
          </SectionBoundary>
        </div>

        {/* INDICADORES */}
        <SectionBoundary label="Indicadores">
          <OperationsSection
            helpId="operations-indicators"
            title="Indicadores da semana"
            description="Somatório de posts, produções e eventos programados para a semana atual."
          >
            {loading.any ? (
              <OperationsSkeleton rows={2} />
            ) : weekly.planned === 0 ? (
              <OperationsEmptyState
                title="Nenhum item planejado para esta semana"
                description="Quando itens forem programados para esta semana, os indicadores aparecerão aqui."
              />
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <IndicatorCell icon={<ClipboardCheck className="h-4 w-4" />} label="Planejados" value={weekly.planned} />
                  <IndicatorCell icon={<Activity className="h-4 w-4 text-emerald-500" />} label="Concluídos" value={weekly.done} />
                  <IndicatorCell icon={<Users2 className="h-4 w-4 text-destructive" />} label="Atrasados" value={weekly.overdue} />
                </div>
                <div>
                  <div className="flex items-baseline justify-between text-xs text-muted-foreground mb-1">
                    <span>Taxa de conclusão</span>
                    <span className="tabular-nums font-medium text-foreground">{Math.round(weekly.rate * 100)}%</span>
                  </div>
                  <Progress value={Math.round(weekly.rate * 100)} aria-label="Taxa de conclusão da semana" />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Inclui posts, produções, roteiros, dias de gravação e eventos com data dentro da semana atual.
                </p>
              </div>
            )}
          </OperationsSection>
        </SectionBoundary>
      </main>
    </div>
  );
}

function IndicatorCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-md border bg-card/50 py-2">
      <div className="flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
