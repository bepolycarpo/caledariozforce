import { useMissionAttention } from "@/hooks/use-mission-attention";

/**
 * O pop-up foi removido a pedido do usuário (ficou bugado).
 * Mantemos apenas o "alerta de atenção": título da aba piscando e
 * notificação nativa do navegador quando há missões abertas.
 * O banner grande na home (MissionsHomeBanner) continua exibindo as missões.
 */
export function MissionAlertDialog() {
  useMissionAttention();
  return null;
}
