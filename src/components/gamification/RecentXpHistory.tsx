import { memo, useMemo } from "react";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { gamificationEventLabel, type GamificationEvent } from "@/lib/gamification";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  events: GamificationEvent[];
  loading?: boolean;
}

function groupKey(iso: string): string {
  const d = parseISO(iso);
  if (isToday(d)) return "Hoje";
  if (isYesterday(d)) return "Ontem";
  return format(d, "dd 'de' MMMM", { locale: ptBR });
}

export const RecentXpHistory = memo(function RecentXpHistory({ events, loading }: Props) {
  const groups = useMemo(() => {
    const map = new Map<string, GamificationEvent[]>();
    for (const ev of events) {
      const k = groupKey(ev.created_at);
      const arr = map.get(k) ?? [];
      arr.push(ev);
      map.set(k, arr);
    }
    return Array.from(map.entries());
  }, [events]);

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Ainda sem histórico de XP. Faça login diário, crie postagens ou conclua tarefas para começar a acumular.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map(([date, list]) => (
        <div key={date}>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{date}</h4>
          <ul className="space-y-1.5">
            {list.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between rounded-md border bg-card px-3 py-2 text-sm"
              >
                <span>{gamificationEventLabel(ev.event_type)}</span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {ev.xp_amount > 0 && <span className="text-primary font-medium">+{ev.xp_amount} XP</span>}
                  {ev.xp_amount > 0 && ev.guild_xp > 0 && " · "}
                  {ev.guild_xp > 0 && <span>+{ev.guild_xp} guilda</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
});
