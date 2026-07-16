import { useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export interface VoiceMissionResult {
  transcript: string;
  mission: {
    title?: string;
    description?: string;
    category?: string | null;
    horizon?: "short" | "medium" | "long";
    status?: "todo" | "in_progress" | "waiting" | "blocked";
    priority?: "low" | "normal" | "high" | "urgent";
    complexity?: "small" | "medium" | "large" | "strategic";
    estimated_effort_min?: number | null;
    due_date?: string | null;
    due_time?: string | null;
    topics?: string[];
  };
}

interface Props {
  onResult: (r: VoiceMissionResult) => void;
  disabled?: boolean;
}

/**
 * Botão "aperte e fale". Ao segurar, grava; ao soltar, envia para transcrição
 * + extração estruturada e devolve os campos da missão.
 * Também suporta clique único: clica pra começar, clica de novo pra parar.
 */
export function VoiceMissionButton({ onResult, disabled }: Props) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef<number>(0);

  async function start() {
    if (recording || busy) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
      const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = handleStop;
      recorderRef.current = rec;
      startedAtRef.current = Date.now();
      rec.start();
      setRecording(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível acessar o microfone.";
      toast.error(msg);
    }
  }

  function stop() {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state !== "inactive") rec.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRecording(false);
  }

  async function handleStop() {
    const duration = Date.now() - startedAtRef.current;
    const type = recorderRef.current?.mimeType || "audio/webm";
    const blob = new Blob(chunksRef.current, { type });
    chunksRef.current = [];
    if (duration < 700 || blob.size < 2048) {
      toast.error("Gravação muito curta. Segure e fale por alguns segundos.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      const ext = type.includes("mp4") ? "mp4" : "webm";
      form.append("file", blob, `mission.${ext}`);
      const { data, error } = await supabase.functions.invoke("ops-voice-mission", { body: form });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      onResult(data as VoiceMissionResult);
      toast.success("Missão capturada por voz. Revise antes de salvar.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao processar áudio.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  const label = busy ? "Processando…" : recording ? "Toque para parar" : "Ditar missão";

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={recording ? "destructive" : "outline"}
        disabled={disabled || busy}
        onClick={recording ? stop : start}
        onPointerDown={(e) => {
          // press-and-hold: só ativa em desktop com botão esquerdo
          if (e.pointerType === "mouse" && !recording && !busy) {
            e.preventDefault();
            start();
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse" && recording) {
            e.preventDefault();
            stop();
          }
        }}
        onPointerLeave={() => { if (recording) stop(); }}
        aria-pressed={recording}
        aria-label={label}
        className="gap-2"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        {label}
      </Button>
      {recording && (
        <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
          gravando…
        </span>
      )}
    </div>
  );
}
