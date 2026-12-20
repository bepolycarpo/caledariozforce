/**
 * Missões da semana.
 *
 * Uma tela só, no formato de semana (segunda a domingo): o que a equipe tem
 * para fazer em cada dia, quem está com cada missão e os eventos do dia.
 * Adicionar é digitar no dia e apertar Enter; concluir é um clique.
 * Detalhes (descrição, etapas, prioridade) continuam no diálogo da missão.
 */
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Target, UserRound } from "lucide-react";
import { toast } from "sonner";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useEvents } from "@/hooks/use-events";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { useOperations, type OpsMission } from "@/hooks/use-operations";
import { MissionDialog } from "@/components/operations/MissionDialog";
import { addDays, groupByDay, overdueBefore, startOfWeek, weekDays, weekRangeLabel, withoutDate } from "@/lib/week";

export default function Operations() {
  const { user } = useAuth();
  const { missions, loading, createMission, complete, reopen } = useOperations();
  const { events } = useEvents();
  const { profiles } = useApprovedProfiles();

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [onlyMine, setOnlyMine] = useState(false);
  const [editing, setEditing] = useState<OpsMission | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const days = useMemo(() => weekDays(weekStart), [weekStart]);
  const nameOf = useMemo(() => {
    const m = new Map(profiles.map((p) => [p.id, (p.display_name || p.email || "").split(" ")[0]]));
    return (id: string | null) => (id ? m.get(id) || "Alguém" : "Sem responsável");
  }, [profiles]);

  const visible = useMemo(
    () => (onlyMine && user ? missions.filter((m) => m.owner_id === user.id || m.collaborator_ids?.includes(user.id)) : missions),
    [missions, onlyMine, user],
  );
  const byDay = useMemo(() => groupByDay(visible, days), [visible, days]);
  const late = useMemo(() => overdueBefore(visible, days[0].iso), [visible, days]);
  const noDate = useMemo(() => withoutDate(visible), [visible]);
  const eventsByDay = useMemo(() => {
    const out: Record<string, typeof events> = {};
    for (const ev of events) {
      if (!ev.date) continue;
      (out[ev.date] ||= []).push(ev);
    }
    return out;
  }, [events]);

  // No celular os dias ficam empilhados: abre já no dia de hoje.
  useEffect(() => {
    if (loading || window.matchMedia("(min-width: 1280px)").matches) return;
    document.getElementById("semana-hoje")?.scrollIntoView({ block: "start" });
  }, [loading]);

  const openMission = (m: OpsMission) => { setEditing(m); setDialogOpen(true); };
  const openNew = () => { setEditing(null); setDialogOpen(true); };

  const toggleDone = async (m: OpsMission) => {
    try {
      if (m.status === "done") await reopen(m.id, "todo");
      else await complete(m.id, null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para atualizar a missão.");
    }
  };

  const quickAdd = async (dateIso: string | null, title: string) => {
    const t = title.trim();
    if (!t) return;
    try {
      await createMission({ title: t, due_date: dateIso, horizon: "short", owner_id: user?.id ?? null });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para criar a missão.");
    }
  };

  const totalWeek = days.reduce((a, d) => a + byDay[d.iso].length, 0);
  const doneWeek = days.reduce((a, d) => a + byDay[d.iso].filter((m) => m.status === "done").length, 0);

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <BackHomeButtons />
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-lg font-bold flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" /> Missões da semana
            </h1>
            <p className="hidden sm:block text-xs text-muted-foreground">O que a equipe tem para fazer em cada dia. Digite no dia e aperte Enter para adicionar.</p>
          </div>
          <Button size="sm" onClick={openNew} aria-label="Nova missão">
            <Plus className="h-4 w-4 sm:mr-1.5" /> <span className="hidden sm:inline">Nova missão</span>
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full" aria-label="Semana anterior" onClick={() => setWeekStart((w) => addDays(w, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="font-display text-xl font-bold min-w-[220px] text-center">{weekRangeLabel(weekStart)}</h2>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full" aria-label="Próxima semana" onClick={() => setWeekStart((w) => addDays(w, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-9 rounded-full" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            Esta semana
          </Button>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted-foreground tabular-nums">{doneWeek} de {totalWeek} concluídas</span>
            <Button variant={onlyMine ? "default" : "outline"} size="sm" className="h-9 rounded-full" aria-pressed={onlyMine} onClick={() => setOnlyMine((v) => !v)}>
              <UserRound className="h-4 w-4 mr-1.5" /> Só as minhas
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
            {days.map((d) => (
              <section
                key={d.iso}
                aria-label={`${d.weekday} ${d.label}`}
                id={d.isToday ? "semana-hoje" : undefined}
                className={`flex flex-col rounded-xl border bg-card p-3 xl:min-h-[12rem] scroll-mt-24 ${d.isToday ? "border-primary/60 shadow-[inset_0_3px_0_hsl(var(--primary))]" : "border-border/70"}`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="font-semibold first-letter:uppercase">{d.weekday}</span>
                  <span className={`text-xs tabular-nums whitespace-nowrap ${d.isToday ? "text-primary font-semibold" : "text-muted-foreground"}`}>
                    {d.isToday ? "hoje" : d.label}
                  </span>
                </div>

                {(eventsByDay[d.iso] ?? []).map((ev) => (
                  <div key={ev.id} className="mb-1.5 flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-[11px] text-muted-foreground">
                    <CalendarDays className="h-3 w-3 shrink-0" />
                    <span className="truncate">{ev.time ? `${ev.time.slice(0, 5)} · ` : ""}{ev.title}</span>
                  </div>
                ))}

                <ul className="space-y-1.5 flex-1">
                  {byDay[d.iso].map((m) => (
                    <MissionRow key={m.id} mission={m} owner={nameOf(m.owner_id)} onToggle={toggleDone} onOpen={openMission} />
                  ))}
                </ul>

                <QuickAdd onAdd={(t) => quickAdd(d.iso, t)} />
              </section>
            ))}
          </div>
        )}

        {!loading && (late.length > 0 || noDate.length > 0) && (
          <div className="grid gap-3 md:grid-cols-2">
            {late.length > 0 && (
              <section className="rounded-xl border border-border/70 bg-card p-3">
                <h3 className="font-semibold text-sm mb-2">Ficaram de semanas anteriores <span className="text-muted-foreground font-normal">({late.length})</span></h3>
                <ul className="space-y-1.5">
                  {late.map((m) => <MissionRow key={m.id} mission={m} owner={nameOf(m.owner_id)} onToggle={toggleDone} onOpen={openMission} showDate />)}
                </ul>
              </section>
            )}
            {noDate.length > 0 && (
              <section className="rounded-xl border border-border/70 bg-card p-3">
                <h3 className="font-semibold text-sm mb-2">Sem dia definido <span className="text-muted-foreground font-normal">({noDate.length})</span></h3>
                <ul className="space-y-1.5">
                  {noDate.map((m) => <MissionRow key={m.id} mission={m} owner={nameOf(m.owner_id)} onToggle={toggleDone} onOpen={openMission} />)}
                </ul>
                <QuickAdd onAdd={(t) => quickAdd(null, t)} placeholder="+ Adicionar sem dia" />
              </section>
            )}
          </div>
        )}
      </main>

      <MissionDialog open={dialogOpen} onOpenChange={setDialogOpen} mission={editing} onSaved={() => setDialogOpen(false)} />
    </div>
  );
}

function MissionRow({ mission, owner, onToggle, onOpen, showDate }: {
  mission: OpsMission;
  owner: string;
  onToggle: (m: OpsMission) => void;
  onOpen: (m: OpsMission) => void;
  showDate?: boolean;
}) {
  const done = mission.status === "done";
  const urgent = mission.priority === "urgent" || mission.priority === "high";
  return (
    <li className="group flex items-start gap-2 rounded-lg border border-border/60 bg-background/40 px-2 py-1.5">
      <button
        type="button"
        onClick={() => onToggle(mission)}
        aria-label={done ? `Reabrir "${mission.title}"` : `Concluir "${mission.title}"`}
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/50 hover:border-primary"}`}
      >
        {done && <Check className="h-3 w-3" />}
      </button>
      <button type="button" onClick={() => onOpen(mission)} className="min-w-0 flex-1 text-left">
        <span className={`block text-sm leading-snug ${done ? "line-through text-muted-foreground" : ""}`}>
          {urgent && !done && <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" aria-label="prioridade alta" />}
          {mission.title}
        </span>
        <span className="block text-[11px] text-muted-foreground">
          {owner}{showDate && mission.due_date ? ` · ${mission.due_date.slice(8, 10)}/${mission.due_date.slice(5, 7)}` : ""}
        </span>
      </button>
    </li>
  );
}

function QuickAdd({ onAdd, placeholder = "+ Adicionar" }: { onAdd: (title: string) => void; placeholder?: string }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mt-2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = value;
        setValue("");
        onAdd(v);
      }}
    >
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-8 text-xs bg-transparent"
      />
    </form>
  );
}
