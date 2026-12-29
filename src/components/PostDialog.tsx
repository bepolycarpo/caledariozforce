import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { canonicalOwners, teamOwnerNames } from "@/lib/owners";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { POST_TYPES, POST_STATUSES, getDriveLinks, type Post, type DriveLink } from "@/lib/posts";
import { toast } from "sonner";
import { notifyNewPost } from "@/lib/push";
import { improveText } from "@/lib/post-ai";
import { syncPostWithGoogleCalendar } from "@/lib/post-google-calendar";
import { createLogger } from "@/lib/logger";

const log = createLogger("post-dialog");
import {
  notifyNewPostByEmail,
  sendApprovalPendingEmail,
  sendDeletionReportEmail,
} from "@/lib/post-notifications";
import {
  POST_DRAFT_KEY,
  loadPostDraft,
  savePostDraft,
  clearPostDraft,
} from "@/lib/post-draft-storage";
import {
  cleanDriveLinks,
  computeRecurrenceStepDays,
  buildRecurrenceDates,
  getNextDriveLinkLabel,
  hasMeaningfulDraft,
} from "@/lib/post-dialog-utils";
import { usePostCoverUpload } from "@/hooks/use-post-cover-upload";
import { usePostAudioTranscription } from "@/hooks/use-post-audio-transcription";

import { PLATFORMS } from "@/lib/platforms";
import { celebratePodcastIfCompleted } from "@/lib/celebrate";
import { PlatformCaptionsDialog } from "./PlatformCaptionsDialog";
import { ScriptPicker } from "./ScriptPicker";
import {
  PostDialogHeader,
  PostBasicInfoSection,
  PostSchedulingSection,
  PostStatusSection,
  PostDialogFooter,
  PostSubmitterSection,
  PostResponsibilitiesSection,
  PostPlatformsSection,
  PostRecurrenceSection,
  PostCompletionToggle,
  BirthdayIntegrantesPicker,
  PostContentSection,
  PostCoverSection,
  PostDriveLinksSection,
  PostHistorySection,
  PostGoogleCalendarSection,
  PostOperationalSection,
  type PostDialogProfile,
} from "./post-dialog";
import {
  clearBlockedFields,
  normalizePriority,
  validateBlockedState,
  type OperationalPriority,
} from "@/lib/operational-priority";
import { OperationalChecklist } from "@/components/operational-checklist";
import { OperationalTimeline } from "@/components/operational-timeline";
import { localDateISO } from "@/lib/task-core";
import { TobiasReelTrial } from "./TobiasReelTrial";

const TYPE_SET = new Set(POST_TYPES.map((t) => t.value));
const STATUS_SET = new Set(POST_STATUSES.map((s) => s.value));
const PLATFORM_SET = new Set(PLATFORMS.map((p) => p.value));

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post?: Post | null;
  defaultDate?: string;
  defaultUserName?: string;
}

export function PostDialog({ open, onOpenChange, post, defaultDate, defaultUserName }: Props) {
  const { uploading, uploadCover } = usePostCoverUpload();
  const [form, setForm] = useState({
    title: "",
    date: defaultDate || localDateISO(),
    time: "",
    type: "Post feed",
    status: "para_comecar",
    owner: "",
    campaign: "",
    caption: "",
    notes: "",
    updated_by: defaultUserName || "",
    cover_url: "" as string,
    drive_links: [] as DriveLink[],
    completed: false,
    platforms: [] as string[],
    birthday_user_ids: [] as string[],
    script_id: null as string | null,
    priority: "normal" as OperationalPriority,
    is_blocked: false,
    blocked_reason: "",
    next_action: "",
    unblock_expected_at: "",
  });
  const [blockedReasonError, setBlockedReasonError] = useState<string | null>(null);
  const [autoFocusReason, setAutoFocusReason] = useState(false);
  const [profiles, setProfiles] = useState<PostDialogProfile[]>([]);
  const [saving, setSaving] = useState(false);
  const GCAL_PREF_KEY = "postdialog:syncGoogleCalendar";
  const [syncToGoogle, setSyncToGoogle] = useState<boolean>(() => {
    try { return localStorage.getItem(GCAL_PREF_KEY) !== "0"; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem(GCAL_PREF_KEY, syncToGoogle ? "1" : "0"); } catch { /* noop */ }
  }, [syncToGoogle]);
  const [recurrence, setRecurrence] = useState<string>("none");
  const [recurrenceCount, setRecurrenceCount] = useState<number>(4);
  const [improving, setImproving] = useState(false);
  const [improvingTitle, setImprovingTitle] = useState(false);
  const [captionsDialogOpen, setCaptionsDialogOpen] = useState(false);
  const captionBackupRef = useRef<string | null>(null);
  const titleBackupRef = useRef<string | null>(null);

  // Áudio + transcrição — shell continua orquestrando append/backup da legenda.
  const handleTranscribed = useCallback((text: string) => {
    setForm((f) => ({ ...f, caption: f.caption ? `${f.caption}\n${text}` : text }));
  }, []);
  const {
    recording,
    transcribing,
    startRecording,
    stopRecording,
  } = usePostAudioTranscription({ onTranscribed: handleTranscribed });

  const improveCopy = async () => {
    const text = form.caption.trim();
    if (!text) { toast.error("Escreva algo primeiro pra IA refinar"); return; }
    setImproving(true);
    try {
      const { improved, error } = await improveText({
        text,
        tone: "natural",
        platform: form.platforms?.[0] ?? "",
      });
      if (error) {
        toast.error("Não consegui melhorar agora", { description: "Tente novamente em instantes." });
        return;
      }
      if (!improved || improved === text) { toast.info("O texto já está afiado ✨"); return; }
      captionBackupRef.current = text;
      setForm((f) => ({ ...f, caption: improved }));
      toast.success("Copy refinada pela IA", {
        description: "Prefere a versão original?",
        duration: 8000,
        action: {
          label: "Desfazer",
          onClick: () => {
            if (captionBackupRef.current != null) {
              setForm((f) => ({ ...f, caption: captionBackupRef.current! }));
              captionBackupRef.current = null;
            }
          },
        },
      });
    } finally {
      setImproving(false);
    }
  };

  const improveTitle = async () => {
    const text = form.title.trim();
    if (!text) { toast.error("Escreva um título primeiro"); return; }
    setImprovingTitle(true);
    try {
      const { improved, error } = await improveText({
        text,
        tone: "título curto, direto e chamativo para post de rede social",
        platform: form.platforms?.[0] ?? "",
      });
      if (error) {
        toast.error("Não consegui melhorar agora", { description: "Tente novamente em instantes." });
        return;
      }
      if (!improved || improved === text) { toast.info("O título já está afiado ✨"); return; }
      titleBackupRef.current = text;
      setForm((f) => ({ ...f, title: improved }));
      toast.success("Título refinado pela IA", {
        description: "Prefere o original?",
        duration: 8000,
        action: {
          label: "Desfazer",
          onClick: () => {
            if (titleBackupRef.current != null) {
              setForm((f) => ({ ...f, title: titleBackupRef.current! }));
              titleBackupRef.current = null;
            }
          },
        },
      });
    } finally {
      setImprovingTitle(false);
    }
  };



  useEffect(() => {
    if (!open) return;
    if (post) {
      setForm({
        title: post.title,
        date: post.date,
        time: post.time ? post.time.slice(0, 5) : "",
        type: post.type,
        status: post.status,
        owner: post.owner ?? "",
        campaign: post.campaign ?? "",
        caption: post.caption ?? "",
        notes: post.notes ?? "",
        updated_by: post.updated_by ?? defaultUserName ?? "",
        cover_url: post.cover_url ?? "",
        drive_links: getDriveLinks(post),
        completed: post.completed ?? false,
        platforms: post.platforms ?? [],
        birthday_user_ids: post.birthday_user_ids ?? [],
        script_id: post.script_id ?? null,
        priority: normalizePriority(post.priority),
        is_blocked: Boolean(post.is_blocked),
        blocked_reason: post.blocked_reason ?? "",
        next_action: post.next_action ?? "",
        unblock_expected_at: post.unblock_expected_at ?? "",
      });
    } else {
      // Try to restore draft
      let restored = false;
      try {
        const draft = loadPostDraft() as any;
        if (draft && hasMeaningfulDraft(draft)) {
          setForm({
            title: draft.title ?? "",
            date: draft.date || defaultDate || localDateISO(),
            time: draft.time ?? "",
            type: draft.type ?? "Post feed",
            status: draft.status ?? "para_comecar",
            owner: draft.owner ?? "",
            campaign: draft.campaign ?? "",
            caption: draft.caption ?? "",
            notes: draft.notes ?? "",
            updated_by: draft.updated_by || defaultUserName || "",
            cover_url: draft.cover_url ?? "",
            drive_links: Array.isArray(draft.drive_links) ? draft.drive_links : [],
            completed: false,
            platforms: Array.isArray(draft.platforms) ? draft.platforms : [],
            birthday_user_ids: Array.isArray(draft.birthday_user_ids) ? draft.birthday_user_ids : [],
            script_id: typeof draft.script_id === "string" ? draft.script_id : null,
            priority: normalizePriority(draft.priority),
            is_blocked: Boolean(draft.is_blocked),
            blocked_reason: typeof draft.blocked_reason === "string" ? draft.blocked_reason : "",
            next_action: typeof draft.next_action === "string" ? draft.next_action : "",
            unblock_expected_at: typeof draft.unblock_expected_at === "string" ? draft.unblock_expected_at : "",
          });
          restored = true;
          toast.info("Rascunho recuperado", { description: "Continuando de onde você parou." });
        }
      } catch { /* ignore */ }
      if (!restored) {
        setForm((f) => ({
          ...f,
          title: "",
          date: defaultDate || localDateISO(),
          time: "",
          type: "Post feed",
          status: "para_comecar",
          owner: "",
          campaign: "",
          caption: "",
          notes: "",
          updated_by: defaultUserName || "",
          cover_url: "",
          drive_links: [],
          completed: false,
          platforms: [],
          birthday_user_ids: [],
          script_id: null,
          priority: "normal" as OperationalPriority,
          is_blocked: false,
          blocked_reason: "",
          next_action: "",
          unblock_expected_at: "",
        }));
      }
    }
    setRecurrence("none");
    setRecurrenceCount(4);
  }, [post, defaultDate, defaultUserName, open]);

  // Auto-save draft for new posts only (debounced)
  useEffect(() => {
    if (!open || post) return;
    const isEmpty = !form.title && !form.caption && !form.notes && (form.drive_links?.length ?? 0) === 0 && (form.platforms?.length ?? 0) === 0;
    const t = setTimeout(() => {
      if (isEmpty) clearPostDraft();
      else savePostDraft(form);
    }, 600);
    return () => clearTimeout(t);
  }, [form, open, post]);

  const discardDraft = () => {
    clearPostDraft();
    setForm((f) => ({
      ...f,
      title: "",
      caption: "",
      notes: "",
      drive_links: [],
      platforms: [],
      cover_url: "",
      campaign: "",
      owner: "",
    }));
    toast.success("Rascunho descartado");
  };

  useEffect(() => {
    if (!open) return;
    supabase
      .from("profiles")
      .select("id, display_name, email, avatar_url")
      .eq("approved", true)
      .order("display_name", { ascending: true })
      .then(({ data }) => {
        if (data) setProfiles(data as any);
      });
  }, [open]);

  const teamNames = useMemo(() => teamOwnerNames(profiles.map((p) => p.display_name)), [profiles]);

  const handleUpload = useCallback(async (file: File) => {
    const url = await uploadCover(file);
    if (url) setForm((f) => ({ ...f, cover_url: url }));
  }, [uploadCover]);







  const handleSave = async () => {
    // --- validação de entrada -------------------------------------------
    if (!form.title.trim()) { toast.error("Informe um título"); return; }
    if (!form.updated_by.trim()) { toast.error("Informe o nome de quem está finalizando a postagem"); return; }
    const cleanLinks: DriveLink[] = cleanDriveLinks(form.drive_links);
    for (const l of cleanLinks) {
      if (!/^https?:\/\//i.test(l.url)) {
        toast.error(`O link "${l.label}" deve começar com http:// ou https://`);
        return;
      }
    }
    if (!post && !form.owner.trim()) {
      toast.error("Escolha quem é o responsável pela postagem");
      return;
    }
    // Validação de bloqueio (Onda 6.2)
    const blockError = validateBlockedState({
      is_blocked: form.is_blocked,
      blocked_reason: form.blocked_reason,
    });
    if (blockError) {
      setBlockedReasonError(blockError);
      toast.error(blockError);
      return;
    }
    setBlockedReasonError(null);

    setSaving(true);
    try {
      localStorage.setItem("zforces:lastUser", form.updated_by.trim());
    } catch { /* noop */ }

    // Concluir limpa o bloqueio automaticamente
    const blockedCleared = form.completed ? clearBlockedFields() : null;

    // --- montagem do payload --------------------------------------------
    const payload = {
      title: form.title,
      date: form.date,
      time: form.time ? form.time : null,
      type: form.type,
      status: form.status,
      owner: canonicalOwners(form.owner, teamNames) || null,
      campaign: form.campaign || null,
      caption: form.caption || null,
      notes: form.notes || null,
      updated_by: form.updated_by.trim(),
      cover_url: form.cover_url || null,
      drive_url: cleanLinks[0]?.url ?? null,
      drive_links: cleanLinks,
      completed: form.completed,
      completed_at: form.completed ? (post?.completed_at ?? new Date().toISOString()) : null,
      completed_by: form.completed ? (post?.completed_by ?? form.updated_by.trim()) : null,
      platforms: form.platforms,
      birthday_user_ids: form.type === "Aniversário integrante ZForce" ? form.birthday_user_ids : [],
      script_id: form.script_id,
      priority: form.priority,
      is_blocked: blockedCleared ? blockedCleared.is_blocked : form.is_blocked,
      blocked_reason: blockedCleared
        ? blockedCleared.blocked_reason
        : form.is_blocked
        ? form.blocked_reason.trim()
        : null,
      next_action: blockedCleared
        ? blockedCleared.next_action
        : form.is_blocked
        ? form.next_action.trim() || null
        : null,
      unblock_expected_at: blockedCleared
        ? blockedCleared.unblock_expected_at
        : form.is_blocked
        ? form.unblock_expected_at || null
        : null,
    };


    if (post) {
      // --- update ------------------------------------------------------
      const wasCompleted = post.completed;
      const prevStatus = post.status;
      const isCompletionTransition = prevStatus !== "finalizado" && form.status === "finalizado";
      const { data, error } = await supabase.from("posts").update(payload as never).eq("id", post.id).select().single();
      if (error) toast.error("Erro ao salvar");
      else {
        toast.success("Postagem atualizada");
        void isCompletionTransition;
        // calendário
        if (data && syncToGoogle) {
          await syncPostWithGoogleCalendar("upsert", data as Post);
        }
        // notificação de aprovação pendente
        if (data && prevStatus !== "Edição finalizada" && form.status === "Edição finalizada") {
          void sendApprovalPendingEmail(data as Post);
        }
        // podcast — confetti ao fechar a última etapa
        if (data && !wasCompleted && form.completed && post.podcast_id) {
          void celebratePodcastIfCompleted(post.podcast_id, post.id);
        }
      }
    } else {
      // --- insert ------------------------------------------------------
      const { data, error } = await supabase.from("posts").insert(payload as never).select().single();
      if (error) toast.error("Erro ao criar");
      else {
        toast.success("Postagem criada");
        if (data) {
          const p = data as Post;
          // Onda 7.1: XP de criação — cap diário e idempotência ficam no banco.
          const { data: xpRes } = await supabase.rpc("award_post_creation_xp" as never, { _post_id: p.id } as never);
          const r = xpRes as { awarded?: boolean; personal_xp?: number; cap_reached?: boolean } | null;
          if (r?.awarded) toast.success(`+${r.personal_xp ?? 10} XP — Postagem criada`);
          if (syncToGoogle) await syncPostWithGoogleCalendar("upsert", p);
          notifyNewPostByEmail(p);
          const { data: userRes } = await supabase.auth.getUser();
          notifyNewPost({ postId: p.id, title: p.title, date: p.date, time: p.time, excludeUserId: userRes.user?.id });
        }
        // --- recorrência --------------------------------------------
        if (recurrence !== "none" && recurrenceCount > 0) {
          const stepDays = computeRecurrenceStepDays(recurrence);
          if (stepDays > 0) {
            const dates = buildRecurrenceDates(form.date, stepDays, recurrenceCount);
            const copies = dates.map((date) => ({
              ...payload,
              date,
              completed: false,
              completed_at: null,
              completed_by: null,
              // Onda 7.1: recorrências geradas pelo sistema não pagam XP de criação.
              is_system_generated: true,
            }));
            const { data: rec, error: recErr } = await supabase.from("posts").insert(copies as never).select();
            if (recErr) toast.error("Erro ao criar recorrências");
            else {
              toast.success(`${rec?.length ?? copies.length} cópias recorrentes criadas`);
              if (rec && syncToGoogle) for (const r of rec) syncPostWithGoogleCalendar("upsert", r as Post).catch((e) => log.warn("gcal upsert failed", e));
            }
          }
        }
      }
    }
    setSaving(false);
    // --- limpeza de rascunho + fechar modal ------------------------------
    if (!post) clearPostDraft();
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!post) return;
    const snapshot = post;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) { toast.error("Erro ao excluir"); return; }
    // Fire-and-forget: sync + report do lado remoto
    void syncPostWithGoogleCalendar("delete", snapshot);
    // Report de exclusão é adiado até o desfazer expirar
    let undone = false;
    toast.success("Postagem excluída", {
      description: "Você tem 6 segundos para desfazer.",
      duration: 6000,
      action: {
        label: "Desfazer",
        onClick: async () => {
          undone = true;
          // Reinsere preservando o id original para manter histórico/referências
          const { id, created_at, updated_at, ...rest } = snapshot as any;
          const { data, error: reErr } = await supabase
            .from("posts")
            .insert({ id, ...rest } as never)
            .select()
            .single();
          if (reErr) { toast.error("Não foi possível desfazer"); return; }
          toast.success("Postagem restaurada");
          if (data) void syncPostWithGoogleCalendar("upsert", data as Post);
        },
      },
    });
    // Só envia o e-mail de exclusão se ninguém desfizer no tempo
    setTimeout(() => { if (!undone) sendDeletionReportEmail(snapshot); }, 6500);
    onOpenChange(false);
  };

  // ---- Handlers estáveis para as seções extraídas (Onda 2.1) ------------
  const handleTitleChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, title: v })),
    [],
  );
  const handleDateChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, date: v })),
    [],
  );
  const handleTimeChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, time: v })),
    [],
  );
  const handleTypeChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, type: v })),
    [],
  );
  const handleStatusChange = useCallback(
    // "Finalizado" e "Deu tudo certo" andam juntos.
    (v: string) =>
      setForm((f) => ({
        ...f,
        status: v,
        completed: v === "finalizado" ? true : f.status === "finalizado" ? false : f.completed,
      })),
    [],
  );
  const handleCancel = useCallback(() => onOpenChange(false), [onOpenChange]);

  // ---- Handlers estáveis para as seções da Onda 2.2 ---------------------
  const handleSubmitterChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, updated_by: v })),
    [],
  );
  const handleOwnerChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, owner: v })),
    [],
  );
  const handleCampaignChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, campaign: v })),
    [],
  );
  const handlePlatformToggle = useCallback(
    (value: string) =>
      setForm((f) => ({
        ...f,
        platforms: f.platforms.includes(value)
          ? f.platforms.filter((x) => x !== value)
          : [...f.platforms, value],
      })),
    [],
  );
  const handleBirthdayIdsChange = useCallback(
    (ids: string[]) => setForm((f) => ({ ...f, birthday_user_ids: ids })),
    [],
  );
  const handleRecurrenceChange = useCallback(
    (v: string) => setRecurrence(v),
    [],
  );
  const handleRecurrenceCountChange = useCallback(
    (v: number) => setRecurrenceCount(v),
    [],
  );
  const handleCompletionChange = useCallback(
    (v: boolean) =>
      setForm((f) => ({
        ...f,
        completed: v,
        status: v ? "finalizado" : f.status === "finalizado" ? "programado" : f.status,
      })),
    [],
  );

  // ---- Onda 6.2 — prioridade e bloqueio ---------------------------------
  const handlePriorityChange = useCallback(
    (v: OperationalPriority) => setForm((f) => ({ ...f, priority: v })),
    [],
  );
  const handleBlockedChange = useCallback((v: boolean) => {
    setAutoFocusReason(v);
    setForm((f) =>
      v
        ? { ...f, is_blocked: true }
        : {
            ...f,
            is_blocked: false,
            blocked_reason: "",
            next_action: "",
            unblock_expected_at: "",
          },
    );
    if (!v) setBlockedReasonError(null);
  }, []);
  const handleBlockedReasonChange = useCallback((v: string) => {
    setForm((f) => ({ ...f, blocked_reason: v }));
    if (v.trim().length > 0) setBlockedReasonError(null);
  }, []);
  const handleNextActionChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, next_action: v })),
    [],
  );
  const handleUnblockAtChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, unblock_expected_at: v })),
    [],
  );




  // ---- Handlers estáveis para as seções da Onda 2.3 ---------------------
  const handleCaptionChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, caption: v })),
    [],
  );
  const handleNotesChange = useCallback(
    (v: string) => setForm((f) => ({ ...f, notes: v })),
    [],
  );
  const handleCoverRemove = useCallback(
    () => setForm((f) => ({ ...f, cover_url: "" })),
    [],
  );
  const handleOpenPlatformCaptions = useCallback(
    () => setCaptionsDialogOpen(true),
    [],
  );
  const handleScriptChange = useCallback(
    (id: string | null) => setForm((f) => ({ ...f, script_id: id })),
    [],
  );
  const handleScriptCopyToCaption = useCallback((text: string) => {
    setForm((f) => {
      captionBackupRef.current = f.caption;
      return { ...f, caption: f.caption ? `${f.caption}\n\n${text}` : text };
    });
  }, []);
  const handlePlatformCaptionsUseAsMain = useCallback((text: string) => {
    setForm((f) => {
      captionBackupRef.current = f.caption;
      return { ...f, caption: text };
    });
  }, []);
  const handleDriveLinkAdd = useCallback(() => {
    setForm((f) => {
      const label = getNextDriveLinkLabel(f.drive_links.length);
      return { ...f, drive_links: [...f.drive_links, { label, url: "" }] };
    });
  }, []);
  const handleDriveLinkUpdate = useCallback(
    (index: number, patch: Partial<DriveLink>) =>
      setForm((f) => {
        const next = f.drive_links.map((l, i) => (i === index ? { ...l, ...patch } : l));
        return { ...f, drive_links: next };
      }),
    [],
  );
  const handleDriveLinkRemove = useCallback(
    (index: number) =>
      setForm((f) => ({ ...f, drive_links: f.drive_links.filter((_, i) => i !== index) })),
    [],
  );

  const handleSyncToGoogleChange = useCallback(
    (v: boolean) => setSyncToGoogle(v),
    [],
  );

  const hasDraftContent = Boolean(form.title || form.caption || form.notes);
  const canOpenPlatformCaptions =
    form.platforms.length > 0 && Boolean(form.title.trim() || form.caption.trim());
  const platformCaptionsTitle =
    form.platforms.length === 0
      ? "Selecione uma plataforma primeiro"
      : "Gera uma legenda adaptada pra cada rede selecionada";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <PostDialogHeader isEdit={Boolean(post)} />

        <Tabs defaultValue="dados">
          <TabsList className={post ? "grid w-full grid-cols-2" : "hidden"}>
            <TabsTrigger value="dados">Dados</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="dados" className="mt-4">
            <div className="grid gap-4">

              <PostSubmitterSection
                value={form.updated_by}
                onChange={handleSubmitterChange}
                autoFocus={!post}
              />

              <PostBasicInfoSection
                title={form.title}
                onTitleChange={handleTitleChange}
                onImproveTitle={improveTitle}
                improvingTitle={improvingTitle}
              />

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <PostSchedulingSection
                  date={form.date}
                  time={form.time}
                  type={form.type}
                  onDateChange={handleDateChange}
                  onTimeChange={handleTimeChange}
                  onTypeChange={handleTypeChange}
                />
              </div>
              <PostStatusSection status={form.status} onChange={handleStatusChange} />
              {post && <TobiasReelTrial key={post.id} post={post} changed={
                form.title !== post.title || form.type !== post.type || form.status !== post.status ||
                form.date !== post.date || form.time !== (post.time?.slice(0,5) ?? "") ||
                form.caption !== (post.caption ?? "") || form.cover_url !== (post.cover_url ?? "") ||
                form.is_blocked !== Boolean(post.is_blocked) ||
                JSON.stringify(form.platforms) !== JSON.stringify(post.platforms ?? []) ||
                JSON.stringify(form.drive_links) !== JSON.stringify(getDriveLinks(post))
              } />}


              {form.type === "Aniversário integrante ZForce" && (
                <BirthdayIntegrantesPicker
                  profiles={profiles}
                  selectedIds={form.birthday_user_ids}
                  onChange={handleBirthdayIdsChange}
                />
              )}



              <PostPlatformsSection
                platforms={form.platforms}
                onToggle={handlePlatformToggle}
              />


              <PostResponsibilitiesSection
                owner={form.owner}
                campaign={form.campaign}
                team={teamNames}
                required={!post}
                onOwnerChange={handleOwnerChange}
                onCampaignChange={handleCampaignChange}
              />

              <PostOperationalSection
                priority={form.priority}
                isBlocked={form.is_blocked}
                blockedReason={form.blocked_reason}
                nextAction={form.next_action}
                unblockExpectedAt={form.unblock_expected_at}
                onPriorityChange={handlePriorityChange}
                onBlockedChange={handleBlockedChange}
                onBlockedReasonChange={handleBlockedReasonChange}
                onNextActionChange={handleNextActionChange}
                onUnblockAtChange={handleUnblockAtChange}
                reasonError={blockedReasonError}
                autoFocusReason={autoFocusReason}
              />

              {post ? (
                <>
                  <OperationalChecklist postId={post.id} />
                  <OperationalTimeline postId={post.id} />
                </>
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Salve o post para adicionar etapas ao checklist e comentários.
                </div>
              )}

              <PostCoverSection
                coverUrl={form.cover_url}
                uploading={uploading}
                onFileSelected={handleUpload}
                onRemove={handleCoverRemove}
              />

              <PostDriveLinksSection
                driveLinks={form.drive_links}
                onAdd={handleDriveLinkAdd}
                onUpdate={handleDriveLinkUpdate}
                onRemove={handleDriveLinkRemove}
              />

              <ScriptPicker
                scriptId={form.script_id}
                onChange={handleScriptChange}
                onCopyToCaption={handleScriptCopyToCaption}
              />

              <PostContentSection
                caption={form.caption}
                notes={form.notes}
                onCaptionChange={handleCaptionChange}
                onNotesChange={handleNotesChange}
                improving={improving}
                onImproveCopy={improveCopy}
                canOpenPlatformCaptions={canOpenPlatformCaptions}
                platformCaptionsTitle={platformCaptionsTitle}
                onOpenPlatformCaptions={handleOpenPlatformCaptions}
                recording={recording}
                transcribing={transcribing}
                onStartRecording={startRecording}
                onStopRecording={stopRecording}
              />

              {!post && (
                <PostRecurrenceSection
                  recurrence={recurrence}
                  recurrenceCount={recurrenceCount}
                  onRecurrenceChange={handleRecurrenceChange}
                  onRecurrenceCountChange={handleRecurrenceCountChange}
                />
              )}

              <PostCompletionToggle
                completed={form.completed}
                onChange={handleCompletionChange}
                completedAt={post?.completed_at ?? null}
                completedBy={post?.completed_by ?? null}
              />
            </div>
          </TabsContent>

          {post && (
            <TabsContent value="historico" className="mt-4">
              <PostHistorySection postId={post.id} />
            </TabsContent>
          )}
        </Tabs>

        <PostGoogleCalendarSection
          enabled={syncToGoogle}
          onChange={handleSyncToGoogleChange}
        />


        <PostDialogFooter
          isEdit={Boolean(post)}
          saving={saving}
          canSave={form.updated_by.trim().length > 0}
          showDiscardDraft={hasDraftContent}
          onCancel={handleCancel}
          onSave={handleSave}
          onDelete={handleDelete}
          onDiscardDraft={discardDraft}
        />
      </DialogContent>

      <PlatformCaptionsDialog
        open={captionsDialogOpen}
        onOpenChange={setCaptionsDialogOpen}
        title={form.title}
        caption={form.caption}
        notes={form.notes}
        type={form.type}
        platforms={form.platforms}
        onUseAsMain={handlePlatformCaptionsUseAsMain}
      />
    </Dialog>
  );
}
