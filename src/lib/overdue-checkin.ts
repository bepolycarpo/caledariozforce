/**
 * Fluxo de check-in em pendências atrasadas.
 *
 * 1. Valida a senha do usuário reautenticando via signInWithPassword.
 * 2. Chama a RPC confirm_overdue_checkin, que marca o item como concluído
 *    e grava o evento no histórico operacional.
 * 3. Dispara a edge function broadcast-overdue-checkin, que envia e-mail
 *    para todos os usuários aprovados da equipe avisando quem confirmou.
 */

import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import type { OperationItem } from "@/components/operations-panel/types";

const log = createLogger("overdue-checkin");

export interface CheckinInput {
  item: OperationItem; // origem já é 'post' ou 'daily'
  password: string;
  note?: string | null;
}

export interface CheckinResult {
  ok: boolean;
  emailsSent?: number;
  emailsFailed?: number;
}

/** Extrai o UUID original a partir do id sintético do OperationItem (`post-<uuid>` / `daily-<uuid>`). */
function extractRawId(item: OperationItem): string {
  if (item.source === "post") return item.id.replace(/^post-/, "");
  if (item.source === "daily") return item.id.replace(/^daily-/, "");
  throw new Error("unsupported_source");
}

export async function confirmOverdueCheckin({
  item,
  password,
  note,
}: CheckinInput): Promise<CheckinResult> {
  if (item.source !== "post" && item.source !== "daily") {
    throw new Error("Origem não suportada para check-in.");
  }
  if (!password || password.length < 6) {
    throw new Error("Digite sua senha para confirmar.");
  }

  const { data: sessionData } = await supabase.auth.getUser();
  const email = sessionData?.user?.email;
  if (!email) throw new Error("Sessão expirada. Faça login novamente.");

  // 1. Reautentica pra validar a senha.
  const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
  if (authErr) {
    log.warn("password check failed", authErr.message);
    throw new Error("Senha incorreta.");
  }

  // 2. Marca como concluído + registra no histórico via RPC.
  const rawId = extractRawId(item);
  const { data: rpcData, error: rpcErr } = await supabase.rpc("confirm_overdue_checkin", {
    p_source: item.source,
    p_id: rawId,
    p_note: note ?? null,
  });
  if (rpcErr) {
    log.error("confirm_overdue_checkin failed", rpcErr);
    const msg = rpcErr.message?.includes("already_done")
      ? "Este item já foi concluído."
      : "Não foi possível confirmar o check-in.";
    throw new Error(msg);
  }

  // Postagem concluída também fica em "Finalizado" (os dois andam juntos).
  if (item.source === "post") {
    const { error: stErr } = await supabase.from("posts").update({ status: "finalizado" }).eq("id", rawId);
    if (stErr) log.warn("status finalizado failed", stErr.message);
  }

  const info = (rpcData ?? {}) as {
    title?: string;
    date?: string;
    days_late?: number;
    actor_name?: string;
    actor_email?: string;
  };

  // 3. Broadcast por e-mail (não bloqueia a UI se falhar).
  try {
    const { data: bcast, error: bcastErr } = await supabase.functions.invoke(
      "broadcast-overdue-checkin",
      {
        body: {
          source: item.source,
          itemId: rawId,
          itemTitle: info.title ?? item.title,
          itemDate: info.date ?? item.date ?? null,
          daysLate: info.days_late ?? 0,
          actorName: info.actor_name ?? info.actor_email ?? "Alguém da equipe",
          note: note ?? null,
        },
      },
    );
    if (bcastErr) log.warn("broadcast failed", bcastErr.message);
    return {
      ok: true,
      emailsSent: (bcast as { sent?: number } | null)?.sent,
      emailsFailed: (bcast as { failed?: number } | null)?.failed,
    };
  } catch (err) {
    log.warn("broadcast threw", err);
    return { ok: true };
  }
}
