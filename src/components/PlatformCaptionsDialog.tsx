import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Copy, Check, Sparkles, ArrowDownToLine } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getPlatform } from "@/lib/platforms";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  caption: string;
  notes: string;
  type: string;
  platforms: string[];
  onUseAsMain?: (caption: string) => void;
}

interface GeneratedCaption {
  platform: string;
  caption: string;
}

export function PlatformCaptionsDialog({
  open,
  onOpenChange,
  title,
  caption,
  notes,
  type,
  platforms,
  onUseAsMain,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GeneratedCaption[]>([]);
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("");

  useEffect(() => {
    if (!open) {
      setResults([]);
      setEdited({});
      setCopiedKey(null);
      setActiveTab("");
    }
  }, [open]);

  const generate = async () => {
    if (platforms.length === 0) {
      toast.error("Selecione ao menos uma plataforma no post primeiro");
      return;
    }
    if (!title.trim() && !caption.trim()) {
      toast.error("Escreva um título ou uma ideia central primeiro");
      return;
    }
    setLoading(true);
    setResults([]);
    setEdited({});
    try {
      const { data, error } = await supabase.functions.invoke("generate-platform-captions", {
        body: { title, caption, notes, type, platforms },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const captions = (data?.captions ?? []) as GeneratedCaption[];
      if (captions.length === 0) throw new Error("Nenhuma legenda gerada");
      // Keep order matching selected platforms
      const ordered = platforms
        .map((p) => captions.find((c) => c.platform === p))
        .filter((c): c is GeneratedCaption => !!c);
      const final = ordered.length > 0 ? ordered : captions;
      setResults(final);
      setActiveTab(final[0]?.platform ?? "");
      toast.success(`${final.length} legenda(s) gerada(s)`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido";
      toast.error(`Falha ao gerar: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Auto-generate when opened with valid input
  useEffect(() => {
    if (open && results.length === 0 && !loading && platforms.length > 0 && (title.trim() || caption.trim())) {
      generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const getText = (platform: string) => {
    if (edited[platform] !== undefined) return edited[platform];
    return results.find((r) => r.platform === platform)?.caption ?? "";
  };

  const copy = async (platform: string) => {
    const text = getText(platform);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(platform);
      toast.success(`Legenda de ${platform} copiada`);
      setTimeout(() => setCopiedKey((k) => (k === platform ? null : k)), 1600);
    } catch {
      toast.error("Não consegui copiar");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Legendas por plataforma
          </DialogTitle>
          <DialogDescription>
            Tobias gera uma versão adaptada da sua ideia pra cada rede selecionada.
            Você pode editar antes de copiar ou aplicar como legenda principal.
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-8 justify-center">
            <Loader2 className="h-4 w-4 animate-spin" />
            Gerando legendas para {platforms.length} plataforma{platforms.length === 1 ? "" : "s"}…
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="space-y-3">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="flex flex-wrap h-auto justify-start gap-1 bg-muted/50">
                {results.map((r) => {
                  const plat = getPlatform(r.platform);
                  const Icon = plat?.icon;
                  return (
                    <TabsTrigger key={r.platform} value={r.platform} className="gap-1.5">
                      {Icon && <Icon className="h-3.5 w-3.5" />}
                      {r.platform}
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {results.map((r) => (
                <TabsContent key={r.platform} value={r.platform} className="mt-3 space-y-2">
                  <Textarea
                    value={getText(r.platform)}
                    onChange={(e) => setEdited((prev) => ({ ...prev, [r.platform]: e.target.value }))}
                    rows={10}
                    className="font-mono text-sm leading-relaxed"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {getText(r.platform).length} caracteres
                    </span>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => copy(r.platform)}>
                        {copiedKey === r.platform ? (
                          <><Check className="h-3.5 w-3.5 mr-1.5" /> Copiado</>
                        ) : (
                          <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copiar</>
                        )}
                      </Button>
                      {onUseAsMain && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            onUseAsMain(getText(r.platform));
                            toast.success("Legenda aplicada como principal");
                            onOpenChange(false);
                          }}
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5 mr-1.5" />
                          Usar como legenda principal
                        </Button>
                      )}
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            <div className="flex justify-end pt-2 border-t">
              <Button type="button" variant="ghost" size="sm" onClick={generate} disabled={loading}>
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Gerar novamente
              </Button>
            </div>
          </div>
        )}

        {!loading && results.length === 0 && (
          <div className="py-6 text-center">
            <Button type="button" onClick={generate}>
              <Sparkles className="h-4 w-4 mr-1.5" />
              Gerar legendas
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
