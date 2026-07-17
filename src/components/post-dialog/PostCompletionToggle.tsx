import { memo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckCircle2 } from "lucide-react";

interface Props {
  completed: boolean;
  onChange: (v: boolean) => void;
  completedAt?: string | null;
  completedBy?: string | null;
}

function PostCompletionToggleBase({
  completed,
  onChange,
  completedAt,
  completedBy,
}: Props) {
  return (
    <label
      htmlFor="post-completed"
      className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
        completed
          ? "border-success/60 bg-success/10"
          : "border-border hover:bg-muted/50"
      }`}
    >
      <Checkbox
        id="post-completed"
        checked={completed}
        onCheckedChange={(v) => onChange(v === true)}
        className="mt-0.5"
      />
      <div className="flex-1">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="h-4 w-4 text-success" />
          Deu tudo certo
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Marque após a publicação para confirmar que o post foi ao ar no dia/hora
          previstos.
          {completedAt && completed && (
            <>
              {" "}
              Confirmado por <strong>{completedBy ?? "—"}</strong> em{" "}
              {new Date(completedAt).toLocaleString("pt-BR")}.
            </>
          )}
        </p>
      </div>
    </label>
  );
}

export const PostCompletionToggle = memo(PostCompletionToggleBase);
