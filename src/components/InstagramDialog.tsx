import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Instagram, ExternalLink, Copy, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import qrAsset from "@/assets/zforce-instagram-qr.png.asset.json";

const HANDLE = "zforce_ofc";
const URL = `https://instagram.com/${HANDLE}`;

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function InstagramDialog({ open, onOpenChange }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`@${HANDLE}`);
      setCopied(true);
      toast.success("Arroba copiado!");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="items-center text-center">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-lg mb-1">
            <Instagram className="h-6 w-6 text-white" />
          </div>
          <DialogTitle className="text-2xl font-display">@{HANDLE}</DialogTitle>
          <DialogDescription>Siga a ZFORCE no Instagram — mostre o QR pra galera</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          <div className="rounded-2xl bg-white p-4 shadow-md ring-1 ring-border">
            <img
              src={qrAsset.url}
              alt={`QR Code do Instagram @${HANDLE}`}
              className="h-64 w-64 object-contain"
              draggable={false}
            />
          </div>

          <div className="flex w-full gap-2">
            <Button variant="outline" className="flex-1" onClick={copy}>
              {copied ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
              Copiar @
            </Button>
            <Button asChild className="flex-1 bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 hover:opacity-95 border-0 text-white">
              <a href={URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-1.5" /> Abrir
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
