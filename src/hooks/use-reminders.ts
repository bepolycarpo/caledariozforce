import { useEffect } from "react";
import { toast } from "sonner";
import { playNewPostChime } from "@/lib/sound";
import type { Post } from "@/lib/posts";

const STORAGE_KEY = "zforces:reminders-fired";

function loadFired(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}
function saveFired(s: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(s).slice(-200)));
  } catch { /* noop */ }
}

export function useReminders(posts: Post[], hoursBefore: number) {
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const fired = loadFired();
      let changed = false;
      for (const p of posts) {
        if (p.status !== "Agendado" || !p.time) continue;
        const t = p.time.length === 5 ? `${p.time}:00` : p.time;
        const dt = new Date(`${p.date}T${t}`);
        const ms = dt.getTime() - now;
        const target = hoursBefore * 3600 * 1000;
        // janela: entre (target - 30s) e (target)
        if (ms <= target && ms > target - 60 * 1000) {
          const key = `${p.id}:${hoursBefore}`;
          if (!fired.has(key)) {
            fired.add(key);
            changed = true;
            const when = hoursBefore >= 1 ? `${hoursBefore}h` : `${Math.round(hoursBefore * 60)}min`;
            toast.info(`Lembrete: "${p.title}" em ${when}`, { duration: 8000 });
            try { playNewPostChime(); } catch { /* noop */ }
          }
        }
      }
      if (changed) saveFired(fired);
    };
    tick();
    const id = window.setInterval(tick, 30 * 1000);
    return () => window.clearInterval(id);
  }, [posts, hoursBefore]);
}
