import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireApprovedUser } from "../_shared/user-auth.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Não foi possível transcrever com Gemini. Verifique a cota ou a chave da API." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { audioBase64, mimeType } = await req.json();
    if (!audioBase64 || typeof audioBase64 !== "string") {
      return new Response(JSON.stringify({ error: "Áudio ausente" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const mt = typeof mimeType === "string" && mimeType.startsWith("audio/") ? mimeType : "audio/webm";

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  "Transcreva o áudio a seguir com precisão em português brasileiro. Responda APENAS com o texto transcrito, sem comentários, sem aspas, sem prefixos.",
              },
              { inlineData: { mimeType: mt, data: audioBase64 } },
            ],
          },
        ],
      }),
    });

    if (!resp.ok) {
      const details = await resp.text();
      console.error(`Gemini STT falhou [${resp.status}]: ${details}`);
      const isQuota = resp.status === 429 || /quota|RESOURCE_EXHAUSTED/i.test(details);
      const isAuth = resp.status === 401 || resp.status === 403 || /API key/i.test(details);
      const message =
        isQuota || isAuth
          ? "Não foi possível transcrever com Gemini. Verifique a cota ou a chave da API."
          : "Falha ao transcrever o áudio. Tente novamente.";
      // Retorna 200 para que o cliente consiga ler `data.error` amigável
      // (supabase-js `invoke` esconde o body em respostas não-2xx).
      return new Response(JSON.stringify({ error: message, upstreamStatus: resp.status }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim() ?? "";

    return new Response(JSON.stringify({ text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("gemini-voice-transcribe erro:", e);
    return new Response(
      JSON.stringify({ error: "Falha de conexão ao transcrever. Tente novamente." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
