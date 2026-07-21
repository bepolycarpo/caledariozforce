import { useEffect, useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import type { OperationItem } from "@/components/operations-panel/types";

const log = createLogger("reschedule-dialog");

interface Props {
  item: OperationItem | null;
  onClose: () => void;
  onDone?: () => void;
}

function extractRawId(item: OperationItem): string {
  if (item.source === "post") return item.id.replace(/^post-/, "");
  if (item.source === "daily") return item.id.replace(/^daily-/, "");
  throw new Error("unsupported_source");
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function RescheduleDialog({ item, onClose, onDone }: Props) {
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setDate(item.date ?? todayISO());
      setError(null);
    }
  }, [item]);

  if (!item) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !date) return;
    setBusy(true);
    setError(null);
    try {
      const rawId = extractRawId(item);
      const table = item.source === "post" ? "posts" : "daily_items";
      const { error: upErr } = await supabase
        .from(table as any)
        .update({ date } as any)
        .eq("id", rawId);
      if (upErr) throw upErr;
      toast.success("Data atualizada");
      onDone?.();
      onClose();
    } catch (err) {
      log.error("reschedule failed", err);
      setError(err instanceof Error ? err.message : "Falha ao atualizar a data.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!item} onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4" />
            Mudar data
          </DialogTitle>
          <DialogDescription>
            Escolha a nova data para <strong>“{item.title}”</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="reschedule-date">Nova data</Label>
            <Input
              id="reschedule-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              disabled={busy}
              autoFocus
            />
            {item.date && (
              <p className="text-[11px] text-muted-foreground">
                Data atual: {item.date}
              </p>
            )}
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
            <Button type="submit" disabled={busy || !date || date === item.date}>
              {busy ? (
                <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Salvando…</>
              ) : (
                <><CalendarClock className="h-4 w-4 mr-1.5" /> Salvar nova data</>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
