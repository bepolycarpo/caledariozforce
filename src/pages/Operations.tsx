import { useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import {
  Plus, Filter, X, ArrowLeft, Target, AlertTriangle, User as UserIcon,
  Clock, Calendar as CalendarIcon, CheckCircle2, RotateCcw, MoreHorizontal,
  ChevronRight, Trash2, Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useOperations, OPS_LABELS, type OpsHorizon, type OpsMission, type OpsStatus, type OpsPriority } from "@/hooks/use-operations";
import { MissionDialog } from "@/components/operations/MissionDialog";
import { MissionsPanel } from "@/components/rpg/MissionsPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const HORIZONS: OpsHorizon[] = ["short", "medium", "long"];
const HORIZON_HINT: Record<OpsHorizon, string> = {
  short: "até 7 dias",
  medium: "até 30 dias",
  long: "mais de 30 dias",
};

const PRIORITY_CLS: Record<OpsPriority, string> = {
  low: "bg-muted text-muted-foreground",
  normal: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  high: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  urgent: "bg-destructive/15 text-destructive",
};

const STATUS_DOT: Record<OpsStatus, string> = {
  todo: "bg-muted-foreground/60",
  in_progress: "bg-sky-500",
  waiting: "bg-amber-500",
  blocked: "bg-destructive",
  done: "bg-emerald-500",
  canceled: "bg-muted-foreground/40",
};

type Tab = "active" | "done";

export default function Operations() {
  const { user } = useAuth();
  const ops = useOperations();
  const [tab, setTab] = useState<Tab>("active");
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState<"all" | "me">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | OpsPriority>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<OpsMission | null>(null);
  const [completing, setCompleting] = useState<OpsMission | null>(null);
  const [note, setNote] = useState("");

  const list = tab === "done" ? ops.done : ops.active;
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return list.filter((m) => {
      if (ownerFilter === "me" && m.owner_id !== user?.id) return false;
      if (priorityFilter !== "all" && m.priority !== priorityFilter) return false;
      if (q && !(m.title.toLowerCase().includes(q) || (m.description ?? "").toLowerCase().includes(q))) return false;
      return true;
    });
  }, [list, search, ownerFilter, priorityFilter, user]);

  const byHorizon = useMemo(() => {
    const m = new Map<OpsHorizon, OpsMission[]>();
    for (const h of HORIZONS) m.set(h, []);
    for (const it of filtered) m.get(it.horizon)?.push(it);
    return m;
  }, [filtered]);

  const activeFilters = (ownerFilter !== "all" ? 1 : 0) + (priorityFilter !== "all" ? 1 : 0) + (search ? 1 : 0);

  function openNew(horizon: OpsHorizon = "short") {
    setEditing({ id: "", title: "", horizon, status: "todo", priority: "normal", complexity: "medium" } as unknown as OpsMission);
    setDialogOpen(true);
  }

  async function doComplete() {
    if (!completing) return;
    try {
      await ops.complete(completing.id, note.trim() || null);
      const id = completing.id;
      toast.success("Missão concluída. Disponível em Missões Concluídas.", {
        action: {
          label: "Desfazer",
          onClick: async () => {
            try { await ops.reopen(id); toast.success("Reaberta."); }
            catch (err) { toast.error(err instanceof Error ? err.message : "Erro."); }
          },
        },
        duration: 10000,
      });
      setCompleting(null); setNote("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao concluir.");
    }
  }

  const pendingTopics = completing ? completing.topics.filter((t) => !t.done).length : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft className="h-4 w-4 mr-1.5" />Voltar</Link></Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" /> Central de Operações ZFORCE
            </h1>
            <p className="text-xs text-muted-foreground">Missões estratégicas com prazo, status e prioridade próprios. Concluir arquiva sem apagar.</p>
          </div>
          <Button size="sm" onClick={() => openNew("short")}>
            <Plus className="h-4 w-4 mr-1.5" /> Nova missão
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-4">
        {/* Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Counter label="Ativas" value={ops.active.length} tone="primary" />
          <Counter label="Atrasadas" value={ops.overdue.length} tone="destructive" />
          <Counter label="Minhas" value={ops.active.filter((m) => m.owner_id === user?.id).length} tone="sky" />
          <Counter label="Concluídas" value={ops.done.length} tone="emerald" onClick={() => setTab("done")} />
        </div>

        {/* Tabs + help */}
        <div className="flex items-center gap-2 border-b">
          <button
            type="button" onClick={() => setTab("active")} aria-pressed={tab === "active"}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${tab === "active" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >Ativas</button>
          <button
            type="button" onClick={() => setTab("done")} aria-pressed={tab === "done"}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${tab === "done" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >Concluídas <Badge variant="secondary" className="ml-1">{ops.done.length}</Badge></button>
        </div>

        <p className="text-xs text-muted-foreground bg-muted/30 border rounded-md px-3 py-2">
          <strong>Prazo</strong> indica quando a missão deve acontecer. <strong>Status</strong> indica como o trabalho está avançando.
        </p>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar missão…" className="h-9 max-w-xs"
          />
          <Select value={ownerFilter} onValueChange={(v) => setOwnerFilter(v as "all" | "me")}>
            <SelectTrigger className="h-9 w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos donos</SelectItem>
              <SelectItem value="me">Só minhas</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as "all" | OpsPriority)}>
            <SelectTrigger className="h-9 w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas prioridades</SelectItem>
              {(["urgent","high","normal","low"] as OpsPriority[]).map((p) => (
                <SelectItem key={p} value={p}>{OPS_LABELS.priority[p]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {activeFilters > 0 && (
            <Button size="sm" variant="ghost" className="h-9" onClick={() => { setSearch(""); setOwnerFilter("all"); setPriorityFilter("all"); }}>
              <X className="h-3.5 w-3.5 mr-1" /> Limpar
            </Button>
          )}
        </div>

        {/* Columns / list */}
        {ops.loading ? (
          <div className="text-sm text-muted-foreground py-10 text-center">Carregando missões…</div>
        ) : tab === "done" ? (
          <DoneList items={filtered} onReopen={async (m) => { try { await ops.reopen(m.id); toast.success("Reaberta."); } catch (e) { toast.error(e instanceof Error ? e.message : "Erro."); } }} onOpen={(m) => { setEditing(m); setDialogOpen(true); }} />
        ) : (
          <>
            {/* Mobile: seletor por horizonte */}
            <div className="md:hidden">
              <MobileHorizonSwitcher
                byHorizon={byHorizon}
                onNew={openNew}
                onOpen={(m) => { setEditing(m); setDialogOpen(true); }}
                onComplete={(m) => { setCompleting(m); setNote(""); }}
                onMove={async (m, target) => { if (target === m.horizon) return; try { await ops.move(m.id, target); } catch (e) { toast.error(e instanceof Error ? e.message : "Erro."); } }}
                onDropId={async (id, target) => { const m = ops.missions.find((x) => x.id === id); if (!m || m.horizon === target) return; try { await ops.move(id, target); } catch (e) { toast.error(e instanceof Error ? e.message : "Erro."); } }}
              />
            </div>
            {/* Desktop: 3 colunas */}
            <div className="hidden md:grid gap-3 md:grid-cols-3 animate-fade-in">
              {HORIZONS.map((h) => (
                <Column
                  key={h}
                  horizon={h}
                  items={byHorizon.get(h) ?? []}
                  onNew={() => openNew(h)}
                  onOpen={(m) => { setEditing(m); setDialogOpen(true); }}
                  onComplete={(m) => { setCompleting(m); setNote(""); }}
                  onMove={async (m, target) => { if (target === m.horizon) return; try { await ops.move(m.id, target); } catch (e) { toast.error(e instanceof Error ? e.message : "Erro."); } }}
                  onDropId={async (id, target) => { const m = ops.missions.find((x) => x.id === id); if (!m || m.horizon === target) return; try { await ops.move(id, target); } catch (e) { toast.error(e instanceof Error ? e.message : "Erro."); } }}
                />
              ))}
            </div>
          </>
        )}

        {/* Missões da Guilda — migradas do RPG */}
        <section className="mt-8 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.06] via-background to-primary/[0.02] p-4 sm:p-6">
          <MissionsPanel />
        </section>
      </main>

      <MissionDialog
        open={dialogOpen}
        onOpenChange={(v) => { setDialogOpen(v); if (!v) setEditing(null); }}
        mission={editing}
        onSaved={() => setDialogOpen(false)}
      />

      <AlertDialog open={!!completing} onOpenChange={(v) => { if (!v) { setCompleting(null); setNote(""); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Concluir “{completing?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A missão será arquivada em <strong>Missões Concluídas</strong>. Você pode reabrir a qualquer momento.
              {pendingTopics > 0 && (
                <span className="block mt-2 rounded border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 text-xs">
                  <AlertTriangle className="inline h-3.5 w-3.5 mr-1" />
                  Ainda há {pendingTopics} etapa(s) pendente(s) no checklist.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium">Observação (opcional)</label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: entregue e revisado" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={doComplete}>Concluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Counter({ label, value, tone, onClick }: { label: string; value: number; tone: "primary" | "destructive" | "sky" | "emerald"; onClick?: () => void }) {
  const toneCls = {
    primary: "border-primary/25 bg-primary/5 text-primary",
    destructive: "border-destructive/30 bg-destructive/5 text-destructive",
    sky: "border-sky-500/25 bg-sky-500/5 text-sky-700 dark:text-sky-300",
    emerald: "border-emerald-500/25 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300",
  }[tone];
  return (
    <button type="button" onClick={onClick} className={`rounded-lg border p-3 text-left ${toneCls} ${onClick ? "hover:shadow-md transition" : "cursor-default"}`}>
      <div className="text-[10px] uppercase tracking-wider font-semibold">{label}</div>
      <div className="text-2xl font-bold tabular-nums mt-1">{value}</div>
    </button>
  );
}

function Column({ horizon, items, onNew, onOpen, onComplete, onMove, onDropId }: {
  horizon: OpsHorizon; items: OpsMission[];
  onNew: () => void;
  onOpen: (m: OpsMission) => void;
  onComplete: (m: OpsMission) => void;
  onMove: (m: OpsMission, target: OpsHorizon) => void;
  onDropId: (id: string, target: OpsHorizon) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <section
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault(); setDragOver(false);
        const id = e.dataTransfer.getData("text/plain");
        if (id) onDropId(id, horizon);
      }}
      className={`rounded-lg border bg-card/60 p-2.5 min-h-[240px] transition ${dragOver ? "ring-2 ring-primary/40" : ""}`}
    >
      <header className="flex items-center justify-between mb-2 px-1">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-primary" /> {OPS_LABELS.horizon[horizon]}</h3>
          <p className="text-[10px] text-muted-foreground">{HORIZON_HINT[horizon]} · {items.length}</p>
        </div>
        <Button size="icon" variant="ghost" onClick={onNew} aria-label="Nova missão neste prazo" className="h-7 w-7">
          <Plus className="h-4 w-4" />
        </Button>
      </header>
      <div className="space-y-2">
        {items.length === 0 && (
          <p className="text-[11px] text-muted-foreground text-center py-4">Nenhuma missão neste prazo.</p>
        )}
        {items.map((m) => (
          <MissionCard key={m.id} mission={m} onOpen={onOpen} onComplete={onComplete} onMove={onMove} />
        ))}
      </div>
    </section>
  );
}

function MissionCard({ mission, onOpen, onComplete, onMove }: {
  mission: OpsMission; onOpen: (m: OpsMission) => void; onComplete: (m: OpsMission) => void;
  onMove: (m: OpsMission, target: OpsHorizon) => void;
}) {
  const overdue = mission.due_date && mission.due_date < new Date().toISOString().slice(0, 10) && mission.status !== "done";
  const doneCount = mission.topics.filter((t) => t.done).length;
  const total = mission.topics.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  return (
    <article
      draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", mission.id); e.dataTransfer.effectAllowed = "move"; }}
      onClick={() => onOpen(mission)}
      className={`group cursor-pointer bg-card border rounded-md p-2.5 hover:shadow-md hover:border-primary/50 transition ${overdue ? "ring-1 ring-destructive/50" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-medium text-sm leading-tight line-clamp-2 group-hover:text-primary transition">{mission.title}</h4>
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onSelect={() => onOpen(mission)}>Abrir</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onComplete(mission)}>
              <CheckCircle2 className="h-4 w-4 mr-2" /> Marcar como concluída
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[10px]">Mover para</DropdownMenuLabel>
            {HORIZONS.filter((h) => h !== mission.horizon).map((h) => (
              <DropdownMenuItem key={h} onSelect={() => onMove(mission, h)}>
                <ChevronRight className="h-4 w-4 mr-2" /> {OPS_LABELS.horizon[h]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[mission.status]}`} /> {OPS_LABELS.status[mission.status]}
        </span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_CLS[mission.priority]}`}>
          {OPS_LABELS.priority[mission.priority]}
        </span>
        {mission.due_date && (
          <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${overdue ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>
            <CalendarIcon className="h-2.5 w-2.5" />
            {new Date(mission.due_date + "T00:00:00").toLocaleDateString("pt-BR")}
          </span>
        )}
      </div>
      {total > 0 && (
        <div className="mt-2">
          <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">{doneCount}/{total} etapas</div>
        </div>
      )}
    </article>
  );
}

function DoneList({ items, onReopen, onOpen }: { items: OpsMission[]; onReopen: (m: OpsMission) => void; onOpen: (m: OpsMission) => void }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-10">Nenhuma missão concluída ainda.</p>;
  }
  return (
    <ul className="border rounded-lg divide-y bg-card">
      {items.map((m) => (
        <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-muted/40 transition">
          <button onClick={() => onOpen(m)} className="min-w-0 text-left flex-1">
            <div className="font-medium text-sm truncate flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {m.title}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">
              Concluída em {m.completed_at ? new Date(m.completed_at).toLocaleDateString("pt-BR") : "—"}
              {m.completion_note ? ` · ${m.completion_note}` : ""}
            </div>
          </button>
          <Button size="sm" variant="outline" onClick={() => onReopen(m)}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reabrir
          </Button>
        </li>
      ))}
    </ul>
  );
}

function MobileHorizonSwitcher({ byHorizon, onNew, onOpen, onComplete, onMove, onDropId }: {
  byHorizon: Map<OpsHorizon, OpsMission[]>;
  onNew: (h?: OpsHorizon) => void;
  onOpen: (m: OpsMission) => void;
  onComplete: (m: OpsMission) => void;
  onMove: (m: OpsMission, target: OpsHorizon) => void;
  onDropId: (id: string, target: OpsHorizon) => void;
}) {
  return (
    <Tabs defaultValue="short" className="w-full animate-fade-in">
      <TabsList className="w-full grid grid-cols-3">
        {HORIZONS.map((h) => (
          <TabsTrigger key={h} value={h} className="text-xs">
            {OPS_LABELS.horizon[h]}
            <span className="ml-1.5 text-[10px] opacity-70 tabular-nums">({byHorizon.get(h)?.length ?? 0})</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {HORIZONS.map((h) => (
        <TabsContent key={h} value={h} className="mt-3">
          <Column
            horizon={h}
            items={byHorizon.get(h) ?? []}
            onNew={() => onNew(h)}
            onOpen={onOpen}
            onComplete={onComplete}
            onMove={onMove}
            onDropId={onDropId}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
