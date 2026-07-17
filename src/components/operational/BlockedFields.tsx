import { memo, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  reason: string;
  nextAction: string;
  unblockAt: string; // "YYYY-MM-DD" ou ""
  onReasonChange: (v: string) => void;
  onNextActionChange: (v: string) => void;
  onUnblockAtChange: (v: string) => void;
  reasonError?: string | null;
  disabled?: boolean;
  /** Foca automaticamente no motivo quando bloqueio é ativado. */
  autoFocusReason?: boolean;
}

function BlockedFieldsBase({
  reason,
  nextAction,
  unblockAt,
  onReasonChange,
  onNextActionChange,
  onUnblockAtChange,
  reasonError,
  disabled,
  autoFocusReason,
}: Props) {
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocusReason) {
      reasonRef.current?.focus();
    }
  }, [autoFocusReason]);

  const reasonId = "operational-blocked-reason";
  const errorId = "operational-blocked-reason-error";

  return (
    <div className="grid gap-3 rounded-md border border-destructive/30 bg-destructive/[0.03] p-3" data-help-id="operational-blocked-fields">
      <div className="grid gap-1.5">
        <Label htmlFor={reasonId}>
          Motivo do bloqueio <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id={reasonId}
          ref={reasonRef}
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="Explique o que impede o trabalho de avançar."
          rows={2}
          disabled={disabled}
          aria-invalid={Boolean(reasonError)}
          aria-describedby={reasonError ? errorId : undefined}
          aria-required
        />
        {reasonError && (
          <p id={errorId} role="alert" className="text-[11px] text-destructive">
            {reasonError}
          </p>
        )}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="operational-next-action">Próxima ação</Label>
        <Input
          id="operational-next-action"
          value={nextAction}
          onChange={(e) => onNextActionChange(e.target.value)}
          placeholder="Qual é o próximo passo para resolver o bloqueio?"
          disabled={disabled}
        />
      </div>

      <div className="grid gap-1.5 sm:max-w-xs">
        <Label htmlFor="operational-unblock-at">Previsão de desbloqueio</Label>
        <Input
          id="operational-unblock-at"
          type="date"
          value={unblockAt}
          onChange={(e) => onUnblockAtChange(e.target.value)}
          disabled={disabled}
        />
        <p className="text-[11px] text-muted-foreground">
          Quando você espera que o item possa avançar? (opcional)
        </p>
      </div>
    </div>
  );
}

export const BlockedFields = memo(BlockedFieldsBase);
