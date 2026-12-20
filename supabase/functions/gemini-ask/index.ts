import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireApprovedUser } from "../_shared/user-auth.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Pergunta obrigatória" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (prompt.length > 4000) {
      return new Response(JSON.stringify({ error: "Pergunta muito longa (máx. 4000 caracteres)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "Você é o Zef, um assistente amigável e direto que ajuda com o calendário editorial da ZFORCE. Responda em português, de forma clara e concisa." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!resp.ok) {
      const details = await resp.text();
      console.error(`Gateway falhou [${resp.status}]: ${details}`);
      const friendly =
        resp.status === 429
          ? "Muitas requisições agora. Tente novamente em alguns segundos."
          : resp.status === 402
          ? "Créditos de IA esgotados. Adicione créditos no workspace."
          : "Falha ao consultar a IA.";
      return new Response(JSON.stringify({ error: friendly, status: resp.status }), {
        status: resp.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const answer = data?.choices?.[0]?.message?.content ?? "";

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("gemini-ask erro:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
