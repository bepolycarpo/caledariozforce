import { memo } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DAILY_KINDS, KIND_META, type DailyKind } from "@/lib/daily";

interface Props {
  hasAny: boolean;
  onNew: (k: DailyKind) => void;
  onClear: () => void;
}

function DailyEmptyStateBase({ hasAny, onNew, onClear }: Props) {
  if (hasAny) {
    return (
      <div className="bg-card border rounded-lg p-8 text-center">
        <p className="text-sm text-muted-foreground mb-3">Nenhum checklist corresponde aos filtros.</p>
        <Button size="sm" variant="outline" onClick={onClear}><X className="h-3.5 w-3.5 mr-1.5" /> Limpar filtros</Button>
      </div>
    );
  }
  return (
    <div className="bg-card border rounded-lg p-6 sm:p-8">
      <div className="text-center mb-5">
        <h3 className="font-semibold text-base">Comece pelo tipo mais próximo do que você precisa:</h3>
        <p className="text-sm text-muted-foreground mt-1">Cada checklist te leva do zero à publicação.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {DAILY_KINDS.map((k) => {
          const m = KIND_META[k]; const Icon = m.icon;
          return (
            <button
              key={k}
              onClick={() => onNew(k)}
              className={`text-left border rounded-lg p-4 hover:shadow-md hover:border-primary/50 transition group`}
            >
              <span className={`inline-flex h-9 w-9 rounded-md items-center justify-center ${m.tint} mb-2`}>
                <Icon className={`h-4 w-4 ${m.accent}`} />
              </span>
              <div className="font-semibold text-sm group-hover:text-primary transition">{m.label}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {k === "production" && "Checklist completo de equipamentos, configuração e finalização."}
                {k === "script" && "Roteiro, atores convidados e checklist de escrita."}
                {k === "recording_day" && "Local, horários e vídeos a gravar no dia."}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const DailyEmptyState = memo(DailyEmptyStateBase);
