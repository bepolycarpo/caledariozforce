/**
 * Alerta de missões: aparece quando a pessoa entra no calendário e tem missões
 * com prazo até hoje que ainda não foram concluídas.
 *
 * Fechar ("Lembrar depois") só esconde até a próxima entrada no app.
 * Para tirar uma missão do alerta, a pessoa marca o check e assina com o
 * próprio nome; a assinatura fica salva na nota de conclusão da missão.
 */
import { useEffect, useMemo, useState } from "react";
import { BellRing, Check, PenLine } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useOperations, type OpsMission } from "@/hooks/use-operations";
import { localDateISO } from "@/lib/task-core";
import { daysLate, missionsToAlert, signatureMatches } from "@/lib/mission-alert";

const SESSION_KEY = "zforce:mission-alert-dismissed";

function wasDismissed(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === localDateISO();
  } catch {
    return false;
  }
}

function rememberDismiss() {
  try {
    sessionStorage.setItem(SESSION_KEY, localDateISO());
  } catch {
    /* sem armazenamento: o alerta volta ao recarregar, o que é aceitável */
  }
}

export function MissionAlert() {
  const { user, profile } = useAuth();
  const { missions, loading, complete } = useOperations();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [signing, setSigning] = useState<string | null>(null);

  const today = localDateISO();
  const pending = useMemo(
    () => (user ? missionsToAlert(missions, user.id, today) : []),
    [missions, user, today],
  );

  useEffect(() => {
    if (!loading && !dismissed && pending.length > 0) setOpen(true);
    if (open && pending.length === 0) setOpen(false);
  }, [loading, dismissed, pending.length, open]);

  const close = () => {
    rememberDismiss();
    setDismissed(true);
    setOpen(false);
  };

  const names = [profile?.display_name, user?.user_metadata?.full_name as string | undefined, user?.email?.split("@")[0]];

  const confirm = async (m: OpsMission, typed: string) => {
    if (!signatureMatches(typed, names)) {
      toast.error("Assine com o seu nome, do jeito que está no seu perfil.");
      return false;
    }
    try {
      await complete(m.id, `Concluída pelo alerta · assinado por ${typed.trim()}`);
      toast.success(`"${m.title}" concluída.`);
      setSigning(null);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para concluir a missão.");
      return false;
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-primary" />
            {pending.length === 1 ? "Você tem 1 missão para hoje" : `Você tem ${pending.length} missões para hoje`}
          </DialogTitle>
          <DialogDescription>
            Para tirar uma missão daqui, marque como feita e assine com o seu nome.
          </DialogDescription>
        </DialogHeader>

        <ul className="max-h-[50vh] space-y-2 overflow-y-auto">
          {pending.map((m) => (
            <AlertRow
              key={m.id}
              mission={m}
              late={m.due_date ? daysLate(m.due_date, today) : 0}
              signing={signing === m.id}
              onStart={() => setSigning(m.id)}
              onCancel={() => setSigning(null)}
              onConfirm={(typed) => confirm(m, typed)}
            />
          ))}
        </ul>

        <DialogFooter>
          <Button variant="ghost" onClick={close}>Lembrar depois</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AlertRow({ mission, late, signing, onStart, onCancel, onConfirm }: {
  mission: OpsMission;
  late: number;
  signing: boolean;
  onStart: () => void;
  onCancel: () => void;
  onConfirm: (typed: string) => Promise<boolean>;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <li className="rounded-lg border border-border/70 bg-background/40 p-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onStart}
          aria-label={`Marcar "${mission.title}" como feita`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${signing ? "border-primary bg-primary/15" : "border-muted-foreground/50 hover:border-primary"}`}
        >
          {signing && <Check className="h-3.5 w-3.5 text-primary" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug">{mission.title}</p>
          <p className="text-[11px] text-muted-foreground">
            {late <= 0 ? "Para hoje" : late === 1 ? "Era para ontem" : `Era para ${late} dias atrás`}
          </p>
        </div>
      </div>

      {signing && (
        <form
          className="mt-3 flex flex-wrap items-center gap-2 pl-8"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await onConfirm(typed);
            setBusy(false);
            if (ok) setTyped("");
          }}
        >
          <PenLine className="h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Seu nome"
            aria-label="Assine com o seu nome para confirmar"
            className="h-8 w-40 text-sm"
          />
          <Button type="submit" size="sm" className="h-8" disabled={busy || !typed.trim()}>Confirmar</Button>
          <Button type="button" variant="ghost" size="sm" className="h-8" onClick={onCancel}>Cancelar</Button>
        </form>
      )}
    </li>
  );
}
