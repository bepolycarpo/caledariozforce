import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";

const log = createLogger("post-audio-transcription");

/**
 * Hook de captura de áudio + transcrição para o PostDialog (Onda 2.5).
 *
 * Preserva:
 * - MediaRecorder e mime types (webm com fallback mp4);
 * - Edge Function `voice-to-post`;
 * - mensagens de erro/sucesso;
 * - regra de "gravação muito curta" (<2 KB);
 * - cleanup do stream ao parar.
 *
 * O append/substituição da legenda continua no shell: o hook apenas notifica
 * o shell via callback `onTranscribed(text)` — nada de captionBackupRef aqui.
 */

export interface UsePostAudioTranscriptionOptions {
  onTranscribed: (text: string) => void;
}

export interface UsePostAudioTranscriptionResult {
  recording: boolean;
  transcribing: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
}

export function usePostAudioTranscription(
  { onTranscribed }: UsePostAudioTranscriptionOptions,
): UsePostAudioTranscriptionResult {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const onTranscribedRef = useRef(onTranscribed);
  useEffect(() => { onTranscribedRef.current = onTranscribed; }, [onTranscribed]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size < 2048) { toast.error("Gravação muito curta"); return; }
        setTranscribing(true);
        try {
          const fd = new FormData();
          const ext = mime === "audio/webm" ? "webm" : "mp4";
          fd.append("file", blob, `recording.${ext}`);
          const { data, error } = await supabase.functions.invoke("voice-to-post", { body: fd });
          if (error) throw error;
          const text = (data as { text?: string })?.text?.trim();
          if (text) {
            onTranscribedRef.current(text);
            toast.success("Transcrição adicionada");
          } else {
            toast.error("Não foi possível transcrever");
          }
        } catch (e) {
          log.error("transcribe failed", e);
          toast.error("Falha ao transcrever áudio");
        } finally {
          setTranscribing(false);
        }
      };
      rec.start();
      mediaRecorderRef.current = rec;
      setRecording(true);
    } catch (e) {
      log.error("mic access failed", e);
      toast.error("Não foi possível acessar o microfone");
    }
  }, []);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }, []);

  // Cleanup do stream se o hook for desmontado no meio de uma gravação.
  useEffect(() => {
    return () => {
      try { audioStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* noop */ }
    };
  }, []);

  return { recording, transcribing, startRecording, stopRecording };
}
