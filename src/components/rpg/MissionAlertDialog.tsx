import { useEffect, useMemo, useRef, useState } from "react";
import { BellOff, Check, ShieldAlert, Trophy } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMissions, type Mission, type MissionTopic } from "@/hooks/use-missions";
import { useMissionAttention } from "@/hooks/use-mission-attention";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Pop-up global de missões — abre automaticamente na tela inicial
 * pra todos os usuários sempre que houver missões abertas não silenciadas.
 * O usuário pode marcar tópicos, silenciar até o próximo login, ou fechar.
 */
export function MissionAlertDialog() {
  const { openMissions, silenced, silence, toggleTopic, loading } = useMissions();
  const [dismissed, setDismissed] = useState(false);
  const shownRef = useRef(false);
  useMissionAttention();

  const alerting = useMemo(
    () => openMissions.filter((m) => !silenced.has(m.id)),
    [openMissions, silenced],
  );

  // Mostra apenas UMA VEZ por sessão, quando o usuário entra e há missões abertas.
  // Depois de fechado, não abre de novo mesmo que apareçam novas missões.
  useEffect(() => {
    if (!loading && !shownRef.current && alerting.length > 0) {
      shownRef.current = true;
    }
  }, [loading, alerting.length]);

  const open = shownRef.current && alerting.length > 0 && !dismissed;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && setDismissed(true)}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0 mission-attention border-2">
        {/* Cabeçalho de alerta */}
        <div className="bg-primary/10 border-b border-primary/30 px-6 py-4 flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6 text-primary mission-bell-ring" />
          </div>
          <div className="min-w-0 flex-1">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-display flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                {alerting.length === 1
                  ? "Uma missão aguarda a guilda"
                  : `${alerting.length} missões aguardam a guilda`}
              </DialogTitle>
            </DialogHeader>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Toque nos tópicos pra marcá-los. A missão só some quando todos forem concluídos.
            </p>
          </div>
        </div>

        {/* Lista de missões */}
        <div className="max-h-[60vh] overflow-y-auto px-6 py-4 space-y-4">
          {alerting.map((m) => (
            <AlertMissionCard
              key={m.id}
              mission={m}
              onSilence={() => silence(m.id)}
              onToggleTopic={(topicId) => toggleTopic(m, topicId)}
            />
          ))}
        </div>

        <DialogFooter className="px-6 py-3 border-t bg-muted/30">
          <Button variant="ghost" onClick={() => setDismissed(true)}>
            Fechar por enquanto
          </Button>
        </DialogFooter>
      </DialogContent>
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

      {/* Progresso */}
      <div className="mt-3">
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">
          {done}/{total} tópicos · {pct}%
        </p>
      </div>

      {/* Tópicos */}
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
        onClick={onToggle}
        className={cn(
          "w-full flex items-center gap-2 text-left px-2 py-2 rounded-md text-sm transition",
          "hover:bg-muted/60",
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
