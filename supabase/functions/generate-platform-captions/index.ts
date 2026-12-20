import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireApprovedUser } from "../_shared/user-auth.ts";

const MODEL = "google/gemini-2.5-flash";
const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

interface Body {
  title?: string;
  caption?: string;
  notes?: string;
  type?: string;
  platforms?: string[];
}

const PLATFORM_GUIDE: Record<string, string> = {
  Instagram:
    "Legenda envolvente pra feed/Reels. Comece com um gancho forte na 1ª linha, depois desenvolva em parágrafos curtos. Emojis com moderação. Termine com CTA suave. Adicione 5-8 hashtags relevantes ao final, separadas por espaço.",
  TikTok:
    "Muito curto (máx ~150 caracteres). Hook direto, tom informal e divertido. 3-5 hashtags virais no final. Sem parágrafos longos.",
  YouTube:
    "Descrição otimizada pra SEO. Comece com 1-2 frases descrevendo o vídeo (as que aparecem antes do 'mostrar mais'). Depois blocos: sobre o vídeo, timestamps se fizer sentido (use placeholder [00:00]), links e CTA pra inscrever. Termine com 3-5 tags/hashtags.",
  Facebook:
    "Tom conversacional, um pouco mais longo que Instagram. Storytelling curto. Pergunta ao público no final pra engajar. Poucas hashtags (1-3).",
  LinkedIn:
    "Tom profissional mas humano. Comece com insight ou dado que prenda atenção. Use quebras de linha entre frases pra ficar escaneável. Termine com pergunta reflexiva ou CTA profissional. 3-5 hashtags específicas do nicho.",
  "X / Twitter":
    "Máximo 270 caracteres. Uma ideia forte, direto ao ponto. Se precisar mais, sugira formato de thread numerada (1/n). 1-2 hashtags no máx.",
  Threads:
    "Tom casual e conversacional, como Twitter mas mais amigável. Até 500 caracteres. Convide resposta. Pouca ou nenhuma hashtag.",
  Kwai:
    "Bem curto e chamativo, tom brasileiro popular. Emojis. Hook forte. 3-5 hashtags.",
  Outros:
    "Versão genérica adaptável, tom neutro e claro. Tamanho médio.",
};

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

    const body = (await req.json().catch(() => ({}))) as Body;
    const title = (body.title ?? "").toString().trim();
    const caption = (body.caption ?? "").toString().trim();
    const notes = (body.notes ?? "").toString().trim();
    const type = (body.type ?? "").toString().trim();
    const platforms = Array.isArray(body.platforms) ? body.platforms.filter((p) => typeof p === "string") : [];

    if (!title && !caption) {
      return new Response(JSON.stringify({ error: "Informe pelo menos um título ou ideia central" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (platforms.length === 0) {
      return new Response(JSON.stringify({ error: "Selecione ao menos uma plataforma" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (platforms.length > 9) {
      return new Response(JSON.stringify({ error: "Máximo 9 plataformas" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const guides = platforms
      .map((p) => `- ${p}: ${PLATFORM_GUIDE[p] ?? PLATFORM_GUIDE.Outros}`)
      .join("\n");

    const contextBlock = [
      title && `Título/tema do post: ${title}`,
      type && `Tipo de post: ${type}`,
      caption && `Ideia central / rascunho da legenda:\n"""\n${caption}\n"""`,
      notes && `Observações internas:\n"""\n${notes}\n"""`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const system = [
      "Você é o Tobias, redator da ZFORCE. Cria legendas em português (Brasil) para redes sociais.",
      "Regras: tom natural e humano, sem clichês corporativos, sem inventar dados. Mantenha nomes próprios do rascunho.",
      "Cada plataforma tem regras próprias — respeite tamanho, hashtags e formato pedidos abaixo.",
      "Devolva APENAS JSON válido no formato { \"captions\": [{ \"platform\": \"NomeExato\", \"caption\": \"texto\" }] } — sem markdown, sem crase, sem comentários.",
    ].join(" ");

    const user = [
      "Gere legendas otimizadas para as plataformas abaixo, cada uma seguindo sua regra específica:",
      guides,
      "",
      "Contexto do post:",
      contextBlock,
      "",
      `Retorne UMA legenda por plataforma listada, usando exatamente estes nomes: ${platforms.join(", ")}.`,
    ].join("\n");

    const resp = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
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
    const raw = data?.choices?.[0]?.message?.content ?? "";
    let parsed: { captions?: Array<{ platform: string; caption: string }> } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      // try to extract JSON substring
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          /* noop */
        }
      }
    }
    const captions = Array.isArray(parsed.captions) ? parsed.captions : [];
    if (captions.length === 0) {
      return new Response(JSON.stringify({ error: "Resposta vazia da IA" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ captions }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-platform-captions erro:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
