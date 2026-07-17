import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Post } from "@/lib/posts";
import { playNewPostChime } from "@/lib/sound";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";

const log = createLogger("use-posts");

export function usePosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const readyRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    const fetchAll = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .order("date", { ascending: true });
      if (!mounted) return;
      if (error) {
        // Onda 5.1: erro antes engolido silenciosamente. Sem toast para preservar UX.
        log.warn("initial fetch failed", error);
      } else if (data) {
        setPosts(data as Post[]);
      }
      setLoading(false);
      // small delay so initial realtime backfill doesn't trigger sound
      setTimeout(() => { readyRef.current = true; }, 800);
    };

    fetchAll();

    const channel = supabase
      .channel("posts-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        (payload) => {
          setLastUpdate(new Date());
          if (payload.eventType === "INSERT") {
            const newPost = payload.new as Post;
            setPosts((prev) => {
              if (prev.some((p) => p.id === newPost.id)) return prev;
              return [...prev, newPost];
            });
            if (readyRef.current) {
              playNewPostChime();
              toast.success(`Nova postagem: ${newPost.title}`);
            }
          } else if (payload.eventType === "UPDATE") {
            setPosts((prev) =>
              prev.map((p) => (p.id === (payload.new as Post).id ? (payload.new as Post) : p))
            );
          } else if (payload.eventType === "DELETE") {
            setPosts((prev) => prev.filter((p) => p.id !== (payload.old as Post).id));
          }
        }
      )
      .subscribe((status, err) => {
        // Onda 5.1: diagnóstico do canal realtime. Sem UI, sem retry manual —
        // o cliente Supabase já faz reconexão automática.
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          log.warn(`realtime channel ${status.toLowerCase()}`, err);
        }
      });

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { posts, loading, lastUpdate };
}
