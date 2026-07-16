import { useState } from "react";
import { Check, ShieldAlert, Trophy } from "lucide-react";
import { useMissions, type Mission } from "@/hooks/use-missions";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BlockedMissionDialog, type BlockedAction } from "./BlockedMissionDialog";

/**
 * Banner grande de missões na home — logo abaixo do aviso de boas-vindas.
 * Todos os usuários enxergam as missões abertas e podem marcar tópicos direto daqui.
 */
export function MissionsHomeBanner() {
  const { user } = useAuth();
  const { openMissions, loading, toggleTopic } = useMissions();
  const [blocked, setBlocked] = useState<{ open: boolean; action: BlockedAction }>({
    open: false,
    action: "complete",
  });

  if (loading || openMissions.length === 0 || !user) return null;

  const handleToggle = async (mission: Mission, topicId: string) => {
    const topic = mission.topics.find((t) => t.id === topicId);
    const willComplete = topic && !topic.done;
    const wouldReopen = mission.status === "done" && !willComplete;
    const res = await toggleTopic(mission, topicId);
    if (!res.ok && res.reason === "unauthorized") {
      setBlocked({ open: true, action: wouldReopen ? "reopen" : "complete" });
    }
  };

  return (
    <section
      aria-label="Missões da guilda"
      className="mission-attention relative rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-5 sm:p-6 shadow-md"
    >
      <header className="flex items-center gap-3 mb-4">
        <div className="h-11 w-11 rounded-full bg-primary/20 text-primary inline-flex items-center justify-center shrink-0">
          <ShieldAlert className="h-5 w-5 mission-bell-ring" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg sm:text-xl font-bold flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            {openMissions.length === 1
              ? "Missão em andamento"
              : `${openMissions.length} missões em andamento`}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Toque nos tópicos pra concluir. A missão só some quando todos forem marcados.
          </p>
        </div>
      </header>

      <div className="grid gap-3 sm:gap-4">
        {openMissions.map((m) => (
          <MissionBigCard key={m.id} mission={m} onToggleTopic={(t) => handleToggle(m, t)} />
        ))}
      </div>

      <BlockedMissionDialog
        open={blocked.open}
        action={blocked.action}
        onOpenChange={(o) => setBlocked((p) => ({ ...p, open: o }))}
      />
    </section>
  );
}


function MissionBigCard({
  mission,
  onToggleTopic,
}: {
  mission: Mission;
  onToggleTopic: (topicId: string) => void;
}) {
  const total = mission.topics.length;
  const done = mission.topics.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <article className="rounded-xl border border-primary/30 bg-card/80 backdrop-blur p-4 sm:p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight">
              {mission.title}
            </h3>
            {mission.priority === "high" && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-destructive/15 text-destructive">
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
        <div className="text-right shrink-0">
          <div className="text-2xl sm:text-3xl font-bold font-display text-primary tabular-nums">
            {pct}%
          </div>
          <div className="text-[11px] text-muted-foreground">
            {done}/{total} tópicos
          </div>
        </div>
      </div>

      <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>

      {total > 0 && (
        <ul className="mt-3 grid gap-1 sm:grid-cols-2">
          {mission.topics.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                aria-label={`${t.done ? "Desmarcar" : "Marcar"} tópico: ${t.text}`}
                onClick={() => onToggleTopic(t.id)}
                className="w-full flex items-center gap-2 text-left px-2 py-2 rounded-md text-sm hover:bg-muted/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "h-5 w-5 rounded border-2 flex items-center justify-center shrink-0",
                    t.done
                      ? "bg-primary border-primary text-primary-foreground"
                      : "border-primary/40 bg-background",
                  )}
                >
                  {t.done && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className={cn("min-w-0 flex-1", t.done && "line-through text-muted-foreground")}>
                  {t.text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
