import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const SNOOZE_KEY = "zforce:registration-prompt-later";

/**
 * Toda vez que a pessoa entra na agenda sem a ficha cadastral completa,
 * aparece "Atualize seu cadastro". "Depois" vale só até a próxima entrada.
 * Espera outras janelas (como o alerta de missões) fecharem antes de abrir.
 */
export function RegistrationPrompt() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [needed, setNeeded] = useState<null | "new" | "incomplete">(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
      if (sessionStorage.getItem(SNOOZE_KEY)) return;
    } catch {
      /* sem sessionStorage: pergunta mesmo assim */
    }
    let alive = true;
    void supabase
      .from("member_registrations")
      .select("completed_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive || error) return;
        if (!data) setNeeded("new");
        else if (!data.completed_at) setNeeded("incomplete");
      });
    return () => {
      alive = false;
    };
  }, [user]);

  // Abre só quando não há outra janela aberta na tela.
  useEffect(() => {
    if (!needed || open) return;
    const tryOpen = () => {
      if (!document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        setOpen(true);
        return true;
      }
      return false;
    };
    let cleanup = () => {};
    const first = window.setTimeout(() => {
      if (tryOpen()) return;
      const timer = window.setInterval(() => {
        if (tryOpen()) window.clearInterval(timer);
      }, 1500);
      cleanup = () => window.clearInterval(timer);
    }, 1200);
    return () => {
      window.clearTimeout(first);
      cleanup();
    };
  }, [needed, open]);

  const later = () => {
    try {
      sessionStorage.setItem(SNOOZE_KEY, "1");
    } catch {
      /* noop */
    }
    setOpen(false);
    setNeeded(null);
  };

  const go = () => {
    setOpen(false);
    setNeeded(null);
    navigate("/perfil#ficha");
  };

  const name = profile?.display_name?.trim().split(/\s+/)[0];

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : later())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mx-auto mb-1 grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary sm:mx-0">
            <ClipboardList className="h-6 w-6" aria-hidden />
          </span>
          <DialogTitle>Atualize seu cadastro{name ? `, ${name}` : ""}</DialogTitle>
          <DialogDescription>
            {needed === "incomplete"
              ? "Sua ficha cadastral da ZFORCE está pela metade. Termina rapidinho: leva uns 2 minutos."
              : "A ZFORCE agora tem uma ficha cadastral para cada membro: nome, como você gosta de ser chamado, aniversário, contato e endereço. Leva uns 2 minutos."}
          </DialogDescription>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">Só você e os administradores veem seus dados.</p>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={later}>
            Depois
          </Button>
          <Button onClick={go}>
            <ClipboardList /> Preencher agora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
