import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Post } from "@/lib/posts";

/**
 * Sincroniza um post com o Google Calendar via Edge Function.
 * Extraído do PostDialog na Onda 2.5 — sem alterações de OAuth, timezone,
 * payload ou tratamento de erro. O shell decide quando chamar.
 */
export async function syncPostWithGoogleCalendar(
  action: "upsert" | "delete",
  record: Post,
): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke("sync-google-calendar", {
      body: { action, post: record },
    });
    if (error) toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
  } catch {
    toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
  }
}
