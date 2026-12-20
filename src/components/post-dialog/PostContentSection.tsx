import { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, Loader2, Mic, Sparkles, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  caption: string;
  notes: string;
  onCaptionChange: (v: string) => void;
  onNotesChange: (v: string) => void;

  // IA — apenas visuais; toda lógica permanece no shell
  improving: boolean;
  onImproveCopy: () => void;

  // Legenda por plataforma — apenas abre o diálogo
  canOpenPlatformCaptions: boolean;
  platformCaptionsTitle: string;
  onOpenPlatformCaptions: () => void;

  // Áudio/ditado — apenas visuais
  recording: boolean;
  transcribing: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
}

function PostContentSectionBase({
  caption,
  notes,
  onCaptionChange,
  onNotesChange,
  improving,
  onImproveCopy,
  canOpenPlatformCaptions,
  platformCaptionsTitle,
  onOpenPlatformCaptions,
  recording,
  transcribing,
  onStartRecording,
  onStopRecording,
}: Props) {
  // Legenda longa fica recolhida; vazia já abre para escrever.
  // A escolha da pessoa vale; sem escolha, abre só quando ainda não há legenda
  // (a postagem carrega um instante depois do formulário aparecer).
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? !caption.trim();
  const setOpen = (fn: (v: boolean) => boolean) => setChoice(fn(open));
  const preview = caption.trim().replace(/\s+/g, " ");

  return (
    <>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="post-caption">Legenda / ideia central</Label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 px-2.5 text-xs"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="post-caption-area"
          >
            {open ? "Esconder legenda" : "Revelar legenda"}
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
          </Button>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => setChoice(true)}
            className="w-full truncate rounded-xl border border-dashed border-border/80 bg-muted/30 px-3 py-2 text-left text-sm text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
          >
            {preview ? `${preview.slice(0, 140)}${preview.length > 140 ? "…" : ""}` : "Sem legenda ainda — toque para escrever"}
          </button>
        )}
        <div id="post-caption-area" className={cn("grid gap-2", !open && "hidden")}>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onImproveCopy}
              disabled={improving || !caption.trim()}
              className="h-8"
              title="Refina o texto com IA (Gemini Flash Lite — gasto mínimo)"
            >
              {improving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Melhorando…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Melhorar copy
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onOpenPlatformCaptions}
              disabled={!canOpenPlatformCaptions}
              className="h-8"
              title={platformCaptionsTitle}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
              Por plataforma
            </Button>
            <Button
              type="button"
              size="sm"
              variant={recording ? "destructive" : "outline"}
              onClick={recording ? onStopRecording : onStartRecording}
              disabled={transcribing}
              className="h-8"
            >
              {transcribing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Transcrevendo…
                </>
              ) : recording ? (
                <>
                  <Square className="h-3.5 w-3.5 mr-1.5" /> Parar
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 mr-1.5" /> Ditar
                </>
              )}
            </Button>
          </div>
        <Textarea
          id="post-caption"
          rows={3}
          value={caption}
          onChange={(e) => {
            if (choice === null) setChoice(true);
            onCaptionChange(e.target.value);
          }}
        />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Observações</Label>
        <Textarea
          rows={2}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
        />
      </div>
    </>
  );
}

export const PostContentSection = memo(PostContentSectionBase);
