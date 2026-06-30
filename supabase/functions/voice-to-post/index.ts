// Transcribes audio and extracts post fields using Lovable AI Gateway.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

const TYPES = ["Stories", "Reels", "YouTube", "Post feed", "Live", "Enquete", "Outros"];
const STATUSES = ["Ideia", "Roteiro", "Produção", "Editando", "Edição finalizada", "Agendado", "Publicado"];
const PLATFORMS = ["Instagram", "TikTok", "YouTube", "Facebook", "LinkedIn", "X / Twitter", "Threads", "Kwai", "Outros"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY ausente" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: "Arquivo de áudio ausente" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // 1) Transcrição
    const sttForm = new FormData();
    sttForm.append("model", "openai/gpt-4o-mini-transcribe");
    sttForm.append("file", file, file.name || "audio.webm");

    const sttRes = await fetch("https://ai.gateway.lovable.dev/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}` },
      body: sttForm,
    });
    if (!sttRes.ok) {
      const txt = await sttRes.text();
      return new Response(JSON.stringify({ error: "Falha na transcrição", detail: txt }), { status: sttRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const sttJson = await sttRes.json();
    const transcript: string = sttJson.text ?? "";

    if (!transcript.trim()) {
      return new Response(JSON.stringify({ error: "Áudio sem fala detectada" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // 2) Extração estruturada
    const today = new Date().toISOString().slice(0, 10);
    const systemPrompt = `Você extrai informações de postagens de redes sociais a partir de uma fala em português do Brasil.
Hoje é ${today}. Fuso: America/Sao_Paulo.
Retorne SOMENTE JSON válido com os campos:
{ "title": string, "date": "YYYY-MM-DD"|null, "time": "HH:MM"|null, "type": one of ${JSON.stringify(TYPES)}, "status": one of ${JSON.stringify(STATUSES)}, "owner": string|null, "campaign": string|null, "caption": string|null, "notes": string|null, "platforms": string[] (subset of ${JSON.stringify(PLATFORMS)}) }
Regras:
- Se a pessoa disser "amanhã", "depois de amanhã", "sexta", calcule a data real.
- Se não souber o campo, use null (ou [] para platforms). Não invente.
- "type" padrão "Post feed". "status" padrão "Ideia".
- title curto (até 80 chars), caption pode ser maior.`;

    const chatRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: transcript },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!chatRes.ok) {
      const txt = await chatRes.text();
      return new Response(JSON.stringify({ error: "Falha na extração", detail: txt, transcript }), { status: chatRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const chatJson = await chatRes.json();
    const raw = chatJson.choices?.[0]?.message?.content ?? "{}";
    let extracted: Record<string, unknown> = {};
    try { extracted = JSON.parse(raw); } catch { extracted = {}; }

    return new Response(JSON.stringify({ transcript, fields: extracted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
