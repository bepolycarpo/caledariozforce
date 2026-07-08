import { useState } from "react";
import { Sparkles, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function AskGemini() {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    const q = prompt.trim();
    if (!q) {
      toast.error("Digite uma pergunta");
      return;
    }
    setLoading(true);
    setAnswer("");
    try {
      const { data, error } = await supabase.functions.invoke("gemini-ask", {
        body: { prompt: q },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAnswer(data?.answer ?? "");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido";
      toast.error(`Falha ao consultar a IA: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Sparkles className="h-4 w-4 text-primary" />
        Pergunte para o Zef
      </div>
      <Textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Faça uma pergunta para o Gemini..."
        rows={3}
        disabled={loading}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
        }}
      />
      <div className="flex justify-between items-center">
        <span className="text-xs text-muted-foreground">⌘/Ctrl + Enter para enviar</span>
        <Button onClick={ask} disabled={loading || !prompt.trim()} size="sm">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Pensando...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Enviar
            </>
          )}
        </Button>
      </div>
      {answer && (
        <div className="mt-2 p-3 rounded-md bg-muted/50 border text-sm whitespace-pre-wrap animate-fade-in">
          {answer}
        </div>
      )}
    </Card>
  );
}
