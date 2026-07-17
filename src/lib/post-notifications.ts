import { supabase } from "@/integrations/supabase/client";
import type { Post } from "@/lib/posts";
import { createLogger } from "@/lib/logger";

const log = createLogger("post-notifications");

/**
 * Serviços de notificação por e-mail para posts.
 * Extraídos do PostDialog na Onda 2.5 — sem alterar destinatários, templates,
 * Edge Functions, idempotency keys, ordem ou tratamento de erro.
 * A decisão de QUANDO disparar permanece no shell (handleSave/handleDelete).
 */

async function fetchRecipients(flagColumn: "notify_new_post" | "notify_approval_pending" | "notify_deletion"): Promise<string[]> {
  const { data: rows, error } = await supabase
    .from("notification_recipients")
    .select(`email,active,${flagColumn}`)
    .eq("active", true)
    .eq(flagColumn, true);
  if (error) {
    log.warn("recipients fetch failed", error);
    return [];
  }
  return (rows ?? []).map((r: any) => r.email).filter(Boolean);
}

export async function notifyNewPostByEmail(record: Post): Promise<void> {
  const recipients = await fetchRecipients("notify_new_post");
  if (recipients.length === 0) return;
  const templateData = {
    title: record.title,
    date: record.date,
    time: record.time,
    type: record.type,
    status: record.status,
    updatedBy: record.updated_by ?? "",
    campaign: record.campaign,
    caption: record.caption,
    driveUrl: record.drive_url ?? null,
  };
  await Promise.all(
    recipients.map((to) =>
      supabase.functions
        .invoke("send-transactional-email", {
          body: {
            templateName: "new-post-notification",
            recipientEmail: to,
            idempotencyKey: `new-post-${record.id}-${to}`,
            templateData,
          },
        })
        .catch((e) => log.warn("email send failed", { to, error: e }))
    )
  );
}

export async function sendApprovalPendingEmail(record: Post): Promise<void> {
  const recipients = await fetchRecipients("notify_approval_pending");
  if (recipients.length === 0) return;
  const templateData = {
    title: record.title,
    postId: record.id,
    type: record.type,
    date: record.date,
    time: record.time,
    owner: record.owner ?? null,
    submittedBy: record.updated_by ?? "",
    campaign: record.campaign,
    caption: record.caption,
    driveUrl: record.drive_url ?? null,
  };
  await Promise.all(
    recipients.map((to) =>
      supabase.functions
        .invoke("send-transactional-email", {
          body: {
            templateName: "approval-pending",
            recipientEmail: to,
            idempotencyKey: `approval-pending-${record.id}-${to}`,
            templateData,
          },
        })
        .catch((e) => log.warn("email send failed", { to, error: e }))
    )
  );
}

export async function sendDeletionReportEmail(record: Post): Promise<void> {
  const recipients = await fetchRecipients("notify_deletion");
  if (recipients.length === 0) return;
  const now = new Date();
  const deletedAt = now.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  const { data: authData } = await supabase.auth.getUser();
  const deletedBy = authData?.user?.email ?? record.updated_by ?? "usuário";
  const templateData = {
    title: record.title,
    date: record.date,
    time: record.time,
    type: record.type,
    status: record.status,
    responsible: record.updated_by ?? "",
    campaign: record.campaign,
    caption: record.caption,
    notes: (record as any).notes ?? null,
    platforms: (record as any).platforms ?? null,
    driveUrl: record.drive_url ?? null,
    deletedBy,
    deletedAt,
    postId: record.id,
  };
  await Promise.all(
    recipients.map((to) =>
      supabase.functions
        .invoke("send-transactional-email", {
          body: {
            templateName: "post-deleted-report",
            recipientEmail: to,
            idempotencyKey: `post-deleted-${record.id}-${to}`,
            templateData,
          },
        })
        .catch((e) => log.warn("email send failed", { to, error: e }))
    )
  );
}
