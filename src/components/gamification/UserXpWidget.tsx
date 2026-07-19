import { memo } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Flame } from "lucide-react";
import { calculateUserLevelProgress, type UserProgress } from "@/lib/gamification";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";

interface Props {
  progress: UserProgress | null;
  compact?: boolean;
  loading?: boolean;
  to?: string;
}

/**
 * UserXpWidget — mostra nível/XP do usuário.
 * - `compact`: usado no header (linha enxuta, sem barra grande).
 * - default: usado em Meu Espaço (card completo com barra e streak).
 * Clique/tecla navega para `/meu-espaco?tab=xp`.
 */
export const UserXpWidget = memo(function UserXpWidget({
  progress,
  compact = false,
  loading = false,
  to = "/meu-espaco?tab=xp",
}: Props) {
  if (loading) {
    return compact ? (
      <div
        aria-hidden
        className="h-8 w-[120px] rounded-full border border-border/40 bg-muted/40 animate-pulse"
      />
    ) : (
      <div aria-hidden className="h-20 w-full rounded-lg border bg-muted/40 animate-pulse" />
    );
  }

  const p = calculateUserLevelProgress(progress?.total_xp ?? 0);
  const percent = Math.round(p.progress * 100);
  const totalXp = progress?.total_xp ?? 0;
  const streak = progress?.current_streak ?? 0;

  const ariaLabel = `Abrir meu progresso. Nível ${p.level}, ${totalXp.toLocaleString("pt-BR")} XP.`;

  if (compact) {
    return (
      <Link
        to={to}
        aria-label={ariaLabel}
        className="group inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/70 px-2.5 py-1 shadow-xs transition-smooth hover:border-primary/50 hover:shadow-premium-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
          {p.level}
          <Sparkles className="absolute -top-1 -right-1 h-2.5 w-2.5 text-primary/70" aria-hidden />
        </span>
        <div className="hidden sm:flex flex-col leading-tight text-left">
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
            Nível {p.level}
          </span>
          <span className="text-[10px] text-foreground tabular-nums">
            {totalXp.toLocaleString("pt-BR")} XP · {percent}%
          </span>
        </div>
        {streak > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
            <Flame className="h-3 w-3" aria-hidden />
            {streak}
          </span>
        )}
      </Link>
    );
  }

  const content = (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
          Nível {p.level}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {totalXp.toLocaleString("pt-BR")} XP
        </span>
      </div>
      <Progress value={percent} aria-label={`Progresso do nível ${p.level}: ${percent}%`} />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tabular-nums">
          {p.xpIntoLevel.toLocaleString("pt-BR")} /{" "}
          {(p.nextLevelXp - p.currentLevelXp).toLocaleString("pt-BR")} XP
        </span>
        {streak > 0 && (
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3 w-3 text-orange-500" aria-hidden />
            {streak}d
          </span>
        )}
      </div>
    </div>
  );

  return (
    <Link to={to} aria-label={ariaLabel}>
      <Card className="p-3 hover:bg-accent transition-colors">{content}</Card>
    </Link>
  );
});
