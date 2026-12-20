import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { requireApprovedUser } from "../_shared/user-auth.ts";

// Modelo mais barato/rápido da linha Gemini para tarefa curta de refinamento de copy
const MODEL = 'google/gemini-3.1-flash-lite';
const GATEWAY_URL = 'https://ai.gateway.lovable.dev/v1/chat/completions';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'Missing LOVABLE_API_KEY' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const text: string = (body?.text ?? '').toString().trim();
    const tone: string = (body?.tone ?? 'natural').toString();
    const platform: string = (body?.platform ?? '').toString();

    if (!text) {
      return new Response(JSON.stringify({ error: 'Texto vazio' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (text.length > 4000) {
      return new Response(JSON.stringify({ error: 'Texto muito longo (máx 4000 caracteres)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const system = [
      'Você é um editor de copy da ZForce — direto, com personalidade nerd sutil, sem clichês corporativos.',
      'Refina o texto do usuário mantendo a intenção original e o mesmo idioma.',
      'Regras: não invente fatos, mantenha nomes próprios, preserve emojis já usados, evite hashtags a menos que já existam.',
      `Tom desejado: ${tone}.`,
      platform ? `Plataforma alvo: ${platform}.` : '',
      'Devolva APENAS o texto refinado, sem prefixo, sem aspas, sem comentários.',
    ].filter(Boolean).join(' ');

    const response = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: text },
        ],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`AI Gateway error [${response.status}]: ${errorBody}`);
      const status = response.status === 429 || response.status === 402 ? response.status : 500;
      const msg = response.status === 429
        ? 'Limite de requisições atingido. Tente novamente em instantes.'
        : response.status === 402
          ? 'Créditos da IA esgotados. Adicione créditos nas configurações da workspace.'
          : 'Falha ao chamar a IA.';
      return new Response(JSON.stringify({ error: msg, status: response.status, details: errorBody }), {
        status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    const improved: string = data?.choices?.[0]?.message?.content?.toString().trim() ?? '';
    if (!improved) {
      return new Response(JSON.stringify({ error: 'Resposta vazia da IA' }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ improved }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('improve-copy failed:', e);
    return new Response(JSON.stringify({ error: (e as Error).message || 'Erro desconhecido' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
