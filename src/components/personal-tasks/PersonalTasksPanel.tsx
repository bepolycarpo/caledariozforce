import { useMemo, useState } from "react";
import { Lock, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { usePersonalTasks } from "@/hooks/use-personal-tasks";
import { PersonalTaskCard } from "./PersonalTaskCard";
import { PersonalTaskDialog } from "./PersonalTaskDialog";
import {
  filterPersonalTasks,
  sortPersonalTasks,
  type PersonalTask,
  type PersonalTaskFilter,
} from "@/lib/personal-tasks";

const FILTERS: { value: PersonalTaskFilter; label: string }[] = [
  { value: "pending", label: "Pendentes" },
  { value: "today", label: "Hoje" },
  { value: "overdue", label: "Atrasadas" },
  { value: "week", label: "Semana" },
  { value: "completed", label: "Concluídas" },
  { value: "all", label: "Todas" },
];

export function PersonalTasksPanel() {
  const { tasks, summary, loading, createTask, updateTask, toggleComplete, deleteTask } =
    usePersonalTasks();
  const [filter, setFilter] = useState<PersonalTaskFilter>("pending");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalTask | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(
    () => sortPersonalTasks(filterPersonalTasks(tasks, { status: filter, search })),
    [tasks, filter, search],
  );

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(task: PersonalTask) {
    setEditing(task);
    setDialogOpen(true);
  }

  async function handleToggle(task: PersonalTask) {
    setBusyId(task.id);
    try {
      await toggleComplete(task);
    } catch (err) {
      toast({
        title: "Erro ao atualizar",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(task: PersonalTask) {
    if (!confirm("Excluir esta tarefa?")) return;
    try {
      await deleteTask(task.id);
      toast({ title: "Tarefa excluída" });
    } catch (err) {
      toast({
        title: "Não foi possível excluir",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    }
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" /> Minhas tarefas pessoais
          </h2>
          <p className="text-xs text-muted-foreground">
            Agenda privada — nem os Mestres da guilda podem ver.
          </p>
        </div>
        <Button onClick={openNew} className="shadow-premium-sm">
          <Plus className="h-4 w-4 mr-1.5" /> Nova tarefa
        </Button>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <SummaryTile label="Pendentes" value={summary.pending} />
        <SummaryTile label="Hoje" value={summary.today} tone="primary" />
        <SummaryTile label="Atrasadas" value={summary.overdue} tone={summary.overdue ? "danger" : undefined} />
        <SummaryTile label="Concluídas" value={summary.completed} tone="success" />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as PersonalTaskFilter)}>
          <TabsList>
            {FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>{f.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nas minhas tarefas"
            className="pl-8"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Carregando…</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Nada por aqui"
          description={
            filter === "pending"
              ? "Você não tem pendências pessoais. Que tal criar sua primeira tarefa privada?"
              : "Ajuste os filtros ou crie uma nova tarefa."
          }
          action={
            <Button onClick={openNew} size="sm">
              <Plus className="h-4 w-4 mr-1.5" /> Nova tarefa
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => (
            <PersonalTaskCard
              key={t.id}
              task={t}
              onToggleComplete={handleToggle}
              onEdit={openEdit}
              onDelete={handleDelete}
              busy={busyId === t.id}
            />
          ))}
        </div>
      )}

      <PersonalTaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
        onCreate={createTask}
        onUpdate={updateTask}
        onDelete={deleteTask}
      />
    </section>
  );
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "primary" | "success" | "danger";
}) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "success"
        ? "text-success"
        : tone === "danger"
          ? "text-destructive"
          : "text-foreground";
  return (
    <div className="rounded-xl border border-border/60 bg-card p-3 text-center">
      <div className={`font-display text-2xl font-bold tabular-nums ${toneClass}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
