// Edge Function: fetch-z-news
// Busca notícias nerd recentes via Lovable AI Gateway (Gemini 2.5 Pro + web grounding)
// e salva em z_news_items. Só admins podem disparar manualmente; cron usa service role.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const CATEGORIES = ["anime","manga","games","cinema","series","cultura_pop","tecnologia","cosplay","eventos"] as const;
const FORMATS = ["Reels","Stories","Carrossel","TikTok","Shorts","ZCAST","Artigo","Cobertura"] as const;
const RELEVANCE = ["baixa","media","alta","urgente"] as const;

type Category = typeof CATEGORIES[number];
type Format = typeof FORMATS[number];
type Relevance = typeof RELEVANCE[number];

interface RawItem {
  title?: string;
  summary?: string;
  category?: string;
  source_name?: string;
  source_url?: string;
  original_url?: string;
  image_url?: string | null;
  published_at?: string;
  relevance?: string;
  suggested_format?: string;
  zforce_angle?: string;
  hook_suggestion?: string;
  caption_suggestion?: string;
}

// Extrai o primeiro bloco JSON válido da resposta (aguenta ```json fences etc)
function extractJson(text: string): any {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Sem objeto JSON na resposta do modelo");
  return JSON.parse(candidate.slice(start, end + 1));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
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
      allowed = true;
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
1. Use pesquisa na web (google_search) para achar notícias das últimas 48h. Priorize fontes BR (Omelete, IGN Brasil, Adorocinema, Jovem Nerd, The Enemy, Voxel, UOL Start, TecMundo, CCXP oficial). Fontes internacionais grandes (Variety, Deadline, IGN, Polygon, Kotaku) só se o assunto ainda não tiver cobertura BR.
2. NUNCA reproduza o texto original. Escreva RESUMO EDITORIAL PRÓPRIO (2-3 frases), voz descolada, direta, brasileira, como se estivesse pautando um Reels ZForce.
3. Sempre preencha source_name, source_url e original_url (link direto e navegável).
4. published_at DEVE ser ISO 8601 real e das últimas 48h. Se não souber a hora exata, use meio-dia do dia da publicação.
5. image_url: use apenas se você encontrar uma imagem pública real da matéria; senão retorne null.
6. Categorize corretamente entre: ${CATEGORIES.join(", ")}.
7. suggested_format casa com o assunto: game/trailer=Reels ou Shorts, lançamento cinema=Carrossel, evento presencial BR=Cobertura, entrevista longa=ZCAST, notícia rápida=Stories. Valores permitidos: ${FORMATS.join(", ")}.
8. relevance: "urgente" só pra lançamentos, eventos AGORA no BR ou bombas do dia. "alta" pra trending forte. "media" padrão. "baixa" pra curiosidade. Valores permitidos: ${RELEVANCE.join(", ")}.
9. hook_suggestion: 1 frase de abertura impactante.
10. caption_suggestion: legenda pronta pra post (2-4 frases, emojis moderados, CTA leve).
11. Priorize sempre que possível eventos geek/gamer em Belo Horizonte e Minas Gerais.

SAÍDA: retorne APENAS um objeto JSON com a chave "items" (array). Cada item deve ter os campos:
title, summary, category, source_name, source_url, original_url, image_url (string ou null), published_at (ISO 8601), relevance, suggested_format, zforce_angle, hook_suggestion, caption_suggestion.
NÃO envolva em markdown, NÃO adicione texto fora do JSON.`;

    const userPrompt = `Data de hoje: ${today}.
Busque até ${maxItems} notícias das últimas 48h nos seguintes temas:
- anime, mangá
- games (Nintendo, PlayStation, Xbox, Steam)
- Marvel, DC, cinema geek, séries
- cultura pop, cosplay
- eventos nerds no Brasil, eventos geek em Belo Horizonte, eventos gamer em Minas Gerais
- tecnologia pop
${extraKw ? `\nPalavras-chave extras do editor: ${extraKw}.` : ""}${extraSrc ? `\nFontes preferidas do editor: ${extraSrc}.` : ""}

Devolva o JSON no formato descrito.`;

    // ---- Chamada Lovable AI Gateway (Gemini 2.5 Pro + web search via OpenRouter plugin) ----
    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        plugins: [{ id: "web" }], // habilita web search (google search grounding)
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const details = await aiRes.text();
      console.error("AI Gateway error", aiRes.status, details);
      const userMsg = aiRes.status === 429
        ? "Muitas requisições no momento. Tente novamente em alguns minutos."
        : aiRes.status === 402
          ? "Créditos do workspace esgotados. Adicione créditos em Settings → Plans & credits."
          : "Falha na chamada ao modelo.";
      return new Response(JSON.stringify({ error: userMsg, status: aiRes.status, details }), {
        status: aiRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiRes.json();
    const text: string | undefined = aiData?.choices?.[0]?.message?.content;
    if (!text) {
      console.error("Resposta sem content", JSON.stringify(aiData).slice(0, 1000));
      return new Response(JSON.stringify({ error: "Resposta do modelo vazia" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsed: { items: RawItem[] };
    try { parsed = extractJson(text); }
    catch (e) {
      console.error("JSON parse fail", e, text.slice(0, 500));
      return new Response(JSON.stringify({ error: "JSON inválido do modelo", details: String(e) }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const items = Array.isArray(parsed.items) ? parsed.items : [];

    // ---- Filtrar últimas 48h ----
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    const fresh = items.filter((i) => {
      const t = i.published_at ? Date.parse(i.published_at) : NaN;
      return Number.isFinite(t) && t >= cutoff;
    });

    // ---- Dedupe por original_url ----
    const urls = Array.from(new Set(fresh.map((i) => i.original_url).filter(Boolean))) as string[];
    let existing = new Set<string>();
    if (urls.length) {
      const { data: exist } = await admin
        .from("z_news_items").select("original_url").in("original_url", urls);
      existing = new Set((exist ?? []).map((r: { original_url: string }) => r.original_url));
    }
    const seen = new Set<string>();
    const toInsert = fresh
      .filter((i) => i.original_url && !existing.has(i.original_url) && !seen.has(i.original_url) && seen.add(i.original_url!))
      .slice(0, maxItems)
      .map((i) => ({
        title: String(i.title ?? "Sem título").slice(0, 300),
        summary: i.summary ?? null,
        category: (CATEGORIES as readonly string[]).includes(i.category ?? "") ? (i.category as Category) : "cultura_pop",
        source_name: i.source_name ?? null,
        source_url: i.source_url ?? null,
        original_url: i.original_url!,
        image_url: i.image_url || null,
        published_at: i.published_at,
        relevance: (RELEVANCE as readonly string[]).includes(i.relevance ?? "") ? (i.relevance as Relevance) : "media",
        suggested_format: (FORMATS as readonly string[]).includes(i.suggested_format ?? "") ? (i.suggested_format as Format) : "Reels",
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
      model: "google/gemini-2.5-pro",
      fetched: items.length,
      fresh_48h: fresh.length,
      duplicates_skipped: fresh.length - toInsert.length,
      inserted,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("fetch-z-news fatal", e);
    return new Response(JSON.stringify({ error: String((e as any)?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
