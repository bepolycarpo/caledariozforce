import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import tobiasMascotAsset from "@/assets/tobias-mascot.gif.asset.json";
const tobiasMascot = tobiasMascotAsset.url;

export function AskGemini() {
  const [open, setOpen] = useState(false);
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
      toast.error(`Falha ao consultar o Tobias: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Mascote: gatilho do chat */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir chat com o Tobias"
        className="group flex flex-col items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl transition-transform hover:-translate-y-0.5"
      >
        <div className="relative">
          <img
            src={tobiasMascot}
            alt="Tobias"
            style={{ height: "100px" }}
            className="w-auto object-contain drop-shadow-md transition-transform group-hover:scale-105 group-hover:rotate-[-4deg]"
          />
          <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background animate-pulse" />
        </div>
        <div className="px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[11px] sm:text-xs font-medium shadow-sm group-hover:shadow-md transition-shadow">
          Pergunte ao Tobias
        </div>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <img src={tobiasMascot} alt="" className="h-7 w-7 object-contain" />
              Tobias
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="No que posso ajudar hoje?"
              rows={3}
              disabled={loading}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
              }}
            />
            <div className="flex justify-between items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:inline">
                ⌘/Ctrl + Enter para enviar
              </span>
              <Button
                onClick={ask}
                disabled={loading || !prompt.trim()}
                size="sm"
                className="ml-auto"
              >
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
              <div className="mt-2 p-3 rounded-md bg-muted/50 border text-sm whitespace-pre-wrap animate-fade-in max-h-[40vh] overflow-y-auto">
                {answer}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
