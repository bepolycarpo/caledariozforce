import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Mic, Sparkles, Square } from "lucide-react";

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
  return (
    <>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label>Legenda / ideia central</Label>
          <div className="flex items-center gap-1.5">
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
        </div>
        <Textarea
          rows={3}
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
        />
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
