/**
 * Onda 6.3 — Visão Completa de Pendências.
 *
 * Página derivada, sem persistência própria. Consome usePendingItems, que
 * reutiliza useOperationsPanel (mesmo fetch/subscriptions dos módulos
 * originais). Ações ainda abrem os módulos de origem porque os dialogs
 * atuais não são endereçáveis por ID sem refactor grande — ver
 * "Critérios de parada" da Onda 6.3.
 */

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Filter as FilterIcon,
  Search as SearchIcon,
  X,
} from "lucide-react";
import { OverdueCheckInDialog } from "@/components/pendencias/OverdueCheckInDialog";
import { RescheduleDialog } from "@/components/pendencias/RescheduleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { HelpButton } from "@/components/help";
import { PriorityBadge, BlockedBadge } from "@/components/operational";
import { formatBlockedReason } from "@/lib/operational-priority";
import { OperationsSkeleton } from "@/components/operations-panel/OperationsSkeleton";
import { usePendingItems } from "@/hooks/use-pending-items";
import type { OperationItem } from "@/components/operations-panel/types";
import {
  collectPendingResponsibles,
  computePendingSummary,
  countActiveFilters,
  EMPTY_PENDING_FILTERS,
  filterPendingItems,
  parsePendingQueryParams,
  searchPendingItems,
  sortPendingItems,
  type PendingFilters,
  type PendingSituationFilter,
  type PendingSort,
} from "@/lib/pending-items";

const log = createLogger("pending-items");

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const SITUATION_OPTIONS: { id: PendingSituationFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "urgent", label: "Urgentes" },
  { id: "blocked", label: "Bloqueadas" },
  { id: "overdue", label: "Atrasadas" },
  { id: "unassigned", label: "Sem responsável" },
  { id: "undated", label: "Sem data" },
];

const SORT_OPTIONS: { id: PendingSort; label: string }[] = [
  { id: "importance", label: "Mais importantes" },
  { id: "overdue-desc", label: "Mais atrasados" },
  { id: "due-asc", label: "Prazo mais próximo" },
  { id: "responsible", label: "Responsável" },
  { id: "title", label: "Título" },
];

export default function PendingItems() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const today = todayISO();

  const { items, loading } = usePendingItems();

  // Filtros iniciais vindos da URL (ignora valores inválidos).
  const initialFromUrl = useMemo(() => parsePendingQueryParams(searchParams), [searchParams]);
  const [filters, setFilters] = useState<PendingFilters>(() => ({
    ...EMPTY_PENDING_FILTERS,
    ...initialFromUrl,
  }));
  const [sort, setSort] = useState<PendingSort>("importance");
  const [showFilters, setShowFilters] = useState(false);
  const deferredSearch = useDeferredValue(filters.search);

  // Reage a mudanças no querystring vindas do Painel.
  useEffect(() => {
    const parsed = parsePendingQueryParams(searchParams);
    if (Object.keys(parsed).length > 0) {
      setFilters((prev) => ({ ...prev, ...parsed }));
    }
  }, [searchParams]);

  const responsibles = useMemo(() => collectPendingResponsibles(items), [items]);
  const summary = useMemo(() => computePendingSummary(items), [items]);

  const filtered = useMemo(() => {
    try {
      const bySearch = searchPendingItems(items, deferredSearch);
      const byFilters = filterPendingItems(bySearch, { ...filters, search: deferredSearch });
      return sortPendingItems(byFilters, sort, today);
    } catch (err) {
      log.error("falha ao filtrar/ordenar pendências", err);
      return [];
    }
  }, [items, deferredSearch, filters, sort, today]);

  // ATRASADAS ficam SEMPRE em uma seção exclusiva no topo e são removidas
  // das outras listagens para não se perderem no meio do resto.
  const overdueItems = useMemo(() => filtered.filter((i) => i.overdue), [filtered]);
  const otherItems = useMemo(() => filtered.filter((i) => !i.overdue), [filtered]);

  const [checkinTarget, setCheckinTarget] = useState<OperationItem | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<OperationItem | null>(null);

  const activeCount = countActiveFilters({ ...filters, search: deferredSearch });

  const setSituation = useCallback((situation: PendingSituationFilter) => {
    setFilters((prev) => ({ ...prev, situation }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_PENDING_FILTERS);
  }, []);

  const openItem = useCallback((item: OperationItem) => {
    // Dialogs atuais não são endereçáveis por ID — navegamos para o módulo.
    if (item.source === "post") {
      navigate("/");
    } else if (item.source === "daily") {
      navigate("/");
    } else {
      log.warn("origem desconhecida ao abrir pendência", item.source);
    }
  }, [navigate]);

  const openCheckin = useCallback((item: OperationItem) => {
    setCheckinTarget(item);
  }, []);

  const openReschedule = useCallback((item: OperationItem) => {
    setRescheduleTarget(item);
  }, []);

  const todayLabel = useMemo(
    () => format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR }),
    [],
  );

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card/50 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2">
          <BackHomeButtons />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold leading-tight">Pendências</h1>
            <p className="hidden sm:block text-xs text-muted-foreground truncate">
              {todayLabel} · encontre o que está atrasado, urgente ou bloqueado.
            </p>
          </div>
          <Badge variant="secondary" className="tabular-nums" aria-label={`${summary.total} pendências no total`}>
            {summary.total}
          </Badge>
          <HelpButton topicId="pending-items" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-4 space-y-4">
        {/* KPIs / Resumo */}
        <section
          aria-label="Resumo das pendências"
          className="grid grid-cols-2 md:grid-cols-5 gap-2"
          data-help-id="pending-summary"
        >
          <SummaryChip label="Total" value={summary.total} active={filters.situation === "all"} onClick={() => setSituation("all")} />
          <SummaryChip label="Urgentes" value={summary.urgent} tone="danger" active={filters.situation === "urgent"} onClick={() => setSituation("urgent")} />
          <SummaryChip label="Bloqueadas" value={summary.blocked} tone="warning" active={filters.situation === "blocked"} onClick={() => setSituation("blocked")} />
          <SummaryChip label="Atrasadas" value={summary.overdue} tone="danger" active={filters.situation === "overdue"} onClick={() => setSituation("overdue")} />
          <SummaryChip label="Sem responsável" value={summary.unassigned} active={filters.situation === "unassigned"} onClick={() => setSituation("unassigned")} />
        </section>

        {/* Busca + Filtros */}
        <section
          className="rounded-lg border bg-card p-3 space-y-3"
          aria-label="Busca e filtros"
        >
          <div className="grid gap-2 md:grid-cols-[1fr_auto] items-start">
            <div className="relative" data-help-id="pending-search">
              <SearchIcon className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder="Buscar por título, responsável, motivo ou próxima ação"
                className="pl-8 pr-8"
                aria-label="Buscar pendências"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, search: "" }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Limpar busca"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={showFilters ? "secondary" : "outline"}
                size="sm"
                className="md:hidden"
                onClick={() => setShowFilters((v) => !v)}
                aria-expanded={showFilters}
                aria-controls="pending-filters-grid"
              >
                <FilterIcon className="h-4 w-4 mr-1" aria-hidden />
                Filtros{activeCount > 0 ? ` (${activeCount})` : ""}
              </Button>
              <Select value={sort} onValueChange={(v) => setSort(v as PendingSort)}>
                <SelectTrigger className="flex-1 md:w-[180px] md:flex-none" aria-label="Ordenar por">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearFilters} aria-label="Limpar filtros">
                  <X className="h-4 w-4 mr-1" /> Limpar
                </Button>
              )}
            </div>
          </div>

          <div
            id="pending-filters-grid"
            className={cn("gap-2 md:grid md:grid-cols-4", showFilters ? "grid" : "hidden")}
            data-help-id="pending-filters"
          >
            <FilterLabel label="Situação">
              <Select value={filters.situation} onValueChange={(v) => setSituation(v as PendingSituationFilter)}>
                <SelectTrigger aria-label="Situação"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SITUATION_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterLabel>

            <FilterLabel label="Prioridade">
              <Select value={filters.priority} onValueChange={(v) => setFilters((p) => ({ ...p, priority: v as PendingFilters["priority"] }))}>
                <SelectTrigger aria-label="Prioridade"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="low">Baixa</SelectItem>
                </SelectContent>
              </Select>
            </FilterLabel>

            <FilterLabel label="Origem">
              <Select value={filters.source} onValueChange={(v) => setFilters((p) => ({ ...p, source: v as PendingFilters["source"] }))}>
                <SelectTrigger aria-label="Origem"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="post">Agenda / Posts</SelectItem>
                  <SelectItem value="daily">Dia a Dia</SelectItem>
                </SelectContent>
              </Select>
            </FilterLabel>

            <FilterLabel label="Responsável">
              <Select value={filters.responsible} onValueChange={(v) => setFilters((p) => ({ ...p, responsible: v }))}>
                <SelectTrigger aria-label="Responsável"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {responsibles.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterLabel>
          </div>

          {activeCount > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]" aria-label="Filtros ativos">
              <FilterIcon className="h-3 w-3 text-muted-foreground" aria-hidden />
              <span className="text-muted-foreground">
                {activeCount} filtro{activeCount === 1 ? "" : "s"} · mostrando {filtered.length} de {summary.total}
              </span>
            </div>
          )}
        </section>

        {/* SEÇÃO EXCLUSIVA — ATRASADAS (isolada do resto, com check-in) */}
        {overdueItems.length > 0 && (
          <section
            aria-label="Pendências atrasadas"
            className="rounded-lg border border-destructive/40 bg-destructive/[0.04] p-3 space-y-2"
          >
            <header className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden />
              <h2 className="text-sm font-semibold text-destructive">
                Atrasadas — precisam de check-in
              </h2>
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                {overdueItems.length}
              </span>
            </header>
            <p className="text-[11px] text-muted-foreground">
              Clique em <strong>Check-in</strong> para confirmar a conclusão. Você vai digitar sua senha e todos os usuários da equipe serão avisados por e-mail.
            </p>
            <ul className="space-y-1.5">
              {overdueItems.map((it) => (
                <OverduePendingRow
                  key={it.id}
                  item={it}
                  today={today}
                  onOpen={openItem}
                  onCheckin={openCheckin}
                  onReschedule={openReschedule}
                />
              ))}
            </ul>
          </section>
        )}

        {/* Lista principal (sem atrasadas) */}
        <section aria-label="Lista de pendências" data-help-id="pending-list">
          {loading.any && items.length === 0 ? (
            <OperationsSkeleton rows={6} />
          ) : filtered.length === 0 ? (
            <EmptyState hasFilters={activeCount > 0} onClear={clearFilters} />
          ) : otherItems.length === 0 && overdueItems.length > 0 ? (
            <div className="rounded-lg border bg-card px-6 py-6 text-center text-sm text-muted-foreground">
              Todas as pendências restantes estão na seção "Atrasadas" acima.
            </div>
          ) : (
            <ul className="space-y-1.5" data-help-id="pending-item-actions">
              {otherItems.map((it) => (
                <PendingRow key={it.id} item={it} today={today} onOpen={openItem} />
              ))}
            </ul>
          )}
        </section>
      </main>

      <OverdueCheckInDialog
        item={checkinTarget}
        onClose={() => setCheckinTarget(null)}
      />
      <RescheduleDialog
        item={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
      />
    </div>
  );
}

/* ============================ Subcomponentes ============================ */

interface SummaryChipProps {
  label: string;
  value: number;
  tone?: "default" | "danger" | "warning";
  active?: boolean;
  onClick?: () => void;
}

const SummaryChip = memo(function SummaryChip({ label, value, tone = "default", active, onClick }: SummaryChipProps) {
  const toneCls =
    tone === "danger" ? "text-destructive" : tone === "warning" ? "text-warning" : "text-foreground";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-lg border bg-card px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active ? "border-primary ring-1 ring-primary/40" : "hover:border-primary/40 hover:bg-accent/40",
      )}
    >
      <div className={cn("text-2xl font-bold tabular-nums", toneCls)}>{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </button>
  );
});

function FilterLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">{label}</span>
      {children}
    </label>
  );
}

interface PendingRowProps {
  item: OperationItem;
  today: string;
  onOpen: (i: OperationItem) => void;
}

const PendingRow = memo(function PendingRow({ item, today, onOpen }: PendingRowProps) {
  const daysLate = item.overdue && item.date ? daysBetween(item.date, today) : 0;
  const blockedShort = item.isBlocked ? formatBlockedReason(item.blockedReason, 80) : "";
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={cn(
          "w-full text-left flex items-start gap-3 rounded-md border bg-card/50 px-3 py-2.5",
          "hover:bg-accent/60 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors",
        )}
        aria-label={`Abrir ${item.title} em ${item.sourceLabel}`}
      >
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-1.5 flex-wrap">
            <span className="font-medium truncate">{item.title}</span>
            <PriorityBadge priority={item.priority} />
            {item.isBlocked && <BlockedBadge reason={item.blockedReason} />}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
            <span className="uppercase tracking-wide">{item.sourceLabel}</span>
            {item.date ? <span>{item.date}</span> : <span className="italic">sem data</span>}
            {item.responsible ? <span className="truncate max-w-[10rem]">{item.responsible}</span> : <span className="italic">sem responsável</span>}
            {daysLate > 0 && (
              <span className="text-destructive font-medium">
                atrasado há {daysLate} dia{daysLate === 1 ? "" : "s"}
              </span>
            )}
          </span>
          {item.isBlocked && blockedShort && (
            <span className="mt-1 block text-[11px] text-destructive/90" title={item.blockedReason ?? undefined}>
              Motivo: {blockedShort}
            </span>
          )}
          {item.nextAction && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground" title={item.nextAction}>
              Próxima ação: {item.nextAction}
            </span>
          )}
          {item.unblockExpectedAt && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              Previsão de desbloqueio: {item.unblockExpectedAt}
            </span>
          )}
        </span>
        <ArrowRight aria-hidden className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60" />
      </button>
    </li>
  );
});

interface OverduePendingRowProps extends PendingRowProps {
  onCheckin: (i: OperationItem) => void;
  onReschedule: (i: OperationItem) => void;
}

const OverduePendingRow = memo(function OverduePendingRow({
  item, today, onOpen, onCheckin, onReschedule,
}: OverduePendingRowProps) {
  const daysLate = item.date ? daysBetween(item.date, today) : 0;
  return (
    <li className="flex items-start gap-2 rounded-md border border-destructive/40 bg-card px-3 py-2.5">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive rounded"
        aria-label={`Abrir ${item.title}`}
      >
        <span className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium truncate">{item.title}</span>
          <PriorityBadge priority={item.priority} />
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="uppercase tracking-wide">{item.sourceLabel}</span>
          {item.date && <span>{item.date}</span>}
          {item.responsible && <span className="truncate max-w-[10rem]">{item.responsible}</span>}
          <span className="text-destructive font-semibold">
            atrasado há {daysLate} dia{daysLate === 1 ? "" : "s"}
          </span>
        </span>
      </button>
      <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onReschedule(item)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium",
            "border border-input bg-background hover:bg-accent transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          )}
          aria-label={`Mudar data de ${item.title}`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Mudar data
        </button>
        <button
          type="button"
          onClick={() => onCheckin(item)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium",
            "bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive",
          )}
          aria-label={`Fazer check-in em ${item.title}`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Check-in
        </button>
      </div>
    </li>
  );
});

function EmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <div className="rounded-lg border bg-card px-6 py-10 text-center">
      <h2 className="text-base font-semibold">Nenhuma pendência encontrada</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {hasFilters
          ? "Não há itens que combinem com os filtros atuais."
          : "Não há itens urgentes, bloqueados, atrasados ou incompletos no momento."}
      </p>
      <div className="mt-3">
        {hasFilters ? (
          <Button variant="secondary" size="sm" onClick={onClear}>Limpar filtros</Button>
        ) : (
          <Button variant="secondary" size="sm" asChild>
            <Link to="/painel">Voltar ao Painel</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function daysBetween(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00`);
  const tb = Date.parse(`${b}T00:00:00`);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return 0;
  return Math.max(0, Math.round((tb - ta) / 86_400_000));
}
