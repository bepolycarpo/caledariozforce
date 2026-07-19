import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Lock, Sparkles, Swords, Trophy, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileBadge } from "@/components/ProfileBadge";
import { UserXpWidget } from "@/components/gamification/UserXpWidget";
import { PersonalTasksPanel } from "@/components/personal-tasks";
import { QuestsPanel } from "@/components/quests";
import { RecentXpHistory } from "@/components/gamification/RecentXpHistory";
import { AdminXpPanel } from "@/components/gamification/AdminXpPanel";
import { usePersonalTasks } from "@/hooks/use-personal-tasks";
import { useUserXp } from "@/hooks/use-user-xp";
import { useUserProgress } from "@/hooks/use-user-progress";
import { useAuth } from "@/hooks/use-auth";
import { useGuildTasks } from "@/hooks/use-guild-tasks";
import { useRecentXpEvents } from "@/hooks/use-recent-xp-events";
import { xpForLevel } from "@/lib/user-xp";

export default function MySpace() {
  const { user, isAdmin } = useAuth();
  const { summary } = usePersonalTasks();
  const { xp } = useUserXp();
  const { progress, loading: progressLoading } = useUserProgress();
  const { tasks: guildTasks } = useGuildTasks();
  const { events: xpEvents, loading: xpLoading } = useRecentXpEvents(20);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = useMemo(() => {
    const t = searchParams.get("tab");
    return t === "quests" || t === "xp" ? t : "tasks";
  }, [searchParams]);

  const myGuildOpen = guildTasks.filter(
    (t) => t.assigned_to === user?.id && (t.status === "pending" || t.status === "in_progress"),
  ).length;

  const level = xp?.level ?? 1;
  const totalXp = xp?.total_xp ?? 0;
  const currentBase = xpForLevel(level);
  const nextBase = xpForLevel(level + 1);
  const withinLevel = Math.max(0, totalXp - currentBase);
  const rangeLevel = Math.max(1, nextBase - currentBase);

  return (
    <div className="min-h-dvh bg-background p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackHomeButtons />
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
              ZForces · Meu Espaço
            </div>
            <h1 className="font-display text-2xl font-semibold flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" /> Meu Espaço
            </h1>
          </div>
        </div>
        <div className="w-full max-w-[260px]">
          <UserXpWidget progress={progress} loading={progressLoading} />
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <ProfileBadge />
          <p className="text-xs text-muted-foreground mt-2">
            Sua área privada — tarefas pessoais, XP e conquistas em um só lugar.
          </p>
        </div>

        <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-4 space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Nível
          </div>
          <div className="font-display text-3xl font-bold text-primary tabular-nums">Lv {level}</div>
          <div className="text-xs text-muted-foreground tabular-nums">
            {totalXp} XP · {withinLevel}/{rangeLevel} até Lv {level + 1}
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-primary/60"
              style={{ width: `${Math.min(100, (withinLevel / rangeLevel) * 100)}%` }}
            />
          </div>
          {xp?.current_streak ? (
            <div className="text-xs text-muted-foreground">
              🔥 Streak atual: <span className="font-semibold text-foreground">{xp.current_streak} dias</span>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
            Resumo rápido
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <div className="font-display text-2xl font-bold text-primary tabular-nums">{summary.today}</div>
              <div className="text-[10px] uppercase text-muted-foreground">Hoje</div>
            </div>
            <div>
              <div className={`font-display text-2xl font-bold tabular-nums ${summary.overdue > 0 ? "text-destructive" : "text-foreground"}`}>
                {summary.overdue}
              </div>
              <div className="text-[10px] uppercase text-muted-foreground">Atrasadas</div>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="w-full justify-start">
            <Link to="/tarefas-da-guilda">
              <Swords className="h-4 w-4 mr-1.5" /> Guilda: {myGuildOpen} abertas
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v })}>
        <TabsList>
          <TabsTrigger value="tasks">
            <Lock className="h-3.5 w-3.5 mr-1.5" /> Minhas tarefas
          </TabsTrigger>
          <TabsTrigger value="quests">
            <Trophy className="h-3.5 w-3.5 mr-1.5" /> Quests
          </TabsTrigger>
          <TabsTrigger value="xp">
            <History className="h-3.5 w-3.5 mr-1.5" /> XP e Níveis
          </TabsTrigger>
        </TabsList>
        <TabsContent value="tasks" className="mt-4">
          <PersonalTasksPanel />
        </TabsContent>
        <TabsContent value="quests" className="mt-4">
          <QuestsPanel />
        </TabsContent>
        <TabsContent value="xp" className="mt-4 space-y-4">
          {isAdmin && <AdminXpPanel />}
          <RecentXpHistory events={xpEvents} loading={xpLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
