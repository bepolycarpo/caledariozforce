import { supabase } from "@/integrations/supabase/client";

export interface Script {
  id: string;
  title: string;
  drive_url: string | null;
  doc_id: string | null;
  content: string;
  content_html: string | null;
  import_status: "empty" | "ok" | "error" | "pending";
  import_error: string | null;
  imported_at: string | null;
  tags: string[];
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** Extrai o ID de um link do Google Docs. Aceita URLs comuns e ID "cru". */
export function extractDocId(url: string | null | undefined): string | null {
  if (!url) return null;
  const s = String(url).trim();
  const m = s.match(/\/document\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(s)) return s;
  return null;
}

export function isGoogleDocsUrl(url: string | null | undefined): boolean {
  return !!extractDocId(url);
}

export interface ImportResult {
  doc_id: string;
  title: string | null;
  content: string;
}

/** Chama a edge function que baixa o conteúdo público do Docs. */
export async function importGoogleDoc(url: string): Promise<ImportResult> {
  const { data, error } = await supabase.functions.invoke("import-google-doc", {
    body: { url },
  });
  if (error) {
    // A edge function devolve JSON com { error, message } em falhas conhecidas.
    // supabase-js embrulha em FunctionsHttpError; tentamos ler o corpo.
    const ctx: any = (error as any).context;
    let msg = error.message || "Falha ao importar o Docs";
    try {
      const parsed = ctx && typeof ctx.text === "function" ? await ctx.text() : null;
      if (parsed) {
        const j = JSON.parse(parsed);
        if (j?.message) msg = j.message;
      }
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (!data || typeof data !== "object") throw new Error("Resposta inválida da importação");
  const payload = data as Record<string, unknown>;
  if (payload.error) throw new Error(String(payload.message ?? payload.error));
  return {
    doc_id: String(payload.doc_id ?? ""),
    title: (payload.title as string) ?? null,
    content: String(payload.content ?? ""),
  };
}
