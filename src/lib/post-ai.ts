import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";

const log = createLogger("post-ai");

/**
 * Cliente assíncrono da Edge Function `improve-copy`.
 * Extraído do PostDialog na Onda 2.5 apenas como cliente HTTP — a orquestração
 * (toasts, backup refs, undo) permanece no shell para preservar comportamento.
 * NÃO alterar prompts, modelos, payload ou texto retornado.
 */

export interface ImproveTextParams {
  text: string;
  tone: string;
  platform?: string;
}

export interface ImproveTextResult {
  improved: string | null;
  error: unknown | null;
}

export async function improveText({ text, tone, platform }: ImproveTextParams): Promise<ImproveTextResult> {
  const { data, error } = await supabase.functions.invoke("improve-copy", {
    body: { text, tone, platform: platform ?? "" },
  });
  if (error) {
    // Preserva o log detalhado que existia no shell.
    try {
      const details = (error as any)?.context ? await (error as any).context.text().catch(() => "") : "";
      if (details) log.error("improve-copy failed", details);
      else log.error("improve-copy failed", (error as any).message);
    } catch { /* noop */ }
    return { improved: null, error };
  }
  const improved = (data as { improved?: string })?.improved?.trim() ?? null;
  return { improved: improved && improved.length > 0 ? improved : null, error: null };
}
