import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, ChevronDown, CalendarIcon, Printer, Trash2, Copy,
  MoreHorizontal, LayoutGrid, List as ListIcon, Download, Filter, X,
  CircleDashed, CirclePlay, CircleCheck, CircleAlert, FileText, Video, ClipboardList,
  ClipboardCheck, Swords, Check, RotateCcw,
} from "lucide-react";
import { RpgSection } from "@/components/rpg/RpgSection";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDailyItems } from "@/hooks/use-daily-items";
import { DailyItemDialog } from "@/components/DailyItemDialog";
import { printDailyItem } from "@/lib/daily-print";
import { exportDailyItemsToCSV } from "@/lib/daily-export";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import {
  DAILY_KINDS, KIND_META, STATUS_META, deriveStatus, cardMeta, progressLabel,
  type DailyItem, type DailyKind, type DailyStatus,
} from "@/lib/daily";

interface Props { defaultUserName?: string; }

type DateFilter = "all" | "today" | "week" | "month" | "overdue" | "upcoming";
type SortKey = "date_desc" | "date_asc" | "progress_desc" | "progress_asc" | "title";
type ViewMode = "grid" | "list";

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const shiftISO = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const KIND_ICON_CLS: Record<DailyKind, { Icon: typeof Video; tint: string; accent: string }> = {
  production: { Icon: Video, tint: "bg-sky-500/10", accent: "text-sky-600 dark:text-sky-400" },
  script: { Icon: FileText, tint: "bg-violet-500/10", accent: "text-violet-600 dark:text-violet-400" },
  recording_day: { Icon: ClipboardList, tint: "bg-amber-500/10", accent: "text-amber-600 dark:text-amber-400" },
};

export function DailyView({ defaultUserName }: Props) {
  const { items, loading, deleteItem, duplicateItem, completeItem, uncompleteItem } = useDailyItems();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DailyItem | null>(null);
  const [dialogKind, setDialogKind] = useState<DailyKind>("production");
  const [section, setSection] = useState<"productions" | "rpg">("productions");

  // filtros
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | DailyKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | DailyStatus>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [responsibleFilter, setResponsibleFilter] = useState<string>("all");
  const [hideDone, setHideDone] = useState<boolean>(() => {
    try { return localStorage.getItem("zforce:daily:hideDone") === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("zforce:daily:hideDone", hideDone ? "1" : "0"); } catch { /* noop */ }
  }, [hideDone]);
  const [sort, setSort] = useState<SortKey>("date_desc");
  const [view, setView] = useState<ViewMode>("grid");

  // actions
  const [actionItem, setActionItem] = useState<DailyItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DailyItem | null>(null);

  const responsibleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) if (it.responsible?.trim()) set.add(it.responsible.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  // KPIs (calculado sobre TODOS os items — dashboard reflete o todo)
  const kpis = useMemo(() => {
    let total = items.length, inProgress = 0, done = 0, overdue = 0, upcoming = 0;
    const today = todayISO();
    const in7 = shiftISO(7);
    for (const it of items) {
      const st = deriveStatus(it);
      if (st === "in_progress" || st === "new") inProgress++;
      if (st === "done") done++;
      if (st === "overdue") overdue++;
      if (it.date >= today && it.date <= in7 && it.progress < 100) upcoming++;
    }
    return { total, inProgress, done, overdue, upcoming };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const today = todayISO();
    const in7 = shiftISO(7);
    const start = new Date(); const monthStart = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-01`;
    const monthEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0).toISOString().slice(0, 10);

    let arr = items.filter((it) => {
      if (kindFilter !== "all" && it.kind !== kindFilter) return false;
      const st = deriveStatus(it);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (hideDone && st === "done") return false;
      if (responsibleFilter !== "all" && (it.responsible ?? "") !== responsibleFilter) return false;
      if (dateFilter === "today" && it.date !== today) return false;
      if (dateFilter === "week" && !(it.date >= today && it.date <= in7)) return false;
      if (dateFilter === "month" && !(it.date >= monthStart && it.date <= monthEnd)) return false;
      if (dateFilter === "overdue" && st !== "overdue") return false;
      if (dateFilter === "upcoming" && !(it.date >= today && it.date <= in7 && it.progress < 100)) return false;
      if (q) {
        const hay = [it.title, it.responsible, it.notes, ...cardMeta(it)].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    arr = arr.slice().sort((a, b) => {
      if (sort === "date_desc") return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      if (sort === "date_asc") return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (sort === "progress_desc") return b.progress - a.progress;
      if (sort === "progress_asc") return a.progress - b.progress;
      return a.title.localeCompare(b.title);
    });
    return arr;
  }, [items, search, kindFilter, statusFilter, dateFilter, responsibleFilter, hideDone, sort]);

  const grouped = useMemo(() => {
    const map = new Map<DailyKind, DailyItem[]>();
    for (const k of DAILY_KINDS) map.set(k, []);
    for (const it of filtered) map.get(it.kind)!.push(it);
    return DAILY_KINDS.map((k) => ({ kind: k, items: map.get(k)! }));
  }, [filtered]);

  function openNew(kind: DailyKind) { setEditing(null); setDialogKind(kind); setOpen(true); }
  function openEdit(it: DailyItem) { setEditing(it); setDialogKind(it.kind); setOpen(true); }

  async function handleDuplicate(it: DailyItem) {
    try {
      const created = await duplicateItem(it.id);
      if (created) toast.success(`"${created.title}" criado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao duplicar.");
    }
  }

  async function handleComplete(it: DailyItem) {
    try {
      await completeItem(it.id);
      toast.success("Item concluído. Continua listado como registro.", {
        action: {
          label: "Desfazer",
          onClick: async () => {
            try { await uncompleteItem(it.id); toast.success("Conclusão desfeita."); }
            catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao desfazer."); }
          },
        },
        duration: 10000,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao concluir.");
    }
  }

  async function handleUncomplete(it: DailyItem) {
    try { await uncompleteItem(it.id); toast.success("Conclusão desfeita."); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao desfazer."); }
  }

  const activeFilterCount =
    (kindFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (dateFilter !== "all" ? 1 : 0) +
    (responsibleFilter !== "all" ? 1 : 0) +
    (hideDone ? 1 : 0);

  function clearFilters() {
    setKindFilter("all"); setStatusFilter("all"); setDateFilter("all");
    setResponsibleFilter("all"); setHideDone(false); setSearch("");
  }

  return (
    <div className="space-y-5">
      {/* ---------- SECTION SWITCH ---------- */}
      <div className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/60 backdrop-blur p-1 shadow-premium-sm">
        <button
          type="button"
          onClick={() => setSection("productions")}
          aria-pressed={section === "productions"}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            section === "productions" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5" /> Produções
        </button>
        <button
          type="button"
          onClick={() => setSection("rpg")}
          aria-pressed={section === "rpg"}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            section === "rpg" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Swords className="h-3.5 w-3.5" /> RPG ZFORCE
        </button>
      </div>

      {section === "rpg" ? (
        <RpgSection />
      ) : (
      <>
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Dia a Dia ZForce
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
              · {filtered.length}{filtered.length !== items.length ? ` de ${items.length}` : ""}
            </span>
          </h2>
          <p className="text-sm text-muted-foreground">Produções, roteiros e planejamento de gravação — tudo em um só lugar.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center border rounded-md p-0.5 bg-muted/40">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`px-2 py-1 rounded flex items-center gap-1 text-xs transition ${view === "grid" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              aria-pressed={view === "grid"}
              aria-label="Modo grade"
            ><LayoutGrid className="h-3.5 w-3.5" /> Grade</button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`px-2 py-1 rounded flex items-center gap-1 text-xs transition ${view === "list" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              aria-pressed={view === "list"}
              aria-label="Modo lista"
            ><ListIcon className="h-3.5 w-3.5" /> Lista</button>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportDailyItemsToCSV(filtered)}
            disabled={filtered.length === 0}
            title="Exportar CSV"
          >
            <Download className="h-4 w-4 sm:mr-1.5" /> <span className="hidden sm:inline">Exportar</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1.5" /> Novo
                <ChevronDown className="h-3.5 w-3.5 ml-1 opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {DAILY_KINDS.map((k) => {
                const m = KIND_META[k]; const Icon = m.icon;
                return (
                  <DropdownMenuItem key={k} onClick={() => openNew(k)}>
                    <Icon className={`h-4 w-4 mr-2 ${m.accent}`} /> {m.label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ---------- DASHBOARD KPIs ---------- */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <KpiCard
            label="Em andamento"
            value={kpis.inProgress}
            Icon={CirclePlay}
            active={statusFilter === "in_progress"}
            tint="from-sky-500/15 to-transparent"
            accent="text-sky-600 dark:text-sky-400"
            onClick={() => setStatusFilter(statusFilter === "in_progress" ? "all" : "in_progress")}
          />
          <KpiCard
            label="Próximos 7 dias"
            value={kpis.upcoming}
            Icon={CircleDashed}
            active={dateFilter === "upcoming"}
            tint="from-indigo-500/15 to-transparent"
            accent="text-indigo-600 dark:text-indigo-400"
            onClick={() => setDateFilter(dateFilter === "upcoming" ? "all" : "upcoming")}
          />
          <KpiCard
            label="Atrasados"
            value={kpis.overdue}
            Icon={CircleAlert}
            active={statusFilter === "overdue"}
            tint="from-destructive/15 to-transparent"
            accent="text-destructive"
            onClick={() => setStatusFilter(statusFilter === "overdue" ? "all" : "overdue")}
          />
          <KpiCard
            label="Concluídos"
            value={kpis.done}
            Icon={CircleCheck}
            active={statusFilter === "done"}
            tint="from-emerald-500/15 to-transparent"
            accent="text-emerald-600 dark:text-emerald-400"
            onClick={() => setStatusFilter(statusFilter === "done" ? "all" : "done")}
          />
        </div>
      )}

      {/* ---------- FILTROS ---------- */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur -mx-2 sm:mx-0 px-2 sm:px-0 py-2 border-b sm:border-b-0">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[180px] max-w-md">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar título, responsável, observações…"
              className="pl-8 h-9"
            />
          </div>
          <Select value={kindFilter} onValueChange={(v) => setKindFilter(v as any)}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              {DAILY_KINDS.map((k) => <SelectItem key={k} value={k}>{KIND_META[k].label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as DateFilter)}>
            <SelectTrigger className="w-[140px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as datas</SelectItem>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Próx. 7 dias</SelectItem>
              <SelectItem value="upcoming">Vem aí (7d)</SelectItem>
              <SelectItem value="month">Este mês</SelectItem>
              <SelectItem value="overdue">Atrasados</SelectItem>
            </SelectContent>
          </Select>
          {responsibleOptions.length > 0 && (
            <Select value={responsibleFilter} onValueChange={setResponsibleFilter}>
              <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="Responsável" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos responsáveis</SelectItem>
                {responsibleOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Data ↓ mais nova</SelectItem>
              <SelectItem value="date_asc">Data ↑ mais antiga</SelectItem>
              <SelectItem value="progress_desc">Progresso maior</SelectItem>
              <SelectItem value="progress_asc">Progresso menor</SelectItem>
              <SelectItem value="title">Título A→Z</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size="sm"
            variant={hideDone ? "default" : "outline"}
            onClick={() => setHideDone((v) => !v)}
            className="h-9"
          >
            <Filter className="h-3.5 w-3.5 mr-1.5" /> Ocultar concluídos
          </Button>
          {activeFilterCount > 0 && (
            <Button size="sm" variant="ghost" onClick={clearFilters} className="h-9 text-muted-foreground">
              <X className="h-3.5 w-3.5 mr-1" /> Limpar {activeFilterCount}
            </Button>
          )}
        </div>
      </div>

      {/* ---------- CONTENT ---------- */}
      {loading ? (
        <CardsSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={items.length > 0} onNew={openNew} onClear={clearFilters} />
      ) : view === "list" ? (
        <ListMode
          items={filtered}
          onOpen={openEdit}
          onDuplicate={handleDuplicate}
          onPrint={printDailyItem}
          onDelete={(it) => setConfirmDelete(it)}
          onComplete={handleComplete}
          onUncomplete={handleUncomplete}
        />
      ) : (
        <div className="space-y-6">
          {grouped.map((g) => {
            if (g.items.length === 0) return null;
            const meta = KIND_META[g.kind]; const Icon = meta.icon;
            return (
              <section key={g.kind}>
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  <span className={`h-6 w-6 rounded flex items-center justify-center ${meta.tint}`}>
                    <Icon className={`h-3.5 w-3.5 ${meta.accent}`} />
                  </span>
                  {meta.label}
                  <span className="text-muted-foreground/70">· {g.items.length}</span>
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((it) => (
                    <DailyCard
                      key={it.id}
                      item={it}
                      onOpen={openEdit}
                      onHold={setActionItem}
                      onDuplicate={handleDuplicate}
                      onPrint={printDailyItem}
                      onDelete={(x) => setConfirmDelete(x)}
                      onComplete={handleComplete}
                      onUncomplete={handleUncomplete}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <DailyItemDialog
        open={open}
        onOpenChange={setOpen}
        item={editing}
        defaultKind={dialogKind}
        defaultUserName={defaultUserName}
      />

      {/* Long-press action menu (mobile) */}
      <AlertDialog open={!!actionItem} onOpenChange={(v) => { if (!v) setActionItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{actionItem?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              O que você quer fazer com este {actionItem ? KIND_META[actionItem.kind].short.toLowerCase() : "item"}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2">
            <Button variant="outline" onClick={() => { if (actionItem) openEdit(actionItem); setActionItem(null); }}>
              Editar
            </Button>
            <Button variant="outline" onClick={() => { if (actionItem) handleDuplicate(actionItem); setActionItem(null); }}>
              <Copy className="h-4 w-4 mr-2" /> Duplicar
            </Button>
            <Button variant="outline" onClick={() => { if (actionItem) printDailyItem(actionItem); setActionItem(null); }}>
              <Printer className="h-4 w-4 mr-2" /> Imprimir
            </Button>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => { setConfirmDelete(actionItem); setActionItem(null); }}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Excluir
            </Button>
          </div>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{confirmDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!confirmDelete) return;
                try { await deleteItem(confirmDelete.id); toast.success("Checklist excluído."); }
                catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao excluir."); }
                finally { setConfirmDelete(null); }
              }}
            >Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </>
      )}
    </div>
  );
}

/* ================================================================
 * KPI CARD
 * ================================================================ */
function KpiCard({
  label, value, Icon, tint, accent, active, onClick,
}: {
  label: string; value: number; Icon: typeof CircleAlert; tint: string; accent: string;
  active: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-lg border bg-gradient-to-br ${tint} p-3 hover:shadow-md transition group ${
        active ? "ring-2 ring-primary/60 border-primary/50" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
    </button>
  );
}

/* ================================================================
 * EMPTY STATE
 * ================================================================ */
function EmptyState({
  hasAny, onNew, onClear,
}: { hasAny: boolean; onNew: (k: DailyKind) => void; onClear: () => void }) {
  if (hasAny) {
    return (
      <div className="bg-card border rounded-lg p-8 text-center">
        <p className="text-sm text-muted-foreground mb-3">Nenhum checklist corresponde aos filtros.</p>
        <Button size="sm" variant="outline" onClick={onClear}><X className="h-3.5 w-3.5 mr-1.5" /> Limpar filtros</Button>
      </div>
    );
  }
  return (
    <div className="bg-card border rounded-lg p-6 sm:p-8">
      <div className="text-center mb-5">
        <h3 className="font-semibold text-base">Comece pelo tipo mais próximo do que você precisa:</h3>
        <p className="text-sm text-muted-foreground mt-1">Cada checklist te leva do zero à publicação.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {DAILY_KINDS.map((k) => {
          const m = KIND_META[k]; const Icon = m.icon;
          return (
            <button
              key={k}
              onClick={() => onNew(k)}
              className={`text-left border rounded-lg p-4 hover:shadow-md hover:border-primary/50 transition group`}
            >
              <span className={`inline-flex h-9 w-9 rounded-md items-center justify-center ${m.tint} mb-2`}>
                <Icon className={`h-4 w-4 ${m.accent}`} />
              </span>
              <div className="font-semibold text-sm group-hover:text-primary transition">{m.label}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {k === "production" && "Checklist completo de equipamentos, configuração e finalização."}
                {k === "script" && "Roteiro, atores convidados e checklist de escrita."}
                {k === "recording_day" && "Local, horários e vídeos a gravar no dia."}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ================================================================
 * DAILY CARD (grid)
 * ================================================================ */
function DailyCard({
  item, onOpen, onHold, onDuplicate, onPrint, onDelete, onComplete, onUncomplete,
}: {
  item: DailyItem;
  onOpen: (it: DailyItem) => void;
  onHold: (it: DailyItem) => void;
  onDuplicate: (it: DailyItem) => void;
  onPrint: (it: DailyItem) => void;
  onDelete: (it: DailyItem) => void;
  onComplete: (it: DailyItem) => void;
  onUncomplete: (it: DailyItem) => void;
}) {
  const status = deriveStatus(item);
  const stMeta = STATUS_META[status];
  const kindMeta = KIND_META[item.kind];
  const dateFmt = new Date(item.date + "T00:00:00").toLocaleDateString("pt-BR");
  const label = progressLabel(item.kind, item.data);
  const metaTokens = cardMeta(item);

  const holdTimer = useRef<number | null>(null);
  const heldRef = useRef(false);
  const startHold = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    heldRef.current = false;
    holdTimer.current = window.setTimeout(() => { heldRef.current = true; onHold(item); }, 500);
  };
  const cancelHold = () => {
    if (holdTimer.current !== null) { window.clearTimeout(holdTimer.current); holdTimer.current = null; }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => { if (!heldRef.current) onOpen(item); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(item); } }}
      onContextMenu={(e) => { e.preventDefault(); onHold(item); }}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={`relative text-left bg-card border rounded-lg p-3 hover:shadow-md hover:border-primary/50 transition group select-none cursor-pointer ${stMeta.ring} ${item.completed ? "opacity-70" : ""}`}
    >
      {/* ⋯ menu + ✓ */}
      <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
        {item.completed ? (
          <Button
            size="icon" variant="ghost" className="h-7 w-7 text-emerald-600"
            aria-label="Desfazer conclusão"
            onClick={(e) => { e.stopPropagation(); onUncomplete(item); }}
          ><RotateCcw className="h-3.5 w-3.5" /></Button>
        ) : (
          <Button
            size="icon" variant="ghost" className="h-7 w-7 text-emerald-700 hover:bg-emerald-500/10"
            aria-label="Marcar como concluído"
            onClick={(e) => { e.stopPropagation(); onComplete(item); }}
          ><Check className="h-4 w-4" /></Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Ações">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuItem onSelect={() => onOpen(item)}>Editar</DropdownMenuItem>
            {item.completed ? (
              <DropdownMenuItem onSelect={() => onUncomplete(item)}>
                <RotateCcw className="h-4 w-4 mr-2" /> Desfazer conclusão
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => onComplete(item)}>
                <Check className="h-4 w-4 mr-2" /> Marcar como concluído
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => onDuplicate(item)}><Copy className="h-4 w-4 mr-2" /> Duplicar</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onPrint(item)}><Printer className="h-4 w-4 mr-2" /> Imprimir</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onDelete(item)} className="text-destructive focus:text-destructive">
              <Trash2 className="h-4 w-4 mr-2" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-start justify-between gap-2 mb-2 pr-8">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className={`inline-flex h-4 w-4 rounded items-center justify-center ${kindMeta.tint}`}>
              <kindMeta.icon className={`h-2.5 w-2.5 ${kindMeta.accent}`} />
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${stMeta.cls} inline-flex items-center gap-1`}>
              <span className={`h-1.5 w-1.5 rounded-full ${stMeta.dot}`} />
              {stMeta.short}
            </span>
          </div>
          <h4 className={`font-semibold text-sm leading-tight group-hover:text-primary transition line-clamp-2 ${item.completed ? "line-through text-muted-foreground" : ""}`}>
            {item.completed && <Check className="inline h-3.5 w-3.5 mr-1 text-emerald-600" />}
            {item.title}
          </h4>
          {item.completed && item.completed_at && (
            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
              ✓ Concluído {new Date(item.completed_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1 flex-wrap">
            <CalendarIcon className="h-3 w-3" />
            <span className={status === "overdue" ? "text-destructive font-medium" : ""}>{dateFmt}</span>
            {item.responsible && <span>· {item.responsible}</span>}
            {metaTokens.map((t) => <span key={t}>· {t}</span>)}
          </div>
        </div>
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${kindMeta.tint} ${kindMeta.accent} shrink-0`}>
          {label}
        </span>
      </div>
      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${item.progress >= 100 ? "bg-emerald-500" : status === "overdue" ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${item.progress}%` }}
        />
      </div>
      {item.notes && <p className="text-[11px] text-muted-foreground/80 mt-2 line-clamp-2">{item.notes}</p>}
    </div>
  );
}

/* ================================================================
 * LIST MODE
 * ================================================================ */
function ListMode({
  items, onOpen, onDuplicate, onPrint, onDelete, onComplete, onUncomplete,
}: {
  items: DailyItem[];
  onOpen: (it: DailyItem) => void;
  onDuplicate: (it: DailyItem) => void;
  onPrint: (it: DailyItem) => void;
  onDelete: (it: DailyItem) => void;
  onComplete: (it: DailyItem) => void;
  onUncomplete: (it: DailyItem) => void;
}) {
  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <div className="grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto_auto] gap-3 px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold border-b bg-muted/30">
        <span>Tipo</span>
        <span>Título</span>
        <span className="hidden sm:inline">Responsável</span>
        <span className="hidden sm:inline">Data</span>
        <span className="hidden sm:inline text-right">Progresso</span>
        <span></span>
      </div>
      <ul className="divide-y">
        {items.map((it) => {
          const status = deriveStatus(it);
          const st = STATUS_META[status];
          const km = KIND_ICON_CLS[it.kind];
          return (
            <li key={it.id} className={`grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto_auto] items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition group ${status === "overdue" ? "bg-destructive/[0.03]" : ""}`}>
              <button
                onClick={() => onOpen(it)}
                className={`h-7 w-7 rounded-md flex items-center justify-center ${km.tint}`}
                aria-label={KIND_META[it.kind].label}
              >
                <km.Icon className={`h-3.5 w-3.5 ${km.accent}`} />
              </button>
              <button onClick={() => onOpen(it)} className="min-w-0 text-left">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-sm truncate group-hover:text-primary transition">{it.title}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${st.cls} inline-flex items-center gap-1`}>
                    <span className={`h-1 w-1 rounded-full ${st.dot}`} />{st.short}
                  </span>
                </div>
                <div className="sm:hidden text-[11px] text-muted-foreground truncate">
                  {new Date(it.date + "T00:00:00").toLocaleDateString("pt-BR")}
                  {it.responsible && ` · ${it.responsible}`} · {it.progress}%
                </div>
              </button>
              <span className="hidden sm:block text-sm text-muted-foreground truncate">{it.responsible ?? "—"}</span>
              <span className={`hidden sm:block text-sm ${status === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                {new Date(it.date + "T00:00:00").toLocaleDateString("pt-BR")}
              </span>
              <div className="hidden sm:flex items-center gap-2 min-w-[100px]">
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full ${it.progress >= 100 ? "bg-emerald-500" : status === "overdue" ? "bg-destructive" : "bg-primary"}`} style={{ width: `${it.progress}%` }} />
                </div>
                <span className="text-xs text-muted-foreground tabular-nums w-9 text-right">{it.progress}%</span>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Ações">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onOpen(it)}>Editar</DropdownMenuItem>
                  {it.completed ? (
                    <DropdownMenuItem onSelect={() => onUncomplete(it)}>
                      <RotateCcw className="h-4 w-4 mr-2" /> Desfazer conclusão
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onSelect={() => onComplete(it)}>
                      <Check className="h-4 w-4 mr-2" /> Marcar como concluído
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => onDuplicate(it)}><Copy className="h-4 w-4 mr-2" /> Duplicar</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onPrint(it)}><Printer className="h-4 w-4 mr-2" /> Imprimir</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => onDelete(it)} className="text-destructive focus:text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" /> Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
