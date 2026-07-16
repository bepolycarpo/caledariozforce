import { useEffect, useRef, useState } from "react";
import { BellOff, Check, ShieldAlert, Trophy } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMissions, type Mission, type MissionTopic } from "@/hooks/use-missions";
import { useMissionAttention } from "@/hooks/use-mission-attention";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BlockedMissionDialog, type BlockedAction } from "./BlockedMissionDialog";

/**
 * Pop-up de missões — abre UMA VEZ por sessão, quando o usuário entra
 * e há missões abertas não silenciadas. Depois de fechado, não abre mais.
 */
export function MissionAlertDialog() {
  useMissionAttention();
  const { openMissions, silenced, silence, toggleTopic, loading } = useMissions();

  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<Mission[]>([]);
  const [blocked, setBlocked] = useState<{ open: boolean; action: BlockedAction }>({
    open: false,
    action: "complete",
  });
  const triggeredRef = useRef(false);

  const handleToggle = async (mission: Mission, topicId: string) => {
    const topic = mission.topics.find((t) => t.id === topicId);
    const willComplete = topic && !topic.done;
    const wouldReopen = mission.status === "done" && !willComplete;
    const res = await toggleTopic(mission, topicId);
    if (!res.ok && res.reason === "unauthorized") {
      setBlocked({ open: true, action: wouldReopen ? "reopen" : "complete" });
    }
  };

  // Dispara UMA vez, assim que a carga inicial terminar
  useEffect(() => {
    if (loading || triggeredRef.current) return;
    const alerting = openMissions.filter((m) => !silenced.has(m.id));
    if (alerting.length === 0) return;
    triggeredRef.current = true;
    setSnapshot(alerting);
    setOpen(true);
  }, [loading, openMissions, silenced]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
        <div className="bg-primary/10 border-b border-primary/30 px-6 py-4 flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <ShieldAlert className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-display flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                {snapshot.length === 1
                  ? "Uma missão aguarda a guilda"
                  : `${snapshot.length} missões aguardam a guilda`}
              </DialogTitle>
            </DialogHeader>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Toque nos tópicos pra marcá-los. A missão só some quando todos forem concluídos.
            </p>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-4 space-y-4">
          {snapshot.map((m) => {
            // Usa versão atualizada da missão se existir (pra refletir toggles)
            const live = openMissions.find((x) => x.id === m.id) ?? m;
            return (
              <AlertMissionCard
                key={live.id}
                mission={live}
                onSilence={() => silence(live.id)}
                onToggleTopic={(topicId) => handleToggle(live, topicId)}
              />
            );
          })}
        </div>

        <DialogFooter className="px-6 py-3 border-t bg-muted/30">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
      <BlockedMissionDialog
        open={blocked.open}
        action={blocked.action}
        onOpenChange={(o) => setBlocked((p) => ({ ...p, open: o }))}
      />
    </Dialog>
  );
}

function AlertMissionCard({
  mission,
  onSilence,
  onToggleTopic,
}: {
  mission: Mission;
  onSilence: () => void;
  onToggleTopic: (topicId: string) => void;
}) {
  const total = mission.topics.length;
  const done = mission.topics.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="rounded-xl border border-primary/30 bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-base sm:text-lg">{mission.title}</h3>
            {mission.priority === "high" && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-destructive/15 text-destructive">
                Urgente
              </span>
            )}
          </div>
          {mission.description && (
            <p className="text-sm text-muted-foreground mt-1">{mission.description}</p>
          )}
          <p className="text-[11px] text-muted-foreground/80 mt-1">
            Criada {formatDistanceToNow(new Date(mission.created_at), { locale: ptBR, addSuffix: true })}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={onSilence} title="Silenciar até o próximo login">
          <BellOff className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-3">
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">
          {done}/{total} tópicos · {pct}%
        </p>
      </div>

      <ul className="mt-3 space-y-1">
        {mission.topics.map((t) => (
          <AlertTopicRow key={t.id} topic={t} onToggle={() => onToggleTopic(t.id)} />
        ))}
      </ul>
    </div>
  );
}

function AlertTopicRow({ topic, onToggle }: { topic: MissionTopic; onToggle: () => void }) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={topic.done}
        aria-label={`${topic.done ? "Desmarcar" : "Marcar"} tópico: ${topic.text}`}
        onClick={onToggle}
        className={cn(
          "w-full flex items-center gap-2 text-left px-2 py-2 rounded-md text-sm transition",
          "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <span
          className={cn(
            "h-5 w-5 rounded border flex items-center justify-center shrink-0",
            topic.done ? "bg-primary border-primary text-primary-foreground" : "border-border bg-background",
          )}
        >
          {topic.done && <Check className="h-3.5 w-3.5" />}
        </span>
        <span className={cn("min-w-0 flex-1", topic.done && "line-through text-muted-foreground")}>
          {topic.text}
        </span>
      </button>
    </li>
  );
}
