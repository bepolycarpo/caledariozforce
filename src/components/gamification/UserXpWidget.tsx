import { memo } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Flame } from "lucide-react";
import { calculateUserLevelProgress, type UserProgress } from "@/lib/gamification";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";

interface Props {
  progress: UserProgress | null;
  compact?: boolean;
}

export const UserXpWidget = memo(function UserXpWidget({ progress, compact = false }: Props) {
  if (!progress) return null;
  const p = calculateUserLevelProgress(progress.total_xp);
  const percent = Math.round(p.progress * 100);

  const content = (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
          Nível {p.level}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {progress.total_xp.toLocaleString("pt-BR")} XP
        </span>
      </div>
      <Progress
        value={percent}
        aria-label={`Progresso do nível ${p.level}: ${percent}%`}
      />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tabular-nums">
          {p.xpIntoLevel.toLocaleString("pt-BR")} / {(p.nextLevelXp - p.currentLevelXp).toLocaleString("pt-BR")} XP
        </span>
        {progress.current_streak > 0 && (
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3 w-3 text-orange-500" aria-hidden />
            {progress.current_streak}d
          </span>
        )}
      </div>
    </div>
  );

  if (compact) return content;

  return (
    <Link to="/meu-espaco" aria-label="Ver meu progresso">
      <Card className="p-3 hover:bg-accent transition-colors">{content}</Card>
    </Link>
  );
});
