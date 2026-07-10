import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { playBellChime } from "@/lib/bell";

type PermState = "default" | "granted" | "denied" | "unsupported";

/**
 * Botão pra ativar notificações do navegador + destravar o som do sino.
 * Navegadores exigem interação do usuário antes de tocar áudio e antes de mostrar
 * notificações nativas — esse botão faz as duas coisas de uma vez.
 */
export function EnableNotificationsButton({ compact = false }: { compact?: boolean }) {
  const [perm, setPerm] = useState<PermState>("default");

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPerm("unsupported");
      return;
    }
    setPerm(Notification.permission as PermState);
  }, []);

  const enable = async () => {
    // 1) Destrava o áudio nesta aba tocando o sino uma vez
    try { playBellChime(0.25); } catch { /* noop */ }

    // 2) Pede permissão de notificação
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.info("Seu navegador não suporta notificações nativas — o som continua funcionando.");
      return;
    }
    if (Notification.permission === "granted") {
      setPerm("granted");
      toast.success("Notificações já estão ativas 🔔");
      return;
    }
    if (Notification.permission === "denied") {
      setPerm("denied");
      toast.error(
        "Notificações bloqueadas no navegador. Abra o cadeado ao lado do endereço e permita as notificações deste site.",
      );
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPerm(result as PermState);
      if (result === "granted") {
        toast.success("Notificações ativas! Você vai ouvir o sino nas novas missões.");
        try {
          new Notification("ZFORCE", { body: "Notificações ativadas com sucesso 🔔" });
        } catch { /* noop */ }
      } else if (result === "denied") {
        toast.error("Permissão negada. O som continua funcionando, mas sem alerta do sistema.");
      }
    } catch {
      toast.error("Não consegui pedir permissão agora. Tente novamente.");
    }
  };

  if (perm === "granted") {
    // Já ativa — botão discreto pra testar o sino
    return (
      <Button
        variant="ghost"
        size={compact ? "icon" : "sm"}
        onClick={() => {
          try { playBellChime(0.3); } catch { /* noop */ }
          toast.success("Sino testado 🔔");
        }}
        aria-label="Testar som do sino"
        title="Notificações ativas — clique pra testar o sino"
        className={compact ? "h-9 w-9" : ""}
      >
        <BellRing className="h-4 w-4 text-primary" />
        {!compact && <span className="ml-1.5">Testar sino</span>}
      </Button>
    );
  }

  const Icon = perm === "denied" ? BellOff : Bell;
  const label = perm === "denied" ? "Notificações bloqueadas" : "Ativar notificações";

  return (
    <Button
      variant={perm === "denied" ? "ghost" : "default"}
      size={compact ? "icon" : "sm"}
      onClick={enable}
      aria-label={label}
      title={label}
      className={compact ? "h-9 w-9 rounded-full" : ""}
    >
      <Icon className="h-4 w-4" />
      {!compact && <span className="ml-1.5">{label}</span>}
    </Button>
  );
}
