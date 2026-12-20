import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireApprovedUser } from "../_shared/user-auth.ts";

const CATEGORIES = ["loja", "cosplayer", "fornecedor", "midia", "evento", "influenciador", "personalidade", "outro"];

const SYSTEM = `Você extrai dados de contatos para uma agenda da ZFORCE (marca geek/cosplay brasileira).
Devolva SEMPRE um JSON válido no formato:
{"contacts":[{...}]}
Cada contato pode ter: category (${CATEGORIES.join("|")}), name, nickname, store_type, phone, whatsapp, email, instagram (handle sem @), tiktok (handle sem @), youtube, facebook, website, address, city, state (UF), country, tags (array curta), notes.
Regras:
- Só inclua campos com informação real; o resto omita.
- Se o telefone brasileiro tiver DDD, mantenha só dígitos com DDI 55 (ex: "5511998765432").
- Instagram/TikTok: só o handle, sem @ e sem URL.
- Se for texto com vários contatos, retorne todos.
- Escolha a category com bom senso (loja, cosplayer, fornecedor, mídia/imprensa, evento/produtora, influenciador, personalidade, outro).
- Se não tiver certeza da categoria, use "outro".
- Não invente dados.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return json({ error: "LOVABLE_API_KEY não configurada" }, 500);
    }
    const body = await req.json();
    const mode = body?.mode as "text" | "image";
    if (mode !== "text" && mode !== "image") return json({ error: "mode inválido" }, 400);

    let userContent: any;
    if (mode === "text") {
      const text = String(body?.text ?? "").trim();
      if (!text) return json({ error: "Texto vazio" }, 400);
      if (text.length > 6000) return json({ error: "Texto muito longo (máx 6000)" }, 400);
      userContent = text;
    } else {
      const imageBase64 = String(body?.imageBase64 ?? "");
      const mimeType = String(body?.mimeType ?? "image/jpeg");
      if (!imageBase64) return json({ error: "Imagem obrigatória" }, 400);
      userContent = [
        { type: "text", text: "Extraia os contatos deste cartão / foto." },
        { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
      ];
    }

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!resp.ok) {
      const details = await resp.text();
      console.error("gateway err", resp.status, details);
      const friendly =
        resp.status === 429 ? "Muitas requisições. Tente em instantes."
        : resp.status === 402 ? "Créditos de IA esgotados."
        : "Falha ao consultar IA.";
      return json({ error: friendly }, resp.status);
    }

    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch { parsed = {}; }
    const contacts = Array.isArray(parsed?.contacts) ? parsed.contacts : [];
    return json({ contacts });
  } catch (e) {
    console.error("parse-contact err", e);
    return json({ error: (e as Error).message }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
