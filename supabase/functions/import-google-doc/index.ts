import { requireApprovedUser } from "../_shared/user-auth.ts";
// Lê um Google Docs público (compartilhamento "qualquer pessoa com link")
// e devolve o texto exportado. Só funciona com Docs abertos ao público.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extractDocId(url: string): string | null {
  if (!url) return null;
  const m = url.match(/\/document\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m) return m[1];
  // aceita id "cru"
  if (/^[a-zA-Z0-9_-]{20,}$/.test(url.trim())) return url.trim();
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders);
  if (caller instanceof Response) return caller;
  try {
    const { url } = await req.json();
    const docId = extractDocId(String(url ?? ""));
    if (!docId) {
      return json({ error: "invalid_url", message: "Cole um link do Google Docs válido." }, 400);
    }

    const exportUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;
    const res = await fetch(exportUrl, { redirect: "follow" });

    if (res.status === 401 || res.status === 403) {
      return json({
        error: "not_public",
        message:
          "O Google Docs precisa estar com o compartilhamento definido como 'Qualquer pessoa com o link' para que o roteiro seja importado.",
      }, 403);
    }
    if (res.status === 404) {
      return json({ error: "not_found", message: "Documento não encontrado." }, 404);
    }
    if (!res.ok) {
      return json({ error: "fetch_failed", message: `Falha ao ler o Docs (HTTP ${res.status}).` }, 502);
    }

    // Se o Google devolveu HTML de login, sabemos que não é público
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("text/html")) {
      return json({
        error: "not_public",
        message:
          "O Google devolveu uma página de login. Verifique se o Docs está com 'Qualquer pessoa com o link'.",
      }, 403);
    }

    let text = await res.text();
    // O export em txt do Docs vem em UTF-8 com BOM
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

    // Tenta extrair um título a partir da primeira linha não vazia
    const firstLine = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0);

    return json({
      doc_id: docId,
      title: firstLine?.slice(0, 200) ?? null,
      content: text,
      length: text.length,
    });
  } catch (e) {
    console.error("import-google-doc err", e);
    return json({ error: "internal", message: (e as Error).message }, 500);
  }
});
