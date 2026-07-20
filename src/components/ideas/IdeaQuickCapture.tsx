import { useState, type KeyboardEvent } from "react";
import { Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  onCreate: (title: string) => Promise<unknown>;
}

export function IdeaQuickCapture({ onCreate }: Props) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const t = value.trim();
    if (!t || busy) return;
    setBusy(true);
    const r = await onCreate(t);
    setBusy(false);
    if (r) {
      setValue("");
      toast.success("Ideia registrada na Caixa de entrada.", { duration: 1500 });
    }
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card/50 backdrop-blur-sm p-3">
      <label className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
        <Sparkles className="h-3.5 w-3.5" /> Escreva uma ideia e pressione Enter…
      </label>
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        placeholder="Ex.: Tier list de jogos que envelheceram mal — comparar gráficos, controles e narrativa"
        rows={2}
        className="resize-none border-none bg-transparent focus-visible:ring-0 shadow-none px-0 text-sm"
        aria-label="Nova ideia rápida"
      />
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">Shift + Enter para quebrar linha</span>
        <Button size="sm" variant="secondary" disabled={!value.trim() || busy} onClick={submit}>
          {busy ? "Salvando…" : "Adicionar"}
        </Button>
      </div>
    </div>
  );
}
