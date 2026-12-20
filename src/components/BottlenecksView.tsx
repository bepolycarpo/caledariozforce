/**
 * Painel de gargalos de produção.
 *
 * Mostra em qual etapa do fluxo os conteúdos estão empacando agora, há
 * quantos dias, com quem, e quanto cada etapa costuma segurar um conteúdo.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Clock, Hourglass, Users } from "lucide-react";
import type { Post } from "@/lib/posts";
import { computeBottlenecks, type StageStats } from "@/lib/bottlenecks";
import { useStatusTransitions } from "@/hooks/use-status-transitions";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  posts: Post[];
  lastUpdate: Date;
  onOpenPost: (p: Post) => void;
}

const fmtDays = (d: number) => (d < 1 ? "menos de 1 dia" : `${d.toLocaleString("pt-BR")} ${d === 1 ? "dia" : "dias"}`);

export function BottlenecksView({ posts, lastUpdate, onOpenPost }: Props) {
  // Recarrega o histórico quando as postagens mudam (troca de status ao vivo).
  const { transitions, loading } = useStatusTransitions(lastUpdate.getTime());
  const report = useMemo(() => computeBottlenecks(posts, transitions), [posts, transitions]);
  const maxStuck = Math.max(1, ...report.stages.map((s) => s.stuckCount));

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-32 w-full" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
      </div>
    );
  }

  const worst = report.worst;

  return (
    <div className="space-y-4">
      <section className="exe-window rounded-2xl bg-card p-4 sm:p-5">
        <div className="label-caps text-[10px] text-brand-pink mb-1">GARGALO.EXE</div>
        {worst ? (
          <>
            <h3 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
              Maior gargalo agora: {worst.label}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {worst.overLimitCount} de {worst.stuckCount} conteúdos passaram do limite de {fmtDays(worst.limitDays)}.
              Em média, estão parados há {fmtDays(worst.avgStuckDays)}.
            </p>
          </>
        ) : (
          <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-success" /> Nenhuma etapa passou do limite
          </h3>
        )}
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Stat icon={Hourglass} label="Conteúdos em andamento" value={String(report.totalStuck)} />
          <Stat icon={AlertTriangle} label="Acima do limite da etapa" value={String(report.totalOverLimit)} tone={report.totalOverLimit ? "warn" : undefined} />
          <Stat
            icon={Clock}
            label="Do início ao Finalizado (90 dias)"
            value={report.avgLeadDays === null ? "sem dados" : fmtDays(report.avgLeadDays)}
            hint={report.leadSamples ? `${report.leadSamples} conteúdos medidos` : undefined}
          />
        </dl>
      </section>

      <section aria-label="Etapas do fluxo" className="space-y-2">
        {report.stages.map((s) => (
          <StageRow key={s.status} stage={s} maxStuck={maxStuck} isWorst={worst?.status === s.status} onOpenPost={onOpenPost} />
        ))}
      </section>

      <p className="text-[11px] text-muted-foreground">
        Programado e Finalizado ficam de fora: programado está esperando a data, finalizado já acabou.
        O tempo parado conta desde a última mudança de status.
      </p>
    </div>
  );
}

function Stat({ icon: Icon, label, value, hint, tone }: { icon: typeof Clock; label: string; value: string; hint?: string; tone?: "warn" }) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/40 p-3">
      <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
      </dt>
      <dd className={`mt-1 font-display text-xl font-extrabold tabular-nums ${tone === "warn" ? "text-warning" : ""}`}>{value}</dd>
      {hint && <dd className="text-[10px] text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function StageRow({ stage, maxStuck, isWorst, onOpenPost }: { stage: StageStats; maxStuck: number; isWorst: boolean; onOpenPost: (p: Post) => void }) {
  const [open, setOpen] = useState(isWorst);
  const pct = (stage.stuckCount / maxStuck) * 100;
  const over = stage.overLimitCount > 0;

  return (
    <div className={`rounded-xl border bg-card ${isWorst ? "border-brand-pink shadow-offset" : "border-border/70"}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        disabled={stage.stuckCount === 0}
        className="w-full p-3 text-left disabled:cursor-default"
      >
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: `hsl(var(--${stage.color}))` }} />
          <span className="font-semibold text-sm flex-1 min-w-0 truncate">{stage.label}</span>
          {over && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning">
              <AlertTriangle className="h-3 w-3" /> {stage.overLimitCount} acima de {stage.limitDays}d
            </span>
          )}
          <span className="font-display text-lg font-extrabold tabular-nums w-8 text-right">{stage.stuckCount}</span>
          {stage.stuckCount > 0 && <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />}
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: `hsl(var(--${stage.color}))` }} />
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-muted-foreground">
          {stage.stuckCount > 0 && <span>Parados há {fmtDays(stage.avgStuckDays)} em média</span>}
          <span>
            Costuma ficar {stage.avgStayDays === null ? "— (sem passagens em 90 dias)" : fmtDays(stage.avgStayDays)}
          </span>
          {stage.owners.length > 0 && (
            <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {stage.owners.join(", ")}</span>
          )}
        </div>
      </button>

      {open && stage.stuckCount > 0 && (
        <ul className="border-t border-border/60 divide-y divide-border/50">
          {stage.stuck.map(({ post, days }) => (
            <li key={post.id}>
              <button
                type="button"
                onClick={() => onOpenPost(post)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/40"
              >
                <span className="flex-1 min-w-0 truncate text-sm">{post.title}</span>
                <span className="hidden sm:inline text-[11px] text-muted-foreground">{post.owner || "Sem responsável"}</span>
                <span className={`text-[11px] font-semibold tabular-nums ${days > stage.limitDays ? "text-warning" : "text-muted-foreground"}`}>
                  {fmtDays(days)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
