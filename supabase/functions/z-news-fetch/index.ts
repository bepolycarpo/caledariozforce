// Edge Function: z-news-fetch
// Busca notícias nerd recentes via OpenAI Responses API (web_search + Structured Outputs)
// e salva em z_news_items. Só admins podem disparar manualmente.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const CATEGORIES = ["anime","manga","games","cinema","series","cultura_pop","tecnologia","cosplay","eventos"] as const;
const FORMATS = ["Reels","Stories","Carrossel","TikTok","Shorts","ZCAST","Artigo","Cobertura"] as const;
const RELEVANCE = ["baixa","media","alta","urgente"] as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          summary: { type: "string", description: "Resumo editorial ORIGINAL da ZFORCE (2-3 frases). NUNCA copiar do site fonte." },
          category: { type: "string", enum: CATEGORIES },
          source_name: { type: "string" },
          source_url: { type: "string", description: "Domínio ou home da fonte" },
          original_url: { type: "string", description: "URL direta da matéria" },
          image_url: { type: ["string", "null"] },
          published_at: { type: "string", description: "ISO 8601, deve estar nas últimas 48h" },
          relevance: { type: "string", enum: RELEVANCE },
          suggested_format: { type: "string", enum: FORMATS },
          zforce_angle: { type: "string", description: "1 frase: como a ZForce pode abordar" },
          hook_suggestion: { type: "string", description: "Gancho de abertura curto e impactante" },
          caption_suggestion: { type: "string", description: "Legenda pronta pra post (2-4 frases, emojis moderados)" },
        },
        required: [
          "title","summary","category","source_name","source_url","original_url",
          "image_url","published_at","relevance","suggested_format",
          "zforce_angle","hook_suggestion","caption_suggestion",
        ],
      },
    },
  },
  required: ["items"],
} as const;

function extractOutputText(data: any): string | null {
  if (typeof data?.output_text === "string" && data.output_text.length) return data.output_text;
  for (const item of data?.output ?? []) {
    if (item?.type === "message") {
      for (const c of item.content ?? []) {
        if (c?.type === "output_text" && typeof c.text === "string") return c.text;
      }
    }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "OPENAI_API_KEY não configurada" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    // ---- Auth: admin ou cron (service role) ----
    const authHeader = req.headers.get("Authorization") ?? "";
    let allowed = false;
    if (authHeader === `Bearer ${SERVICE_KEY}`) {
      allowed = true; // cron interno
    } else if (authHeader.startsWith("Bearer ")) {
      const userClient = createClient(SUPABASE_URL, ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
      });
      const token = authHeader.replace("Bearer ", "");
      const { data: claims } = await userClient.auth.getClaims(token);
      const uid = claims?.claims?.sub;
      if (uid) {
        const admin = createClient(SUPABASE_URL, SERVICE_KEY);
        const { data: role } = await admin.from("user_roles")
          .select("role").eq("user_id", uid).eq("role", "admin").maybeSingle();
        allowed = !!role;
      }
    }
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Apenas administradores podem disparar a coleta." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // ---- Ler settings ----
    const { data: settings } = await admin
      .from("z_news_settings").select("*").eq("id", "global").maybeSingle();
    const maxItems = Math.min(Number(settings?.max_items_per_day) || 20, 40);
    const extraKw = ((settings?.keywords ?? []) as string[]).join(", ");
    const extraSrc = ((settings?.sources ?? []) as string[]).join(", ");

    const today = new Date().toISOString().slice(0, 10);
    const systemPrompt = `Você é o editor-chefe do Z News, o hub editorial nerd da ZFORCE — uma produtora brasileira de conteúdo geek/pop com sede em Belo Horizonte/MG. Sua missão: encontrar novidades REAIS e RECENTES (últimas 48h) e devolver pautas prontas pra virar conteúdo.

REGRAS OBRIGATÓRIAS:
1. Use web_search para achar notícias das últimas 48h. Priorize fontes BR (Omelete, IGN Brasil, Adorocinema, Jovem Nerd, The Enemy, Voxel, UOL Start, TecMundo, CCXP oficial). Fontes internacionais grandes (Variety, Deadline, IGN, Polygon, Kotaku) só se o assunto ainda não tiver cobertura BR.
2. NUNCA reproduza o texto original. Escreva RESUMO EDITORIAL PRÓPRIO (2-3 frases), voz descolada, direta, brasileira, como se estivesse pautando um Reels ZForce.
3. Sempre preencha source_name, source_url e original_url (link direto e navegável).
4. published_at DEVE ser ISO 8601 real e das últimas 48h. Se não souber a hora exata, use meio-dia do dia da publicação.
5. image_url: use apenas se você encontrar uma imagem pública real da matéria; senão retorne null.
6. Categorize corretamente entre: ${CATEGORIES.join(", ")}.
7. suggested_format casa com o assunto: game/trailer=Reels ou Shorts, lançamento cinema=Carrossel, evento presencial BR=Cobertura, entrevista longa=ZCAST, notícia rápida=Stories.
8. relevance: "urgente" só pra lançamentos, eventos AGORA no BR ou bombas do dia. "alta" pra trending forte. "media" padrão. "baixa" pra curiosidade.
9. hook_suggestion: 1 frase de abertura impactante.
10. caption_suggestion: legenda pronta pra post (2-4 frases, emojis moderados, CTA leve).
11. Priorize sempre que possível eventos geek/gamer em Belo Horizonte e Minas Gerais.`;

    const userPrompt = `Data de hoje: ${today}.
Busque até ${maxItems} notícias das últimas 48h nos seguintes temas:
- anime, mangá
- games (Nintendo, PlayStation, Xbox, Steam)
- Marvel, DC, cinema geek, séries
- cultura pop, cosplay
- eventos nerds no Brasil, eventos geek em Belo Horizonte, eventos gamer em Minas Gerais
- tecnologia pop
${extraKw ? `\nPalavras-chave extras do editor: ${extraKw}.` : ""}${extraSrc ? `\nFontes preferidas do editor: ${extraSrc}.` : ""}

Devolva o JSON estruturado no schema.`;

    // ---- Chamada OpenAI Responses API ----
    const aiRes = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        tools: [{ type: "web_search" }],
        input: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "z_news_batch",
            strict: true,
            schema: SCHEMA,
          },
        },
      }),
    });

    if (!aiRes.ok) {
      const details = await aiRes.text();
      console.error("OpenAI error", aiRes.status, details);
      return new Response(JSON.stringify({ error: "Falha na OpenAI", status: aiRes.status, details }), {
        status: aiRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiRes.json();
    const jsonText = extractOutputText(aiData);
    if (!jsonText) {
      console.error("Resposta sem output_text", JSON.stringify(aiData).slice(0, 1000));
      return new Response(JSON.stringify({ error: "Resposta da OpenAI sem texto estruturado" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsed: { items: any[] };
    try { parsed = JSON.parse(jsonText); }
    catch (e) {
      return new Response(JSON.stringify({ error: "JSON inválido da OpenAI", details: String(e) }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const items = Array.isArray(parsed.items) ? parsed.items : [];

    // ---- Filtrar últimas 48h ----
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    const fresh = items.filter((i) => {
      const t = Date.parse(i.published_at);
      return Number.isFinite(t) && t >= cutoff;
    });

    // ---- Dedupe por original_url ----
    const urls = Array.from(new Set(fresh.map((i) => i.original_url).filter(Boolean)));
    let existing = new Set<string>();
    if (urls.length) {
      const { data: exist } = await admin
        .from("z_news_items").select("original_url").in("original_url", urls);
      existing = new Set((exist ?? []).map((r: any) => r.original_url));
    }
    const seen = new Set<string>();
    const toInsert = fresh
      .filter((i) => i.original_url && !existing.has(i.original_url) && !seen.has(i.original_url) && seen.add(i.original_url))
      .slice(0, maxItems)
      .map((i) => ({
        title: String(i.title).slice(0, 300),
        summary: i.summary ?? null,
        category: CATEGORIES.includes(i.category) ? i.category : "cultura_pop",
        source_name: i.source_name ?? null,
        source_url: i.source_url ?? null,
        original_url: i.original_url,
        image_url: i.image_url || null,
        published_at: i.published_at,
        relevance: RELEVANCE.includes(i.relevance) ? i.relevance : "media",
        suggested_format: FORMATS.includes(i.suggested_format) ? i.suggested_format : "Reels",
        editorial_status: "nova",
        zforce_angle: i.zforce_angle ?? null,
        hook_suggestion: i.hook_suggestion ?? null,
        caption_suggestion: i.caption_suggestion ?? null,
      }));

    let inserted = 0;
    if (toInsert.length) {
      const { error, data } = await admin.from("z_news_items").insert(toInsert).select("id");
      if (error) {
        console.error("insert error", error);
        return new Response(JSON.stringify({ error: "Falha ao salvar", details: error.message }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      inserted = data?.length ?? toInsert.length;
    }

    return new Response(JSON.stringify({
      ok: true,
      fetched: items.length,
      fresh_48h: fresh.length,
      duplicates_skipped: fresh.length - toInsert.length,
      inserted,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("z-news-fetch fatal", e);
    return new Response(JSON.stringify({ error: String((e as any)?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
