import { Card } from "@/components/ui/card";
import { Shield, ScrollText, CheckCircle2, Trophy } from "lucide-react";
import { useGuildProgress } from "@/hooks/use-guild-progress";
import { GuildProgressWidget } from "@/components/gamification/GuildProgressWidget";
import { calculateGuildLevelProgress } from "@/lib/gamification";
import { BackHomeButtons } from "@/components/BackHomeButtons";

export default function GuildPage() {
  const { progress, loading } = useGuildProgress();
  const p = progress ? calculateGuildLevelProgress(progress.total_xp) : null;

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <BackHomeButtons />
      <header className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-primary" aria-hidden />
        <div>
          <h1 className="text-2xl font-bold">Progresso da Guilda</h1>
          <p className="text-sm text-muted-foreground">
            Toda conclusão de postagem ou tarefa contribui para o nível coletivo.
          </p>
        </div>
      </header>

      {loading ? (
        <Card className="p-6"><p className="text-sm text-muted-foreground">Carregando…</p></Card>
      ) : progress && p ? (
        <>
          <GuildProgressWidget progress={progress} compact />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              icon={<ScrollText className="h-4 w-4" />}
              label="Postagens concluídas"
              value={progress.completed_posts_count}
            />
            <StatCard
              icon={<CheckCircle2 className="h-4 w-4" />}
              label="Tarefas concluídas"
              value={progress.completed_tasks_count}
            />
            <StatCard
              icon={<Trophy className="h-4 w-4" />}
              label="Quests coletivas"
              value={progress.completed_quests_count}
            />
          </div>
          <Card className="p-4 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Nível {p.level}</strong> — faltam{" "}
              <strong className="text-foreground tabular-nums">
                {p.xpToNextLevel.toLocaleString("pt-BR")} XP
              </strong>{" "}
              para o próximo nível coletivo. Cada postagem concluída soma <strong>+10 XP</strong> à Guilda; cada
              tarefa concluída, <strong>+10 XP</strong>.
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className="rounded-md bg-primary/10 p-2 text-primary">{icon}</div>
      <div>
        <div className="text-2xl font-bold tabular-nums">{value.toLocaleString("pt-BR")}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
}
