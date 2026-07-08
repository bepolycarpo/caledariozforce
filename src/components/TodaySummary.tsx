import { useMemo } from "react";
import { Sparkles, Calendar, CheckCircle2, Clock } from "lucide-react";
import type { Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";

interface Props {
  posts: Post[];
  events?: EventItem[];
  onOpenPost?: (p: Post) => void;
}

/**
 * Barra de resumo de "hoje" — mostra próximas ações, o que já foi feito
 * e quanto falta pro próximo compromisso. Aparece só quando faz sentido
 * (há algo hoje ou nos próximos 3 dias).
 */
export function TodaySummary({ posts, events = [], onOpenPost }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const todayPosts = posts.filter((p) => p.date === todayStr);
    const pending = todayPosts.filter((p) => !p.completed);
    const done = todayPosts.filter((p) => p.completed);
    const todayEvents = events.filter((e) => e.date === todayStr);

    // Próxima postagem futura (não hoje) — para countdown
    const future = posts
      .filter((p) => p.date > todayStr && !p.completed)
      .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))[0];

    let futureLabel: string | null = null;
    let futurePost: Post | null = null;
    if (future) {
      const diff = Math.round(
        (new Date(future.date + "T00:00:00").getTime() - new Date(todayStr + "T00:00:00").getTime()) / 86400000,
      );
      if (diff <= 7) {
        futureLabel = diff === 1 ? "amanhã" : `em ${diff} dias`;
        futurePost = future;
      }
    }

    return { todayPosts, pending, done, todayEvents, futurePost, futureLabel };
  }, [posts, events, todayStr]);

  const hasAnything =
    summary.todayPosts.length > 0 || summary.todayEvents.length > 0 || summary.futurePost;
  if (!hasAnything) return null;

  const nowLabel = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card p-4 sm:p-5 animate-fade-in">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-primary/80 font-semibold">
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        <span>Hoje</span>
        <span className="text-muted-foreground/70 normal-case font-normal capitalize">· {nowLabel}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {summary.pending.length > 0 && (
          <Stat
            icon={<Clock className="h-4 w-4 text-warning" />}
            value={summary.pending.length}
            label={summary.pending.length === 1 ? "postagem pendente" : "postagens pendentes"}
            onClick={() => onOpenPost && summary.pending[0] && onOpenPost(summary.pending[0])}
          />
        )}
        {summary.done.length > 0 && (
          <Stat
            icon={<CheckCircle2 className="h-4 w-4 text-success" />}
            value={summary.done.length}
            label={summary.done.length === 1 ? "concluída" : "concluídas"}
          />
        )}
        {summary.todayEvents.length > 0 && (
          <Stat
            icon={<Calendar className="h-4 w-4 text-warning" />}
            value={summary.todayEvents.length}
            label={summary.todayEvents.length === 1 ? "evento" : "eventos"}
          />
        )}
        {summary.futurePost && summary.futureLabel && (
          <button
            type="button"
            onClick={() => onOpenPost?.(summary.futurePost!)}
            className="ml-auto text-xs text-muted-foreground hover:text-foreground transition-colors truncate max-w-full"
          >
            Próxima: <span className="font-medium text-foreground">{summary.futurePost.title}</span>{" "}
            <span className="text-primary">{summary.futureLabel}</span>
          </button>
        )}
        {summary.pending.length === 0 && summary.todayPosts.length > 0 && (
          <span className="text-xs text-success font-medium">Tudo pronto por hoje 🎉</span>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  onClick?: () => void;
}) {
  const Cmp: any = onClick ? "button" : "div";
  return (
    <Cmp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex items-center gap-2 ${onClick ? "hover:opacity-80 transition-opacity" : ""}`}
    >
      {icon}
      <span className="tabular-nums font-semibold text-base">{value}</span>
      <span className="text-muted-foreground text-xs">{label}</span>
    </Cmp>
  );
}
