import confetti from "canvas-confetti";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * Verifica se o podcast agora tem as 3 etapas concluídas. Se sim, dispara
 * confetti e toast de celebração. Idempotente — safe chamar múltiplas vezes.
 */
export async function celebratePodcastIfCompleted(podcastId: string, justCompletedPostId?: string) {
  const { data, error } = await supabase
    .from("posts")
    .select("id, podcast_stage, completed")
    .eq("podcast_id", podcastId);
  if (error || !data) return;

  const stages = new Set<string>();
  for (const p of data as Array<{ id: string; podcast_stage: string | null; completed: boolean | null }>) {
    if (p.podcast_stage && (p.completed || p.id === justCompletedPostId)) {
      stages.add(p.podcast_stage);
    }
  }
  if (stages.size < 3) return;

  // Confetti canhão duplo — celebração à altura
  const shoot = (originX: number) => {
    confetti({
      particleCount: 80,
      spread: 70,
      startVelocity: 45,
      origin: { x: originX, y: 0.7 },
      colors: ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6", "#a855f7"],
    });
  };
  shoot(0.2);
  setTimeout(() => shoot(0.8), 150);
  setTimeout(() => shoot(0.5), 300);

  toast.success("Podcast concluído! 🎉", {
    description: "Gravação, edição e publicação prontas. Bom trabalho!",
    duration: 5000,
  });
}
