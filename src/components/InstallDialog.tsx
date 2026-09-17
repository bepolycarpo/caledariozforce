import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Button } from "@/components/ui/button";
import { Apple, Share, Plus, Smartphone, CheckCircle2, Download, Chrome } from "lucide-react";
import { toast } from "sonner";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

function detectPlatform() {
  if (typeof navigator === "undefined") return "other" as const;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  return { isIOS, isAndroid, isSafari, standalone } as const;
}

export function InstallDialog({ open, onOpenChange }: Props) {
  const [platform, setPlatform] = useState(() => detectPlatform());
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);

  useEffect(() => setPlatform(detectPlatform()), [open]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const nativeInstall = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") toast.success("App instalado!");
    setDeferred(null);
  };

  const p = typeof platform === "object" ? platform : null;
  const alreadyInstalled = p?.standalone;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="h-12 w-12 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-lg mb-2">
            <Smartphone className="h-6 w-6 text-primary-foreground" />
          </div>
          <DialogTitle className="text-2xl font-display">Instalar no celular</DialogTitle>
          <DialogDescription>
            Adicione o ZForces à tela inicial e use como um app nativo — tela cheia, ícone próprio, tudo mais rápido.
          </DialogDescription>
        </DialogHeader>

        {alreadyInstalled && (
          <div className="rounded-lg bg-success/10 border border-success/30 p-3 flex items-start gap-2">
            <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold text-success">Já instalado!</div>
              <div className="text-muted-foreground">Você está usando o ZForces em modo app.</div>
            </div>
          </div>
        )}

        {!alreadyInstalled && (
          <>
            {/* iOS instructions */}
            {(p?.isIOS || !p?.isAndroid) && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 pt-2">
                  <Apple className="h-5 w-5" />
                  <h3 className="font-semibold">iPhone / iPad</h3>
                </div>

                {p?.isIOS && !p?.isSafari && (
                  <InlineAlert tone="warning" className="text-sm">
                    Você está em outro navegador. Abra este site no <strong>Safari</strong> para instalar
                    (Chrome, Instagram e WhatsApp não instalam PWA no iOS).
                  </InlineAlert>
                )}

                <ol className="space-y-3">
                  <Step n={1} title="Abra no Safari">
                    Acesse <code className="text-xs bg-muted px-1.5 py-0.5 rounded">agendazforce.com</code> usando o Safari (bússola azul).
                  </Step>
                  <Step n={2} title="Toque em Compartilhar" icon={<Share className="h-4 w-4" />}>
                    Botão de compartilhar na <strong>barra inferior</strong> do Safari (quadrado com seta pra cima).
                  </Step>
                  <Step n={3} title="Adicionar à Tela de Início" icon={<Plus className="h-4 w-4" />}>
                    Role a lista de opções e toque em <strong>"Adicionar à Tela de Início"</strong>.
                  </Step>
                  <Step n={4} title="Confirmar">
                    Toque em <strong>Adicionar</strong> no canto superior direito. Pronto — o ícone aparece na tela inicial!
                  </Step>
                </ol>
              </div>
            )}

            {/* Android instructions */}
            {(p?.isAndroid || !p?.isIOS) && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 pt-4 border-t">
                  <Chrome className="h-5 w-5" />
                  <h3 className="font-semibold">Android</h3>
                </div>

                {deferred ? (
                  <Button onClick={nativeInstall} size="lg" className="w-full bg-gradient-primary border-0">
                    <Download className="h-4 w-4 mr-2" /> Instalar agora
                  </Button>
                ) : (
                  <ol className="space-y-3">
                    <Step n={1} title="Abra no Chrome">
                      Acesse <code className="text-xs bg-muted px-1.5 py-0.5 rounded">agendazforce.com</code>.
                    </Step>
                    <Step n={2} title="Menu do Chrome">
                      Toque nos <strong>três pontinhos</strong> no canto superior direito.
                    </Step>
                    <Step n={3} title="Instalar app">
                      Toque em <strong>"Instalar app"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
                    </Step>
                  </ol>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Step({ n, title, icon, children }: { n: number; title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <div className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center shrink-0">
        {n}
      </div>
      <div className="flex-1 pt-0.5">
        <div className="font-semibold text-sm flex items-center gap-1.5">
          {icon}
          {title}
        </div>
        <p className="text-sm text-muted-foreground mt-0.5">{children}</p>
      </div>
    </li>
  );
}
