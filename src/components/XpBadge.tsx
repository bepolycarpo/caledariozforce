import { Flame, Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useUserXp } from "@/hooks/use-user-xp";
import { progressWithinLevel, xpForLevel } from "@/lib/user-xp";

/**
 * Badge de XP diário — mostra nível, XP total, streak e barra de progresso.
 * Usa `useUserXp` que também dispara o auto-claim diário na primeira sessão.
 */
export function XpBadge() {
  const { xp } = useUserXp();
  if (!xp) return null;

  const nextLevel = xpForLevel(xp.level + 1);
  const currentBase = xpForLevel(xp.level);
  const inLevel = Math.max(0, xp.total_xp - currentBase);
  const needed = Math.max(1, nextLevel - currentBase);
  const pct = Math.round(progressWithinLevel(xp.total_xp) * 100);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="group inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/70 px-2.5 py-1 shadow-xs transition-smooth hover:border-primary/50 hover:shadow-premium-sm"
          aria-label={`Nível ${xp.level}, ${xp.total_xp} XP totais`}
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
            {xp.level}
            <Sparkles className="absolute -top-1 -right-1 h-2.5 w-2.5 text-primary/70" />
          </span>
          <div className="hidden sm:flex flex-col leading-tight text-left">
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
              Nível {xp.level}
            </span>
            <span className="text-[10px] text-foreground tabular-nums">
              {inLevel}/{needed} XP
            </span>
          </div>
          {xp.current_streak > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
              <Flame className="h-3 w-3" />
              {xp.current_streak}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        <div className="space-y-1">
          <div className="font-semibold">Nível {xp.level} · {xp.total_xp} XP</div>
          <div className="text-muted-foreground">
            {inLevel}/{needed} XP para o nível {xp.level + 1} ({pct}%)
          </div>
          <div className="text-muted-foreground">
            Sequência atual: {xp.current_streak} · Recorde: {xp.longest_streak}
          </div>
          <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/40">
            Ganhe +10 XP diários acessando o app e mais ao concluir tarefas da Guilda.
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
