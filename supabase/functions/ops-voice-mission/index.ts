import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireApprovedUser } from "../_shared/user-auth.ts";

// Recebe áudio (multipart/form-data campo "file"), transcreve com Lovable AI
// e extrai campos estruturados de uma missão da Central de Operações.

const EXTRACTION_SYSTEM = `Você é um assistente que transforma uma fala em português brasileiro em uma MISSÃO da Central de Operações ZFORCE.
Extraia detalhe por detalhe, preenchendo TODOS os campos possíveis a partir da transcrição.
Regras:
- title: frase curta e clara (até 80 caracteres) resumindo a missão.
- description: parágrafo com todo o contexto, resultado esperado, restrições e detalhes falados.
- category: se o usuário mencionar uma área (ex.: Marketing, Podcast, Produção, RPG), use-a; senão null.
- horizon: "short" (até 7 dias), "medium" (até 30 dias), "long" (mais de 30 dias). Padrão "short".
- status: sempre "todo" para novas missões, a menos que a fala indique claramente outro.
- priority: "urgent" | "high" | "normal" | "low" — inferir da urgência.
- complexity: "small" | "medium" | "large" | "strategic".
- estimated_effort_min: inteiro em minutos se estimável, senão null.
- due_date: AAAA-MM-DD se houver data explícita, senão null. Se disserem "amanhã", "sexta", calcule a partir de HOJE (${new Date().toISOString().slice(0, 10)}, timezone America/Sao_Paulo).
- due_time: HH:MM 24h se houver horário, senão null.
- topics: lista de etapas/checklist mencionadas na fala. Cada etapa é um passo acionável e curto. Se a fala listar coisas ("primeiro… depois… por fim…"), transforme em etapas separadas. Se não houver, retorne [].
Responda SOMENTE com o JSON no formato solicitado, sem comentários.`;

const MISSION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    category: { type: ["string", "null"] },
    horizon: { type: "string", enum: ["short", "medium", "long"] },
    status: { type: "string", enum: ["todo", "in_progress", "waiting", "blocked"] },
    priority: { type: "string", enum: ["low", "normal", "high", "urgent"] },
    complexity: { type: "string", enum: ["small", "medium", "large", "strategic"] },
    estimated_effort_min: { type: ["integer", "null"] },
    due_date: { type: ["string", "null"] },
    due_time: { type: ["string", "null"] },
    topics: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: [
    "title", "description", "category", "horizon", "status", "priority",
    "complexity", "estimated_effort_min", "due_date", "due_time", "topics",
  ],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return json({ error: "LOVABLE_API_KEY ausente" }, 500);
    }

    const ct = req.headers.get("content-type") || "";
    if (!ct.includes("multipart/form-data")) {
      return json({ error: 'Envie o áudio como multipart/form-data (campo "file")' }, 400);
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Arquivo de áudio ausente" }, 400);
    if (file.size < 2048) return json({ error: "Gravação muito curta. Tente novamente." }, 400);

    // 1) Transcrever
    const up = new FormData();
    up.append("model", "openai/gpt-4o-mini-transcribe");
    const type = file.type.split(";")[0];
    const ext = ({
      "audio/webm": "webm", "audio/mp4": "mp4", "audio/mpeg": "mp3",
      "audio/wav": "wav", "audio/x-wav": "wav",
    } as Record<string, string>)[type] ?? "webm";
    up.append("file", file, `recording.${ext}`);

    const trResp = await fetch("https://ai.gateway.lovable.dev/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}` },
      body: up,
    });
    if (!trResp.ok) {
      const t = await trResp.text().catch(() => "");
      console.error(`Transcrição falhou [${trResp.status}]: ${t}`);
      return json({ error: "Falha ao transcrever o áudio.", detail: t }, trResp.status);
    }
    const tr = await trResp.json();
    const transcript: string = (tr.text ?? "").trim();
    if (!transcript) return json({ error: "Não consegui entender o áudio. Tente novamente." }, 200);

    // 2) Extrair missão estruturada
    const chatResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: EXTRACTION_SYSTEM },
          { role: "user", content: `Transcrição:\n"""${transcript}"""` },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "mission", strict: true, schema: MISSION_SCHEMA },
        },
      }),
    });

    if (!chatResp.ok) {
      const t = await chatResp.text().catch(() => "");
      console.error(`Extração falhou [${chatResp.status}]: ${t}`);
      return json({ error: "Falha ao interpretar a missão.", transcript, detail: t }, 200);
    }

    const chat = await chatResp.json();
    const content: string = chat?.choices?.[0]?.message?.content ?? "{}";
    let mission: Record<string, unknown> = {};
    try { mission = JSON.parse(content); } catch {
      return json({ error: "Resposta inválida do modelo.", transcript, raw: content }, 200);
    }

    return json({ transcript, mission });
  } catch (e) {
    console.error("ops-voice-mission erro:", e);
    return json({ error: (e as Error).message ?? "Erro inesperado" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
