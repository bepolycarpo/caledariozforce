import { useState } from "react";
import { Loader2, Sparkles, Wand2, ArrowDownToLine, Replace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import tobiasMascotAsset from "@/assets/tobias-mascot.gif.asset.json";

const tobiasMascot = tobiasMascotAsset.url;

interface Props {
  scriptTitle?: string;
  scriptText: string;
  estimatedDurationMin?: number | null;
  onInsert: (text: string, mode: "append" | "replace") => void;
}

type Preset = {
  key: string;
  label: string;
  instruction: string;
  needsExisting?: boolean;
};

const PRESETS: Preset[] = [
  {
    key: "generate",
    label: "Gerar roteiro do zero",
    instruction:
      "Crie um roteiro completo (Introdução, Corpo e CTA) baseado no título do vídeo. Use linguagem falada, direta e envolvente, adequada para redes sociais.",
  },
  {
    key: "improve",
    label: "Melhorar o que já escrevi",
    instruction:
      "Revise o roteiro abaixo mantendo a mesma ideia central. Deixe mais fluido, natural e envolvente para falar em vídeo. Corrija português e ritmo.",
    needsExisting: true,
  },
  {
    key: "shorten",
    label: "Encurtar",
    instruction:
      "Reduza o roteiro abaixo pela metade sem perder a mensagem principal. Mantenha o tom original.",
    needsExisting: true,
  },
  {
    key: "hook",
    label: "Sugerir 3 ganchos de abertura",
    instruction:
      "Sugira 3 opções de gancho (primeiros 5 segundos) fortes e criativos para prender a atenção neste vídeo. Numere as opções.",
  },
  {
    key: "cta",
    label: "Adicionar CTA no final",
    instruction:
      "Adicione um call-to-action curto e persuasivo ao final do roteiro abaixo (seguir, comentar, compartilhar ou clicar no link).",
    needsExisting: true,
  },
];

export function TobiasScriptAssistant({
  scriptTitle,
  scriptText,
  estimatedDurationMin,
  onInsert,
}: Props) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const run = async (instruction: string, presetKey: string | null) => {
    setActivePreset(presetKey);
    setLoading(true);
    setResult("");
    try {
      const contextParts: string[] = [];
      if (scriptTitle?.trim()) contextParts.push(`Título do vídeo: ${scriptTitle.trim()}`);
      if (estimatedDurationMin)
        contextParts.push(`Duração estimada: ${estimatedDurationMin} minuto(s)`);
      if (scriptText.trim())
        contextParts.push(`Roteiro atual:\n"""\n${scriptText.trim()}\n"""`);

      const prompt = [
        "Você é o Tobias, assistente criativo da ZFORCE, especialista em roteiros para vídeos curtos e redes sociais.",
        contextParts.join("\n\n"),
        `Tarefa: ${instruction}`,
        "Responda apenas com o texto final do roteiro (ou das sugestões pedidas), sem introduções tipo 'Aqui está'. Use quebras de linha e marcações como INTRO / CORPO / CTA quando fizer sentido.",
      ]
        .filter(Boolean)
        .join("\n\n");

      const { data, error } = await supabase.functions.invoke("gemini-ask", {
        body: { prompt },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const answer = (data?.answer ?? "").trim();
      if (!answer) throw new Error("Resposta vazia");
      setResult(answer);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido";
      toast.error(`Tobias não conseguiu responder: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const insert = (mode: "append" | "replace") => {
    if (!result) return;
    onInsert(result, mode);
    toast.success(mode === "replace" ? "Roteiro substituído" : "Trecho adicionado ao roteiro");
    setOpen(false);
    setResult("");
    setCustom("");
    setActivePreset(null);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-1.5"
      >
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        Pedir ajuda ao Tobias
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <img src={tobiasMascot} alt="" className="h-7 w-7 object-contain" />
              Tobias — assistente de roteiro
            </DialogTitle>
            <DialogDescription>
              Escolha uma ação rápida ou peça algo específico. Eu uso o que você já
              escreveu como contexto.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const disabled = loading || (p.needsExisting && !scriptText.trim());
                return (
                  <Button
                    key={p.key}
                    type="button"
                    size="sm"
                    variant={activePreset === p.key ? "default" : "secondary"}
                    disabled={disabled}
                    onClick={() => run(p.instruction, p.key)}
                    title={
                      p.needsExisting && !scriptText.trim()
                        ? "Escreva algo no roteiro primeiro"
                        : undefined
                    }
                  >
                    {p.label}
                  </Button>
                );
              })}
            </div>

            <div className="border-t pt-3">
              <label className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Ou peça do seu jeito
              </label>
              <div className="flex gap-2 mt-1.5">
                <Textarea
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="Ex.: deixe mais engraçado, adapte pra Reels de 30s, traduza pra inglês..."
                  rows={2}
                  disabled={loading}
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={() => run(custom.trim(), null)}
                  disabled={loading || !custom.trim()}
                  size="sm"
                >
                  {loading && !activePreset ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Tobias está pensando...
              </div>
            )}

            {result && !loading && (
              <div className="space-y-2 animate-fade-in">
                <div className="p-3 rounded-md bg-muted/50 border text-sm whitespace-pre-wrap max-h-[40vh] overflow-y-auto">
                  {result}
                </div>
                <div className="flex flex-wrap gap-2 justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => insert("append")}
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5 mr-1.5" />
                    Adicionar ao final
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => insert("replace")}
                  >
                    <Replace className="h-3.5 w-3.5 mr-1.5" />
                    Substituir roteiro
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
