import { useEffect, useRef } from "react";
import { useMissions } from "@/hooks/use-missions";

/**
 * Chama atenção de todos os moais quando há missões abertas:
 * - Pisca o título da aba enquanto houver missões não silenciadas
 * - Dispara notificação nativa do navegador (se permitida) pra cada missão nova
 */
export function useMissionAttention() {
  const { openMissions, silenced } = useMissions();
  const originalTitleRef = useRef<string>(typeof document !== "undefined" ? document.title : "");
  const notifiedRef = useRef<Set<string>>(new Set());

  const alerting = openMissions.filter((m) => !silenced.has(m.id));
  const count = alerting.length;

  // Pede permissão de notificação uma vez
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      // Só pede em interação real; tentativa silenciosa aceita se navegador permitir
      try { Notification.requestPermission().catch(() => {}); } catch { /* noop */ }
    }
  }, []);

  // Pisca o título da aba
  useEffect(() => {
    if (typeof document === "undefined") return;
    const original = originalTitleRef.current || document.title;
    if (count === 0) {
      document.title = original;
      return;
    }
    const alt = `🔔 ${count} missão${count > 1 ? "s" : ""} aberta${count > 1 ? "s" : ""} — ZFORCE`;
    let toggle = false;
    const id = window.setInterval(() => {
      toggle = !toggle;
      document.title = toggle ? alt : original;
    }, 1400);
    return () => {
      window.clearInterval(id);
      document.title = original;
    };
  }, [count]);

  // Notificação nativa por missão nova não silenciada
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    alerting.forEach((m) => {
      if (notifiedRef.current.has(m.id)) return;
      notifiedRef.current.add(m.id);
      try {
        const n = new Notification("Nova missão da guilda", {
          body: m.title,
          tag: `mission-${m.id}`,
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
      } catch { /* noop */ }
    });
  }, [alerting]);
}
