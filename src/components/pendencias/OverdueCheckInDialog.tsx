import { useState, useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Lock } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { OperationItem } from "@/components/operations-panel/types";
import { confirmOverdueCheckin } from "@/lib/overdue-checkin";

interface Props {
  item: OperationItem | null;
  onClose: () => void;
  onDone?: () => void;
}

export function OverdueCheckInDialog({ item, onClose, onDone }: Props) {
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setPassword("");
      setNote("");
      setError(null);
    }
  }, [item]);

  if (!item) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      const res = await confirmOverdueCheckin({
        item,
        password,
        note: note.trim() || null,
      });
      const emailInfo =
        typeof res.emailsSent === "number"
          ? ` (${res.emailsSent} aviso${res.emailsSent === 1 ? "" : "s"} enviado${res.emailsSent === 1 ? "" : "s"})`
          : "";
      toast.success(`Check-in confirmado${emailInfo}`, {
        icon: <CheckCircle2 className="h-4 w-4" />,
      });
      onDone?.();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha ao confirmar.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!item} onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            Confirmar check-in
          </DialogTitle>
          <DialogDescription>
            Marque a pendência atrasada <strong>“{item.title}”</strong> como concluída.
            Todos os usuários da equipe vão receber um e-mail informando quem fez o check-in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="checkin-password" className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Sua senha
            </Label>
            <Input
              id="checkin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite a sua senha de acesso"
              required
              disabled={busy}
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground">
              É a mesma senha que você usa para entrar na Agenda ZFORCE.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="checkin-note">Observação (opcional)</Label>
            <Textarea
              id="checkin-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: publicado hoje, cliente aprovou por WhatsApp…"
              rows={2}
              maxLength={500}
              disabled={busy}
            />
          </div>

          {error && (
            <div className="rounded-md bg-destructive/10 text-destructive px-3 py-2 text-sm">
              {error}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy || password.length < 6}>
              {busy ? (
                <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Confirmando…</>
              ) : (
                <><CheckCircle2 className="h-4 w-4 mr-1.5" /> Confirmar check-in</>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
