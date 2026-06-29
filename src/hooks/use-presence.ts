import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface PresenceUser {
  key: string;
  name: string;
  ts: number;
}

export function usePresence(name: string) {
  const [users, setUsers] = useState<PresenceUser[]>([]);

  useEffect(() => {
    const key = (typeof crypto !== "undefined" && "randomUUID" in crypto)
      ? crypto.randomUUID()
      : `u-${Math.random().toString(36).slice(2)}`;

    const channel = supabase.channel("presence-planner", {
      config: { presence: { key } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, Array<{ name: string; ts: number }>>;
        const list: PresenceUser[] = [];
        for (const [k, metas] of Object.entries(state)) {
          const m = metas[0];
          list.push({ key: k, name: m?.name || "Visitante", ts: m?.ts || 0 });
        }
        setUsers(list);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ name: name || "Visitante", ts: Date.now() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [name]);

  return users;
}
