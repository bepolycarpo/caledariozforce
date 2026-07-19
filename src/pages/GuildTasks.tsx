import { useEffect, useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useGuildTasks } from "@/hooks/use-guild-tasks";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { EmptyState } from "@/components/EmptyState";
import { HelpButton } from "@/components/help/HelpButton";
import {
  GuildTaskCard,
  GuildTaskDialog,
} from "@/components/guild-tasks";
import { isActionable, xpForCompletion, type GuildTask, type GuildTaskStatus } from "@/lib/guild-tasks";
import { UserXpWidget } from "@/components/gamification/UserXpWidget";
import { useUserProgress } from "@/hooks/use-user-progress";

type Filter = "all" | "mine" | GuildTaskStatus;

export default function GuildTasks() {
  const { user, isMaster } = useAuth();
  const { tasks, loading, canManage, setMyStatus, updateTask, cancelTask, deleteTask } = useGuildTasks();
  const { progress, loading: progressLoading } = useUserProgress();
  const { profiles } = useApprovedProfiles();
  const [filter, setFilter] = useState<Filter>("mine");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GuildTask | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const nameById = useMemo(() => {
    const m = new Map<string, string>();
    profiles.forEach((p) => m.set(p.id, p.display_name || p.email));
    return m;
  }, [profiles]);

  useEffect(() => {
    // Se o usuário não é gestor, força o filtro em "Minhas"
    if (!canManage && filter === "all") setFilter("mine");
  }, [canManage, filter]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === "mine") return t.assigned_to === user?.id;
      if (filter === "all") return true;
      return t.status === filter;
    });
  }, [tasks, filter, user]);

  const openCounts = useMemo(() => {
    const mine = tasks.filter((t) => t.assigned_to === user?.id && isActionable(t)).length;
    const all = tasks.filter(isActionable).length;
    return { mine, all };
  }, [tasks, user]);

  async function handleAdvance(task: GuildTask) {
    const next =
      task.status === "pending"
        ? "in_progress"
        : task.status === "in_progress"
          ? "completed"
          : "in_progress";
    setBusy(task.id);
    try {
      if (task.assigned_to === user?.id) {
        await setMyStatus(task.id, next as GuildTaskStatus);
      } else if (canManage) {
        await updateTask(task.id, { status: next as GuildTaskStatus });
      }
      if (next === "completed") {
        const firstTime = !task.completed_at;
        toast({
          title: firstTime
            ? `Missão concluída 🎉 +${xpForCompletion(task.priority)} XP`
            : "Missão concluída novamente",
          description: firstTime
            ? "XP creditado à sua ficha."
            : "XP só é concedido na primeira conclusão — sem duplicação.",
        });
      }
    } catch (err) {
      toast({
        title: "Não foi possível atualizar",
        description: err instanceof Error ? err.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleCancel(task: GuildTask) {
    setBusy(task.id);
    try {
      await cancelTask(task.id);
      toast({ title: "Tarefa cancelada" });
    } catch (err) {
      toast({
        title: "Falha ao cancelar",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(task: GuildTask) {
    setBusy(task.id);
    try {
      await deleteTask(task.id);
      toast({ title: "Tarefa excluída" });
    } catch (err) {
      toast({
        title: "Falha ao excluir",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center gap-3">
          <BackHomeButtons />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Tarefas da Guilda
            </h1>
            <p className="text-xs text-muted-foreground">
              {canManage
                ? "Delegue missões aos membros e acompanhe o progresso da equipe."
                : "Missões que o Mestre da Guilda atribuiu a você."}
            </p>
          </div>
          <UserXpWidget progress={progress} loading={progressLoading} compact />
          <HelpButton topicId="tarefas-da-guilda" />
          {canManage && (
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-1.5" /> Nova tarefa
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="mine">Minhas ({openCounts.mine})</TabsTrigger>
            {canManage && <TabsTrigger value="all">Todas ({openCounts.all})</TabsTrigger>}
            <TabsTrigger value="pending">Pendentes</TabsTrigger>
            <TabsTrigger value="in_progress">Em andamento</TabsTrigger>
            <TabsTrigger value="completed">Concluídas</TabsTrigger>
            {canManage && <TabsTrigger value="cancelled">Canceladas</TabsTrigger>}
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl border border-border/60 bg-muted/40 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Nenhuma tarefa por aqui"
            hints={[
              canManage
                ? "Crie a primeira missão da Guilda para começar a delegar."
                : "Você está em dia! Nenhuma tarefa aberta no momento.",
            ]}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((task) => (
              <GuildTaskCard
                key={task.id}
                task={task}
                assigneeName={nameById.get(task.assigned_to) ?? "—"}
                canManage={canManage}
                isMine={task.assigned_to === user?.id}
                onAdvance={handleAdvance}
                onEdit={(t) => {
                  setEditing(t);
                  setDialogOpen(true);
                }}
                onCancel={handleCancel}
                onDelete={handleDelete}
                disabled={busy === task.id}
              />
            ))}
          </div>
        )}
      </main>

      {isMaster && (
        <GuildTaskDialog
          open={dialogOpen}
          onOpenChange={(o) => {
            setDialogOpen(o);
            if (!o) setEditing(null);
          }}
          task={editing}
        />
      )}
    </div>
  );
}
