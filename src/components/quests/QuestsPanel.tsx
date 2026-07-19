import { useState } from "react";
import { Award, Sparkles, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useQuests } from "@/hooks/use-quests";
import { questTypeLabel, type QuestWithProgress } from "@/lib/quests";
import { playQuestComplete } from "@/lib/dragon-roar";

export function QuestsPanel() {
  const { quests, loading, claim } = useQuests();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleClaim(item: QuestWithProgress) {
    setBusyId(item.quest.id);
    try {
      const result = await claim(item.quest.id);
      if (result.claimed) {
        try { playQuestComplete(); } catch { /* noop */ }
        toast({
          title: `Quest concluída! +${result.xp_awarded ?? item.quest.xp_reward} XP`,
          description: `Nível ${result.level ?? "—"} · ${result.total_xp ?? "—"} XP total`,
        });
      } else if (result.already_claimed) {
        toast({ title: "Recompensa já resgatada" });
      } else if (result.error) {
        toast({ title: "Ainda não disponível", description: result.error });
      }
    } catch (err) {
      toast({
        title: "Não foi possível resgatar",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <header>
        <h2 className="font-display text-xl font-semibold flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" /> Quests da Guilda
        </h2>
        <p className="text-xs text-muted-foreground">
          Metas periódicas que somam XP e reforçam o hábito coletivo.
        </p>
      </header>

      {loading ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Carregando quests…</div>
      ) : quests.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Nenhuma quest ativa"
          hints={["Os Mestres publicarão novas quests em breve — fique de olho."]}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {quests.map((item) => (
            <QuestCard
              key={item.quest.id}
              item={item}
              onClaim={handleClaim}
              busy={busyId === item.quest.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function QuestCard({
  item,
  onClaim,
  busy,
}: {
  item: QuestWithProgress;
  onClaim: (item: QuestWithProgress) => void | Promise<void>;
  busy?: boolean;
}) {
  const { quest, progress, target, ratio, claimed, completed } = item;
  return (
    <article className="rounded-xl border border-border/60 bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-[10px]">{questTypeLabel(quest.quest_type)}</Badge>
            {claimed && (
              <Badge className="bg-success/15 text-success border-success/30 text-[10px]">
                <Award className="h-3 w-3 mr-1" /> Resgatada
              </Badge>
            )}
          </div>
          <h3 className="font-semibold mt-1 truncate">{quest.title}</h3>
          {quest.description && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{quest.description}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-lg font-bold text-primary tabular-nums">
            +{quest.xp_reward}
          </div>
          <div className="text-[10px] uppercase text-muted-foreground tracking-wider">XP</div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
          <span>Progresso</span>
          <span className="tabular-nums">{progress} / {target}</span>
        </div>
        <Progress value={ratio * 100} />
      </div>

      <Button
        size="sm"
        variant={completed && !claimed ? "default" : "outline"}
        disabled={!completed || claimed || busy}
        onClick={() => void onClaim(item)}
        className="w-full"
      >
        {claimed ? "Recompensa resgatada" : completed ? "Resgatar recompensa" : `Faltam ${Math.max(0, target - progress)}`}
      </Button>
    </article>
  );
}
