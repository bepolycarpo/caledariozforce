import { useRealtimeCollection } from "@/hooks/use-realtime-collection";
import type { Post } from "@/lib/posts";
import { playNewPostChime } from "@/lib/sound";
import { toast } from "sonner";

export function usePosts() {
  const { rows, loading, lastUpdate } = useRealtimeCollection<Post & Record<string, unknown>>({
    table: "posts",
    order: [{ column: "date", ascending: true }],
    insertAt: "end",
    onInsert: (post, ready) => {
      // Durante o backfill inicial não toca som nem avisa — evita rajada ao abrir.
      if (!ready) return;
      playNewPostChime();
      toast.success(`Nova postagem: ${post.title}`);
    },
  });

  return { posts: rows as Post[], loading, lastUpdate };
}
