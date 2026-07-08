import { useRef, useState } from "react";
import { Sparkles, Loader2, Send, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] ?? "";
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function AskGemini() {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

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

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;

  const showMicBlockedToast = () => {
    toast.error(
      "Microfone bloqueado no preview. Abra o app em uma nova aba ou teste na URL publicada para permitir o acesso ao microfone.",
      {
        duration: 8000,
        action: {
          label: "Abrir em nova aba",
          onClick: () => window.open(window.location.href, "_blank", "noopener,noreferrer"),
        },
      },
    );
  };

  const startRecording = async () => {
    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showMicBlockedToast();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 1024) {
          toast.error("Gravação muito curta. Tente novamente.");
          return;
        }
        setTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const { data, error } = await supabase.functions.invoke("gemini-voice-transcribe", {
            body: { audioBase64: base64, mimeType: blob.type },
          });
          if (error) throw error;
          if (data?.error) throw new Error(data.error);
          const text = (data?.text ?? "").trim();
          if (!text) {
            toast.error("Não foi possível entender o áudio. Tente novamente.");
            return;
          }
          setPrompt((prev) => (prev ? `${prev} ${text}` : text));
          toast.success("Transcrito!");
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Erro desconhecido";
          toast.error(msg);
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch (e) {
      const err = e as { name?: string; message?: string };
      if (
        err?.name === "NotAllowedError" ||
        err?.name === "SecurityError" ||
        /permission denied|permissions policy/i.test(err?.message ?? "")
      ) {
        showMicBlockedToast();
      } else if (err?.name === "NotFoundError") {
        toast.error("Nenhum microfone encontrado no dispositivo.");
      } else {
        toast.error(err?.message ?? "Erro ao acessar o microfone");
      }
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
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
        placeholder={
          recording
            ? "🎙️ Gravando... clique em parar quando terminar."
            : transcribing
            ? "Transcrevendo áudio..."
            : "Faça uma pergunta para o Zef..."
        }
        rows={3}
        disabled={loading || transcribing}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
        }}
      />
      <div className="flex justify-between items-center gap-2">
        <span className="text-xs text-muted-foreground hidden sm:inline">
          {isInIframe ? (
            <>
              🎙️ Microfone só funciona{" "}
              <button
                type="button"
                onClick={() => window.open(window.location.href, "_blank", "noopener,noreferrer")}
                className="underline hover:text-foreground"
              >
                em nova aba
              </button>
            </>
          ) : (
            "⌘/Ctrl + Enter para enviar"
          )}
        </span>
        <div className="flex items-center gap-2 ml-auto">
          {recording ? (
            <Button
              type="button"
              onClick={stopRecording}
              size="sm"
              variant="destructive"
              className="animate-pulse"
            >
              <Square className="h-4 w-4 mr-2" />
              Parar
            </Button>
          ) : (
            <Button
              type="button"
              onClick={startRecording}
              size="sm"
              variant="outline"
              disabled={loading || transcribing}
              title="Gravar áudio"
            >
              {transcribing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
          )}
          <Button onClick={ask} disabled={loading || transcribing || recording || !prompt.trim()} size="sm">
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
      </div>
      {answer && (
        <div className="mt-2 p-3 rounded-md bg-muted/50 border text-sm whitespace-pre-wrap animate-fade-in">
          {answer}
        </div>
      )}
    </Card>
  );
}
