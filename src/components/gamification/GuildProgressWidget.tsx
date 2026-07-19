import { memo } from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { calculateGuildLevelProgress, type GuildProgress } from "@/lib/gamification";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";

interface Props {
  progress: GuildProgress | null;
  compact?: boolean;
}

export const GuildProgressWidget = memo(function GuildProgressWidget({ progress, compact = false }: Props) {
  if (!progress) return null;
  const p = calculateGuildLevelProgress(progress.total_xp);
  const percent = Math.round(p.progress * 100);

  const body = (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-semibold">
          <Shield className="h-3.5 w-3.5 text-primary" aria-hidden />
          Guilda · Nível {p.level}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {progress.total_xp.toLocaleString("pt-BR")} XP
        </span>
      </div>
      <Progress value={percent} aria-label={`Progresso da guilda no nível ${p.level}: ${percent}%`} />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          {progress.completed_posts_count} posts · {progress.completed_tasks_count} tarefas
        </span>
        <span className="tabular-nums">
          {p.xpToNextLevel > 0 ? `${p.xpToNextLevel.toLocaleString("pt-BR")} p/ próx.` : "máx."}
        </span>
      </div>
    </div>
  );

  if (compact) return body;
  return (
    <Link to="/guilda" aria-label="Ver progresso da Guilda">
      <Card className="p-3 hover:bg-accent transition-colors">{body}</Card>
    </Link>
  );
});
