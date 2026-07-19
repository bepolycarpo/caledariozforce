import { useEffect, useState } from "react";
import { Shield, Minus, Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { createLogger } from "@/lib/logger";

const log = createLogger("admin-xp-panel");

type Member = { id: string; display_name: string; email: string | null };

const PRESETS = [5, 10, 25, 50, 100];

export function AdminXpPanel() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>("");
  const [amount, setAmount] = useState<string>("10");
  const [reason, setReason] = useState<string>("");
  const [busy, setBusy] = useState<null | "grant" | "deduct">(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("admin_list_profiles");
      if (error) {
        log.error("failed to load profiles", error);
        toast({ title: "Erro ao carregar membros", variant: "destructive" });
      } else {
        setMembers(
          (data ?? [])
            .filter((p: { approved: boolean }) => p.approved)
            .map((p: { id: string; display_name: string; email: string | null }) => ({
              id: p.id,
              display_name: p.display_name,
              email: p.email,
            }))
            .sort((a: Member, b: Member) => a.display_name.localeCompare(b.display_name)),
        );
      }
      setLoading(false);
    })();
  }, []);

  const submit = async (direction: "grant" | "deduct") => {
    const n = Math.floor(Math.abs(Number(amount)));
    if (!userId) {
      toast({ title: "Selecione um membro", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(n) || n <= 0) {
      toast({ title: "Informe uma quantidade de XP válida", variant: "destructive" });
      return;
    }
    setBusy(direction);
    const delta = direction === "grant" ? n : -n;
    const { data, error } = await supabase.rpc("admin_adjust_user_xp", {
      _user_id: userId,
      _delta: delta,
      _reason: reason.trim() || null,
    });
    setBusy(null);
    if (error) {
      log.error("adjust xp failed", error);
      toast({ title: "Falha ao ajustar XP", description: error.message, variant: "destructive" });
      return;
    }
    const res = (data ?? {}) as { total_xp?: number; level?: number };
    const member = members.find((m) => m.id === userId);
    toast({
      title: direction === "grant" ? `+${n} XP concedidos` : `-${n} XP removidos`,
      description: `${member?.display_name ?? "Membro"} · Total: ${res.total_xp ?? "?"} XP · Lv ${res.level ?? "?"}`,
    });
    setReason("");
  };

  return (
    <section className="rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 to-transparent p-4 md:p-5 space-y-4">
      <header className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-amber-500" />
        <div>
          <h2 className="font-display text-lg font-semibold">Dar XP (Mestre da Guilda)</h2>
          <p className="text-xs text-muted-foreground">
            Conceda ou remova XP de qualquer membro. Cada ajuste fica registrado no histórico.
          </p>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Membro</Label>
          <Select value={userId} onValueChange={setUserId} disabled={loading}>
            <SelectTrigger>
              <SelectValue placeholder={loading ? "Carregando…" : "Selecione um membro"} />
            </SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.display_name} {m.email ? <span className="text-muted-foreground">· {m.email}</span> : null}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="xp-amount">Quantidade de XP</Label>
          <Input
            id="xp-amount"
            type="number"
            min={1}
            step={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="numeric"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {PRESETS.map((p) => (
              <Button
                key={p}
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs"
                onClick={() => setAmount(String(p))}
              >
                {p}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="xp-reason">Motivo (opcional)</Label>
        <Textarea
          id="xp-reason"
          placeholder="Ex.: destaque na missão da semana, ajuste retroativo, etc."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => submit("grant")}
          disabled={!!busy || !userId}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {busy === "grant" ? (
            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
          ) : (
            <Plus className="h-4 w-4 mr-1.5" />
          )}
          Dar XP
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={() => submit("deduct")}
          disabled={!!busy || !userId}
        >
          {busy === "deduct" ? (
            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
          ) : (
            <Minus className="h-4 w-4 mr-1.5" />
          )}
          Remover XP
        </Button>
      </div>
    </section>
  );
}
