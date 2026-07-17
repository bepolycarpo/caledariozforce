import { memo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}

/**
 * Seção visual do toggle "Enviar para Google Calendário".
 *
 * Regras de isolamento (Onda 2.4):
 * - Não acessa localStorage — a persistência da preferência continua no PostDialog.
 * - Não executa syncCalendar, não faz OAuth, não monta payload.
 * - Recebe estado e callback prontos por props.
 */
function PostGoogleCalendarSectionImpl({ enabled, onChange, disabled }: Props) {
  return (
    <div className="mt-2 flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2">
      <Checkbox
        id="sync-google-calendar"
        checked={enabled}
        disabled={disabled}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <Label
        htmlFor="sync-google-calendar"
        className="text-xs text-muted-foreground cursor-pointer select-none"
      >
        Enviar também para o Google Calendário ao salvar
      </Label>
    </div>
  );
}

export const PostGoogleCalendarSection = memo(PostGoogleCalendarSectionImpl);
