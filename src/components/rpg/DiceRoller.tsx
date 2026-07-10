import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Dices, Sparkles, Trash2, Eye, EyeOff, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useRpgDice } from "@/hooks/use-rpg-dice";
import { DICE_COUNTS, DICE_SIDES, QUICK_ROLLS, parseAndRoll, type DieResult } from "@/lib/rpg";

export function DiceRoller() {
  const { user } = useAuth();
  const { rolls, loading, record, clearMine } = useRpgDice();

  const [custom, setCustom] = useState("2d6+2");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastLocal, setLastLocal] = useState<{
    formula: string; total: number; results: DieResult[]; modifier: number; advantage?: string;
  } | null>(null);

  async function roll(formula: string, note?: string, rollType?: string) {
    try {
      const bd = parseAndRoll(formula);
      setLastLocal({
        formula: bd.formula,
        total: bd.total,
        results: bd.results,
        modifier: bd.modifier,
        advantage: bd.advantage,
      });
      await record(bd, visibility, { note, rollType });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fórmula inválida");
    }
  }

  const myRolls = useMemo(() => rolls.filter((r) => r.user_id === user?.id).length, [rolls, user?.id]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      {/* Painel principal */}
      <div className="space-y-4">
        {/* Rolagem em destaque */}
        <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card/80 to-background p-5">
          <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-widest font-semibold text-primary/80 mb-1">Última rolagem</div>
              {lastLocal ? (
                <>
                  <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                    🎲 {lastLocal.total}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {lastLocal.formula}
                    {lastLocal.advantage && ` · ${lastLocal.advantage === "advantage" ? "vantagem" : "desvantagem"}`}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {lastLocal.results.map((r, i) => (
                      <span
                        key={i}
                        className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border text-sm font-bold tabular-nums ${
                          r.dropped
                            ? "opacity-40 line-through border-border"
                            : r.value === r.sides
                            ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : Math.abs(r.value) === 1
                            ? "border-destructive/50 bg-destructive/10 text-destructive"
                            : "border-border bg-card"
                        }`}
                        title={`d${r.sides}`}
                      >
                        {r.value}
                      </span>
                    ))}
                    {lastLocal.modifier !== 0 && (
                      <span className="inline-flex items-center h-8 px-2 rounded-lg border border-primary/40 bg-primary/10 text-sm font-semibold tabular-nums">
                        {lastLocal.modifier > 0 ? `+${lastLocal.modifier}` : lastLocal.modifier}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-sm text-muted-foreground">Role algum dado para começar a lenda.</div>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <VisibilityToggle value={visibility} onChange={setVisibility} />
            </div>
          </div>
        </div>

        {/* Botões rápidos */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Atalhos</div>
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
            {QUICK_ROLLS.map((q) => (
              <button
                key={q.label}
                onClick={() => roll(q.formula, q.label, q.type)}
                className={`btn-press rounded-xl border bg-gradient-to-br p-3 text-left hover:shadow-glow transition ${q.tone}`}
              >
                <div className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{q.label}</div>
                <div className="font-display text-lg font-bold">{q.formula}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Grid completo de dados */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Dados</div>
          <div className="space-y-1.5">
            {DICE_SIDES.map((sides) => (
              <div key={sides} className="flex items-center gap-1.5 flex-wrap">
                <span className="w-12 text-xs font-semibold text-muted-foreground">d{sides}</span>
                {DICE_COUNTS.map((n) => {
                  if (sides === 100 && n > 1) return null;
                  return (
                    <button
                      key={n}
                      onClick={() => roll(`${n}d${sides}`)}
                      className="btn-press rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:border-primary/50 hover:bg-primary/5 transition tabular-nums"
                    >
                      {n}d{sides}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Custom */}
        <div className="rounded-xl border bg-card/60 p-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Rolagem customizada</div>
          <div className="flex gap-2">
            <Input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="ex: 2d8, 3d6+2, 1d20+5, 2d20 vantagem"
              className="h-10 font-mono"
              onKeyDown={(e) => { if (e.key === "Enter") roll(custom); }}
            />
            <Button onClick={() => roll(custom)} className="rounded-full">
              <Dices className="h-4 w-4 mr-1.5" /> Rolar
            </Button>
          </div>
          <div className="text-[11px] text-muted-foreground mt-1.5">
            Aceita: <code>2d8</code>, <code>3d6+2</code>, <code>1d20-1</code>, <code>2d20 vantagem</code>, <code>2d20 desvantagem</code>.
          </div>
        </div>
      </div>

      {/* Histórico */}
      <aside className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur p-3 flex flex-col max-h-[70vh]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-display font-semibold flex items-center gap-1.5">
            <History className="h-4 w-4 text-primary" /> Histórico
          </h3>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive"
            disabled={myRolls === 0}
            onClick={() => setConfirmClear(true)}
            title="Limpar minhas rolagens"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Limpar
          </Button>
        </div>
        <div className="overflow-y-auto flex-1 space-y-1.5 pr-1">
          {loading && <div className="text-xs text-muted-foreground p-2">Carregando…</div>}
          {!loading && rolls.length === 0 && (
            <div className="text-xs text-muted-foreground p-4 text-center">
              Sem rolagens ainda. Bora tirar um crítico!
            </div>
          )}
          {rolls.map((r) => {
            const mine = r.user_id === user?.id;
            const time = new Date(r.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
            const dice = (r.dice_results_json as DieResult[]) ?? [];
            return (
              <div
                key={r.id}
                className={`rounded-lg border p-2 text-xs ${mine ? "border-primary/40 bg-primary/5" : "border-border bg-background/40"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold flex items-center gap-1 truncate">
                    <Sparkles className="h-3 w-3 text-primary shrink-0" />
                    <span className="truncate">{r.player_display || "Jogador"}</span>
                  </div>
                  <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                    r.visibility === "public" ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                  }`}>
                    {r.visibility === "public" ? "pública" : "privada"}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground truncate">{r.formula}</span>
                  <span className="font-display font-bold text-base tabular-nums">{r.total}</span>
                </div>
                {dice.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {dice.slice(0, 12).map((d, i) => (
                      <span
                        key={i}
                        className={`inline-flex items-center justify-center min-w-5 h-5 px-1 rounded border text-[10px] font-semibold tabular-nums ${
                          d.dropped ? "opacity-40 line-through" : "bg-background"
                        }`}
                      >
                        {d.value}
                      </span>
                    ))}
                    {r.modifier !== 0 && (
                      <span className="inline-flex items-center h-5 px-1 rounded border border-primary/40 bg-primary/10 text-[10px] font-semibold tabular-nums">
                        {r.modifier > 0 ? `+${r.modifier}` : r.modifier}
                      </span>
                    )}
                  </div>
                )}
                {r.note && <div className="mt-1 text-[11px] text-muted-foreground italic truncate">"{r.note}"</div>}
                <div className="text-[10px] text-muted-foreground/70 mt-0.5">{time}</div>
              </div>
            );
          })}
        </div>
      </aside>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar minhas rolagens?</AlertDialogTitle>
            <AlertDialogDescription>
              Apaga só o seu histórico ({myRolls} rolagens). Rolagens de outros jogadores continuam intactas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                try { await clearMine(); toast.success("Histórico limpo."); }
                catch (err) { toast.error(err instanceof Error ? err.message : "Erro."); }
                finally { setConfirmClear(false); }
              }}
            >
              Limpar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function VisibilityToggle({ value, onChange }: { value: "public" | "private"; onChange: (v: "public" | "private") => void }) {
  return (
    <div className="inline-flex items-center border rounded-full p-0.5 bg-muted/50 text-[11px]">
      <button
        onClick={() => onChange("public")}
        className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${value === "public" ? "bg-background shadow-sm font-semibold" : "text-muted-foreground"}`}
      >
        <Eye className="h-3 w-3" /> Pública
      </button>
      <button
        onClick={() => onChange("private")}
        className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${value === "private" ? "bg-background shadow-sm font-semibold" : "text-muted-foreground"}`}
      >
        <EyeOff className="h-3 w-3" /> Privada
      </button>
    </div>
  );
}
