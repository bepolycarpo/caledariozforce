import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BellOff, CalendarClock, Check, CheckCheck, Lock, Pencil, Plus, Search, ShieldAlert, Trash2, Trophy, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { formatDistanceToNow as fmtDist } from "date-fns";

import { useMissions, type Mission, type MissionTopic } from "@/hooks/use-missions";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BlockedMissionDialog, type BlockedAction } from "./BlockedMissionDialog";

export function MissionsPanel() {
  const { user } = useAuth();
  const {
    openMissions,
    doneMissions,
    loading,
    silenced,
    silence,
    createMission,
    updateMission,
    toggleTopic,
    completeAllTopics,
    reopenMission,
    deleteMission,
    canCompleteMissions,
  } = useMissions();
  const { profiles } = useApprovedProfiles();
  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.display_name || p.email])),
    [profiles],
  );

  const [blockedDialog, setBlockedDialog] = useState<{ open: boolean; action: BlockedAction }>({
    open: false,
    action: "complete",
  });
  const [pendingDelete, setPendingDelete] = useState<Mission | null>(null);

  const handleToggleTopic = async (mission: Mission, topicId: string) => {
    const topic = mission.topics.find((t) => t.id === topicId);
    const willComplete = topic && !topic.done;
    const wouldReopenMission = mission.status === "done" && !willComplete;

    const res = await toggleTopic(mission, topicId);
    if (!res.ok && res.reason === "unauthorized") {
      setBlockedDialog({
        open: true,
        action: wouldReopenMission ? "reopen" : "complete",
      });
    }
  };

  const handleCompleteAll = async (mission: Mission) => {
    const res = await completeAllTopics(mission);
    if (!res.ok) {
      if (res.reason === "unauthorized") {
        setBlockedDialog({ open: true, action: "complete" });
      }
      return;
    }
    toast.success(`"${mission.title}" concluída`, {
      description: "Todos os tópicos foram marcados.",
      duration: 10000,
      action: {
        label: "Desfazer",
        onClick: () => {
          void reopenMission(mission);
        },
      },
    });
  };

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Mission | null>(null);
  const [historySearch, setHistorySearch] = useState("");
  const [historyLimit, setHistoryLimit] = useState(5);

  const alerting = openMissions.filter((m) => !silenced.has(m.id));

  const filteredDone = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return doneMissions;
    return doneMissions.filter((m) => {
      const authorName = m.completed_by ? profileMap.get(m.completed_by) ?? "" : "";
      return (
        m.title.toLowerCase().includes(q) ||
        (m.description ?? "").toLowerCase().includes(q) ||
        authorName.toLowerCase().includes(q)
      );
    });
  }, [doneMissions, historySearch, profileMap]);
  const visibleDone = filteredDone.slice(0, historyLimit);

  return (
    <div className="space-y-4">
      {/* Faixa de alerta acumulado */}
      {alerting.length > 0 && (
        <div className="rounded-xl border border-primary/40 bg-primary/10 p-3 flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-primary">
              {alerting.length} missão{alerting.length > 1 ? "s" : ""} aguardando a guilda
            </p>
            <p className="text-xs text-muted-foreground">
              O sino vai tocar novamente no próximo login enquanto houver missões abertas.
            </p>
          </div>
        </div>
      )}

      {/* Ações */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Missões da guilda
          </h3>
          <p className="text-xs text-muted-foreground">
            Toda missão nova alerta todos os usuários. Só some quando todos os tópicos forem concluídos.
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
            <Lock className="h-3 w-3" />
            {canCompleteMissions
              ? "Você tem autorização para concluir/reabrir missões."
              : "Concluir/reabrir uma missão exige o papel Admin ou Mestre da Guilda. Peça a um admin em Usuários."}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" /> Nova missão
        </Button>
      </div>

      {/* Abertas */}
      <section className="space-y-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Em andamento ({openMissions.length})
        </h4>
        {loading ? (
          <div className="text-sm text-muted-foreground">Carregando…</div>
        ) : openMissions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/70 p-6 text-center">
            <Trophy className="h-6 w-6 mx-auto mb-1 text-muted-foreground/60" />
            <p className="text-sm text-muted-foreground">Nenhuma missão aberta. A guilda está em paz.</p>
          </div>
        ) : (
          openMissions.map((m) => (
            <MissionCard
              key={m.id}
              mission={m}
              silenced={silenced.has(m.id)}
              currentUserId={user?.id}
              profileMap={profileMap}
              canCompleteMissions={canCompleteMissions}
              onSilence={() => silence(m.id)}

              onToggleTopic={(topicId) => handleToggleTopic(m, topicId)}
              onCompleteAll={() => handleCompleteAll(m)}
              onEdit={() => {
                setEditing(m);
                setDialogOpen(true);
              }}
              onDelete={() => setPendingDelete(m)}
            />
          ))
        )}
      </section>

      {/* Concluídas */}
      {doneMissions.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Histórico ({filteredDone.length}
              {historySearch ? ` de ${doneMissions.length}` : ""})
            </h4>
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setHistoryLimit(5);
                }}
                placeholder="Buscar por título, descrição ou autor…"
                className="pl-7 h-8 w-64 max-w-full text-xs"
              />
            </div>
          </div>
          {visibleDone.length === 0 ? (
            <p className="text-xs text-muted-foreground italic px-1">
              Nenhuma missão encontrada com esse filtro.
            </p>
          ) : (
            visibleDone.map((m) => (
              <MissionCard
                key={m.id}
                mission={m}
                silenced
                currentUserId={user?.id}
                profileMap={profileMap}
                canCompleteMissions={canCompleteMissions}
                onSilence={() => {}}
                onToggleTopic={(topicId) => handleToggleTopic(m, topicId)}
                onCompleteAll={() => handleCompleteAll(m)}
                onEdit={() => {
                  setEditing(m);
                  setDialogOpen(true);
                }}
                onDelete={() => setPendingDelete(m)}
                compact
              />
            ))
          )}
          {filteredDone.length > historyLimit && (
            <div className="flex justify-center pt-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setHistoryLimit((l) => l + 10)}
              >
                Carregar mais ({filteredDone.length - historyLimit} restantes)
              </Button>
            </div>
          )}
        </section>
      )}

      <MissionDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        mission={editing}
        onCreate={createMission}
        onUpdate={(id, patch) => updateMission(id, patch)}
      />

      <BlockedMissionDialog
        open={blockedDialog.open}
        action={blockedDialog.action}
        onOpenChange={(o) => setBlockedDialog((prev) => ({ ...prev, open: o }))}
      />

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(o) => { if (!o) setPendingDelete(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{pendingDelete?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A missão será apagada da guilda e não poderá ser recuperada. Tópicos concluídos também
              serão perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDelete) {
                  void deleteMission(pendingDelete.id);
                  setPendingDelete(null);
                }
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------- Card ---------------- */
function MissionCard({
  mission,
  silenced,
  currentUserId,
  profileMap,
  canCompleteMissions,
  onSilence,
  onToggleTopic,
  onCompleteAll,
  onEdit,
  onDelete,
  compact,
}: {
  mission: Mission;
  silenced: boolean;
  currentUserId?: string;
  profileMap: Map<string, string>;
  canCompleteMissions: boolean;
  onSilence: () => void;
  onToggleTopic: (topicId: string) => void;
  onCompleteAll: () => void;
  onEdit: () => void;
  onDelete: () => void;
  compact?: boolean;
}) {
  const total = mission.topics.length;
  const done = mission.topics.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const isDone = mission.status === "done";
  const canDelete = currentUserId === mission.created_by;
  const completedByName = mission.completed_by ? profileMap.get(mission.completed_by) : null;
  const remaining = total - done;
  const showCompleteAll = !isDone && canCompleteMissions && remaining > 1;

  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-3 sm:p-4 transition",
        isDone ? "border-success/30 opacity-80" : "border-border",
        !silenced && !isDone && "ring-2 ring-primary/40 shadow-sm",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className={cn("font-semibold text-sm sm:text-base", isDone && "line-through")}>
              {mission.title}
            </h4>
            {mission.priority === "high" && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-destructive/15 text-destructive">
                Urgente
              </span>
            )}
            {isDone && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-success/15 text-success">
                Concluída
              </span>
            )}
            {!isDone && mission.due_date && (() => {
              const due = new Date(mission.due_date);
              const overdue = due.getTime() < Date.now();
              return (
                <span
                  className={cn(
                    "text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded inline-flex items-center gap-1",
                    overdue
                      ? "bg-destructive/15 text-destructive"
                      : "bg-muted text-muted-foreground",
                  )}
                  title={due.toLocaleString("pt-BR")}
                >
                  <CalendarClock className="h-3 w-3" />
                  {overdue ? "Atrasada" : `Vence ${formatDistanceToNow(due, { locale: ptBR, addSuffix: true })}`}
                </span>
              );
            })()}
          </div>
          {mission.description && !compact && (
            <p className="text-xs text-muted-foreground mt-0.5">{mission.description}</p>
          )}
          <p className="text-[10px] text-muted-foreground/80 mt-1">
            Criada {formatDistanceToNow(new Date(mission.created_at), { locale: ptBR, addSuffix: true })}
            {isDone && mission.completed_at && (
              <>
                {" · "}Concluída{" "}
                {formatDistanceToNow(new Date(mission.completed_at), { locale: ptBR, addSuffix: true })}
                {completedByName && ` por ${completedByName}`}
              </>
            )}
          </p>

        </div>
        <div className="flex items-center gap-1">
          {showCompleteAll && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onCompleteAll}
              title="Marcar todos os tópicos e concluir a missão"
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1" />
              <span className="text-xs">Marcar todos</span>
            </Button>
          )}
          {!silenced && !isDone && (
            <Button size="sm" variant="ghost" onClick={onSilence} title="Silenciar até amanhã de manhã">
              <BellOff className="h-3.5 w-3.5" />
            </Button>
          )}

          <Button size="sm" variant="ghost" onClick={onEdit} title="Editar">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {canDelete && (
            <Button size="sm" variant="ghost" onClick={onDelete} title="Remover">
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="mt-2">
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className={cn("h-full transition-all", isDone ? "bg-success" : "bg-primary")}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-[10px] text-muted-foreground mt-1">
          {done}/{total} tópicos · {pct}%
        </p>
      </div>

      {/* Tópicos */}
      {!compact && (
        <ul className="mt-2 space-y-1">
          {mission.topics.map((t) => (
            <TopicRow
              key={t.id}
              topic={t}
              profileMap={profileMap}
              onToggle={() => onToggleTopic(t.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function TopicRow({
  topic,
  profileMap,
  onToggle,
}: {
  topic: MissionTopic;
  profileMap: Map<string, string>;
  onToggle: () => void;
}) {
  const doneByName = topic.done_by ? profileMap.get(topic.done_by) : null;
  const doneWhen = topic.done_at
    ? fmtDist(new Date(topic.done_at), { locale: ptBR, addSuffix: true })
    : null;
  const tooltip = topic.done && (doneByName || doneWhen)
    ? `Concluído${doneByName ? ` por ${doneByName}` : ""}${doneWhen ? ` ${doneWhen}` : ""}`
    : null;

  const button = (
    <button
      type="button"
      role="checkbox"
      aria-checked={topic.done}
      aria-label={`${topic.done ? "Desmarcar" : "Marcar"} tópico: ${topic.text}`}
      onClick={onToggle}
      className={cn(
        "w-full flex items-center gap-2 text-left px-2 py-1.5 rounded-md text-sm transition",
        "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <span
        className={cn(
          "h-4 w-4 rounded border flex items-center justify-center shrink-0",
          topic.done ? "bg-primary border-primary text-primary-foreground" : "border-border bg-background",
        )}
      >
        {topic.done && <Check className="h-3 w-3" />}
      </span>
      <span className={cn("min-w-0 flex-1", topic.done && "line-through text-muted-foreground")}>
        {topic.text}
      </span>
    </button>
  );

  if (!tooltip) return <li>{button}</li>;
  return (
    <li>
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="top" className="text-xs">{tooltip}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </li>
  );
}

/* ---------------- Dialog ---------------- */
function MissionDialog({
  open,
  onOpenChange,
  mission,
  onCreate,
  onUpdate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mission: Mission | null;
  onCreate: (input: { title: string; description?: string; topics: string[]; priority?: Mission["priority"]; due_date?: string | null }) => Promise<Mission | null>;
  onUpdate: (id: string, patch: Partial<Pick<Mission, "title" | "description" | "priority" | "topics" | "due_date">>) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Mission["priority"]>("normal");
  const [dueLocal, setDueLocal] = useState<string>("");
  const [topics, setTopics] = useState<{ id: string; text: string; done: boolean }[]>([]);
  const [saving, setSaving] = useState(false);

  // Sincroniza estado com a missão ao abrir
  useEffect(() => {
    if (!open) return;
    if (mission) {
      setTitle(mission.title);
      setDescription(mission.description ?? "");
      setPriority(mission.priority);
      setTopics(mission.topics.map((t) => ({ id: t.id, text: t.text, done: t.done })));
      if (mission.due_date) {
        const d = new Date(mission.due_date);
        const pad = (n: number) => String(n).padStart(2, "0");
        setDueLocal(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
      } else {
        setDueLocal("");
      }
    } else {
      setTitle("");
      setDescription("");
      setPriority("normal");
      setDueLocal("");
      setTopics([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mission?.id]);

  const reset = () => {
    setTitle("");
    setDescription("");
    setPriority("normal");
    setDueLocal("");
    setTopics([]);
  };

  const addTopic = () =>
    setTopics((prev) => [...prev, { id: crypto.randomUUID(), text: "", done: false }]);
  const removeTopic = (id: string) => setTopics((prev) => prev.filter((t) => t.id !== id));
  const editTopic = (id: string, text: string) =>
    setTopics((prev) => prev.map((t) => (t.id === id ? { ...t, text } : t)));

  const save = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const dueIso = dueLocal ? new Date(dueLocal).toISOString() : null;
    try {
      if (mission) {
        const prevTopics = new Map(mission.topics.map((t) => [t.id, t]));
        const merged = topics
          .filter((t) => t.text.trim())
          .map((t) => {
            const prev = prevTopics.get(t.id);
            return prev
              ? { ...prev, text: t.text.trim() }
              : { id: t.id, text: t.text.trim(), done: false };
          });
        await onUpdate(mission.id, {
          title: title.trim(),
          description: description.trim() || null,
          priority,
          topics: merged as MissionTopic[],
          due_date: dueIso,
        });
      } else {
        await onCreate({
          title,
          description,
          priority,
          topics: topics.map((t) => t.text).filter(Boolean),
          due_date: dueIso,
        });
      }
      reset();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };


  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{mission ? "Editar missão" : "Nova missão"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Limpar o escritório" />
          </div>
          <div>
            <Label>Descrição (opcional)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Contexto ou objetivo da missão"
            />
          </div>
          <div>
            <Label>Prioridade</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as Mission["priority"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Baixa</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="high">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Prazo (opcional)</Label>
            <div className="flex items-center gap-2">
              <Input
                type="datetime-local"
                value={dueLocal}
                onChange={(e) => setDueLocal(e.target.value)}
              />
              {dueLocal && (
                <Button size="sm" variant="ghost" onClick={() => setDueLocal("")} title="Limpar prazo">
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              Após o prazo, a missão ganha o selo <strong>Atrasada</strong> no painel.
            </p>
          </div>


          <div>
            <div className="flex items-center justify-between mb-1">
              <Label>Tópicos (checklist)</Label>
              <Button size="sm" variant="ghost" onClick={addTopic}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
              </Button>
            </div>
            <div className="space-y-1.5">
              {topics.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  A missão só termina quando todos os tópicos forem concluídos.
                </p>
              )}
              {topics.map((t) => (
                <div key={t.id} className="flex items-center gap-2">
                  <Input
                    value={t.text}
                    onChange={(e) => editTopic(t.id, e.target.value)}
                    placeholder="Ex.: Limpar mesa"
                  />
                  <Button size="sm" variant="ghost" onClick={() => removeTopic(t.id)}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || !title.trim()}>
            {mission ? "Salvar" : "Criar missão"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
