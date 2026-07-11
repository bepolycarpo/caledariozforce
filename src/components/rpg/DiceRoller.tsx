import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Dices, Sparkles, Trash2, Eye, EyeOff, History, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useRpgDice } from "@/hooks/use-rpg-dice";
import { DICE_COUNTS, DICE_SIDES, QUICK_ROLLS, parseAndRoll, type DieResult } from "@/lib/rpg";

type LastRoll = {
  formula: string;
  total: number;
  results: DieResult[];
  modifier: number;
  advantage?: string;
} | null;

type AdvMode = "none" | "advantage" | "disadvantage";

/** Se advMode ativo e a fórmula contém apenas 1 dado d20 (com/sem modificador), converte em "2d20 vantagem/desvantagem". */
function applyAdvantage(formula: string, mode: AdvMode): string {
  if (mode === "none") return formula;
  const clean = formula.trim().toLowerCase().replace(/\s+/g, "");
  const m = clean.match(/^(\d*)d20([+-]\d+)?$/);
  if (!m) return formula; // não aplica em fórmulas complexas
  const mod = m[2] ?? "";
  return `2d20${mod} ${mode === "advantage" ? "vantagem" : "desvantagem"}`;
}

function useCountUp(target: number, durationMs = 350) {
  const [value, setValue] = useState(target);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    const start = performance.now();
    const from = value;
    const delta = target - from;
    if (delta === 0) return;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + delta * eased));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return value;
}

function detectOutcome(results: DieResult[]): "crit" | "fail" | null {
  // considera só o "dado mantido" para vantagem/desvantagem; para os demais, procura d20 não descartado
  const d20s = results.filter((r) => r.sides === 20 && !r.dropped);
  if (d20s.length === 0) return null;
  if (d20s.some((r) => r.value === 20)) return "crit";
  if (d20s.every((r) => r.value === 1)) return "fail";
  return null;
}

function safeHaptic(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}

export function DiceRoller() {
  const { user } = useAuth();
  const { rolls, loading, record, clearMine } = useRpgDice();

  const [custom, setCustom] = useState("2d6+2");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [adv, setAdv] = useState<AdvMode>("none");
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastLocal, setLastLocal] = useState<LastRoll>(null);
  const [rollTick, setRollTick] = useState(0); // dispara animação de "pop"

  // Restaura a última rolagem a partir do histórico ao montar / quando chega novo item
  useEffect(() => {
    if (lastLocal || rolls.length === 0) return;
    const r = rolls[0];
    setLastLocal({
      formula: r.formula,
      total: r.total,
      results: (r.dice_results_json as DieResult[]) ?? [],
      modifier: r.modifier,
      advantage: r.roll_type === "advantage" || r.roll_type === "disadvantage" ? r.roll_type : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolls]);

  const displayTotal = useCountUp(lastLocal?.total ?? 0);

  async function roll(rawFormula: string, note?: string, rollType?: string) {
    const formula = applyAdvantage(rawFormula, adv);
    try {
      const bd = parseAndRoll(formula);
      setLastLocal({
        formula: bd.formula,
        total: bd.total,
        results: bd.results,
        modifier: bd.modifier,
        advantage: bd.advantage,
      });
      setRollTick((t) => t + 1);

      const outcome = detectOutcome(bd.results);
      if (outcome === "crit") {
        toast.success("🔥 CRÍTICO!", { description: `${bd.formula} = ${bd.total}` });
        safeHaptic([25, 40, 60]);
      } else if (outcome === "fail") {
        toast.error("💀 Falha crítica!", { description: `${bd.formula} = ${bd.total}` });
        safeHaptic([80, 30, 80]);
      } else {
        safeHaptic(15);
      }

      if (visibility === "private") {
        toast.info("Rolagem privada", { description: "Só você vê no histórico." });
      }

      await record(bd, visibility, {
        note,
        rollType: rollType ?? bd.advantage ?? "custom",
      });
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
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-widest font-semibold text-primary/80 mb-1">Última rolagem</div>
              {lastLocal ? (
                <>
                  <div
                    key={rollTick}
                    className="font-display text-3xl sm:text-4xl font-bold tabular-nums animate-in zoom-in-50 duration-300"
                  >
                    🎲 {displayTotal}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {lastLocal.formula}
                    {lastLocal.advantage && ` · ${lastLocal.advantage === "advantage" ? "vantagem" : "desvantagem"}`}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {lastLocal.results.map((r, i) => {
                      const isMax = !r.dropped && r.value === r.sides && r.sides >= 20;
                      const isMin = !r.dropped && r.value === 1 && r.sides >= 20;
                      return (
                        <span
                          key={i}
                          className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border text-sm font-bold tabular-nums transition ${
                            r.dropped
                              ? "opacity-40 line-through border-border"
                              : isMax
                              ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : isMin
                              ? "border-destructive/50 bg-destructive/10 text-destructive"
                              : "border-border bg-card"
                          }`}
                          title={`d${r.sides}${(r.sign ?? 1) < 0 ? " (subtrai)" : ""}`}
                        >
                          {(r.sign ?? 1) < 0 ? "−" : ""}{r.value}
                        </span>
                      );
                    })}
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
            <div className="flex flex-col items-end gap-2 shrink-0">
              <VisibilityToggle value={visibility} onChange={setVisibility} />
              <AdvantageToggle value={adv} onChange={setAdv} />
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
              placeholder="ex: 2d8, 3d6+2, 1d20+5"
              className="h-10 font-mono"
              onKeyDown={(e) => { if (e.key === "Enter") roll(custom); }}
            />
            <Button onClick={() => roll(custom)} className="rounded-full">
              <Dices className="h-4 w-4 mr-1.5" /> Rolar
            </Button>
          </div>
          <div className="text-[11px] text-muted-foreground mt-1.5">
            Aceita: <code>2d8</code>, <code>3d6+2</code>, <code>1d20-1</code>. Vantagem/desvantagem no toggle acima aplica em d20.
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
                className={`rounded-lg border p-2 text-xs animate-in fade-in slide-in-from-top-1 duration-200 ${mine ? "border-primary/40 bg-primary/5" : "border-border bg-background/40"}`}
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
                        {(d.sign ?? 1) < 0 ? "−" : ""}{d.value}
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

function AdvantageToggle({ value, onChange }: { value: AdvMode; onChange: (v: AdvMode) => void }) {
  return (
    <div className="inline-flex items-center border rounded-full p-0.5 bg-muted/50 text-[11px]" title="Aplica em d20">
      <button
        onClick={() => onChange(value === "advantage" ? "none" : "advantage")}
        className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${value === "advantage" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-sm font-semibold" : "text-muted-foreground"}`}
      >
        <TrendingUp className="h-3 w-3" /> Vant.
      </button>
      <button
        onClick={() => onChange(value === "disadvantage" ? "none" : "disadvantage")}
        className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${value === "disadvantage" ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 shadow-sm font-semibold" : "text-muted-foreground"}`}
      >
        <TrendingDown className="h-3 w-3" /> Desv.
      </button>
    </div>
  );
}
