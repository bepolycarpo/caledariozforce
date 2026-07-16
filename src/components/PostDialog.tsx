import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { POST_TYPES, POST_STATUSES, getDriveLinks, type Post, type DriveLink } from "@/lib/posts";
import { toast } from "sonner";
import { notifyNewPost } from "@/lib/push";
import { Trash2, Upload, X, CheckCircle2, Mic, Square, Loader2, Plus, Link2, Cake, Search, Sparkles } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { PostHistory } from "./PostHistory";
import { PLATFORMS } from "@/lib/platforms";
import { DateQuickShortcuts } from "@/components/DateQuickShortcuts";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { celebratePodcastIfCompleted } from "@/lib/celebrate";
import { PlatformCaptionsDialog } from "./PlatformCaptionsDialog";
import { ScriptPicker } from "./ScriptPicker";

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
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    date: defaultDate || new Date().toISOString().slice(0, 10),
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
  });
  const [profiles, setProfiles] = useState<Array<{ id: string; display_name: string | null; email: string; avatar_url: string | null }>>([]);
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
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [improving, setImproving] = useState(false);
  const [improvingTitle, setImprovingTitle] = useState(false);
  const [captionsDialogOpen, setCaptionsDialogOpen] = useState(false);
  const captionBackupRef = useRef<string | null>(null);
  const titleBackupRef = useRef<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);

  const improveCopy = async () => {
    const text = form.caption.trim();
    if (!text) { toast.error("Escreva algo primeiro pra IA refinar"); return; }
    setImproving(true);
    try {
      const { data, error } = await supabase.functions.invoke("improve-copy", {
        body: { text, tone: "natural", platform: form.platforms?.[0] ?? "" },
      });
      if (error) {
        const details = (error as any)?.context ? await (error as any).context.text().catch(() => "") : "";
        console.error("improve-copy failed:", details || error.message);
        toast.error("Não consegui melhorar agora", { description: "Tente novamente em instantes." });
        return;
      }
      const improved = (data as { improved?: string })?.improved?.trim();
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
      const { data, error } = await supabase.functions.invoke("improve-copy", {
        body: { text, tone: "título curto, direto e chamativo para post de rede social", platform: form.platforms?.[0] ?? "" },
      });
      if (error) {
        toast.error("Não consegui melhorar agora", { description: "Tente novamente em instantes." });
        return;
      }
      const improved = (data as { improved?: string })?.improved?.trim();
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


  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size < 2048) { toast.error("Gravação muito curta"); return; }
        setTranscribing(true);
        try {
          const fd = new FormData();
          const ext = mime === "audio/webm" ? "webm" : "mp4";
          fd.append("file", blob, `recording.${ext}`);
          const { data, error } = await supabase.functions.invoke("voice-to-post", { body: fd });
          if (error) throw error;
          const text = (data as { text?: string })?.text?.trim();
          if (text) {
            setForm((f) => ({ ...f, caption: f.caption ? `${f.caption}\n${text}` : text }));
            toast.success("Transcrição adicionada");
          } else {
            toast.error("Não foi possível transcrever");
          }
        } catch (e) {
          console.error(e);
          toast.error("Falha ao transcrever áudio");
        } finally {
          setTranscribing(false);
        }
      };
      rec.start();
      mediaRecorderRef.current = rec;
      setRecording(true);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível acessar o microfone");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const DRAFT_KEY = "zforces:post-draft";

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
      });
    } else {
      // Try to restore draft
      let restored = false;
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft && typeof draft === "object" && (draft.title || draft.caption || draft.notes || (draft.drive_links?.length ?? 0) > 0 || (draft.platforms?.length ?? 0) > 0)) {
            setForm({
              title: draft.title ?? "",
              date: draft.date || defaultDate || new Date().toISOString().slice(0, 10),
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
            });
            restored = true;
            toast.info("Rascunho recuperado", { description: "Continuando de onde você parou." });
          }
        }
      } catch { /* ignore */ }
      if (!restored) {
        setForm((f) => ({
          ...f,
          title: "",
          date: defaultDate || new Date().toISOString().slice(0, 10),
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
      try {
        if (isEmpty) {
          localStorage.removeItem(DRAFT_KEY);
        } else {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
        }
      } catch { /* ignore */ }
    }, 600);
    return () => clearTimeout(t);
  }, [form, open, post]);

  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* noop */ }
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

  const syncCalendar = async (action: "upsert" | "delete", record: Post) => {
    try {
      const { error } = await supabase.functions.invoke("sync-google-calendar", { body: { action, post: record } });
      if (error) toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
    } catch {
      toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
    }
  };

  const notifyByEmail = async (record: Post) => {
    const { data: rows, error } = await supabase
      .from("notification_recipients")
      .select("email,active,notify_new_post")
      .eq("active", true)
      .eq("notify_new_post", true);
    if (error) {
      console.warn("recipients fetch failed", error);
      return;
    }
    const recipients = (rows ?? []).map((r) => r.email).filter(Boolean);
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
          .catch((e) => console.warn("email send failed", to, e))
      )
    );
  };

  const sendApprovalPending = async (record: Post) => {
    const { data: rows, error } = await supabase
      .from("notification_recipients")
      .select("email,active,notify_approval_pending")
      .eq("active", true)
      .eq("notify_approval_pending", true);
    if (error) { console.warn("recipients fetch failed", error); return; }
    const recipients = (rows ?? []).map((r) => r.email).filter(Boolean);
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
          .catch((e) => console.warn("email send failed", to, e))
      )
    );
  };

  const sendDeletionReport = async (record: Post) => {
    const { data: rows, error } = await supabase
      .from("notification_recipients")
      .select("email,active,notify_deletion")
      .eq("active", true)
      .eq("notify_deletion", true);
    if (error) {
      console.warn("recipients fetch failed", error);
      return;
    }
    const recipients = (rows ?? []).map((r) => r.email).filter(Boolean);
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
          .catch((e) => console.warn("email send failed", to, e))
      )
    );
  };

  const handleUpload = async (file: File) => {
    if (!file) return;
    const MAX_MB = 200;
    if (file.size > MAX_MB * 1024 * 1024) { toast.error(`Arquivo maior que ${MAX_MB}MB`); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("post-covers").upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
      // bucket is private; getPublicUrl path may 401. Try signed instead.
      let url = data.publicUrl;
      const probe = await fetch(url, { method: "HEAD" }).catch(() => null);
      if (!probe || !probe.ok) {
        const { data: signed } = await supabase.storage.from("post-covers").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
        if (signed?.signedUrl) url = signed.signedUrl;
      }
      setForm((f) => ({ ...f, cover_url: url }));
      toast.success("Imagem enviada");
    } catch (e) {
      console.error(e);
      toast.error("Falha ao enviar imagem");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };





  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Informe um título"); return; }
    if (!form.updated_by.trim()) { toast.error("Informe o nome de quem está finalizando a postagem"); return; }
    const cleanLinks: DriveLink[] = form.drive_links
      .map((l) => ({ label: (l.label || "").trim() || "Link", url: (l.url || "").trim() }))
      .filter((l) => l.url.length > 0);
    for (const l of cleanLinks) {
      if (!/^https?:\/\//i.test(l.url)) {
        toast.error(`O link "${l.label}" deve começar com http:// ou https://`);
        return;
      }
    }
    setSaving(true);
    try {
      localStorage.setItem("zforces:lastUser", form.updated_by.trim());
    } catch { /* noop */ }
    const payload = {
      title: form.title,
      date: form.date,
      time: form.time ? form.time : null,
      type: form.type,
      status: form.status,
      owner: form.owner || null,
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
    };
    if (post) {
      const wasCompleted = post.completed;
      const prevStatus = post.status;
      const { data, error } = await supabase.from("posts").update(payload as never).eq("id", post.id).select().single();
      if (error) toast.error("Erro ao salvar");
      else {
        toast.success("Postagem atualizada");
        if (data && syncToGoogle) {
          await syncCalendar("upsert", data as Post);
        }
        // Alerta de aprovação pendente: disparado quando status muda para "Edição finalizada"
        if (data && prevStatus !== "Edição finalizada" && form.status === "Edição finalizada") {
          void sendApprovalPending(data as Post);
        }
        // Confetti quando fecha a última etapa do podcast
        if (data && !wasCompleted && form.completed && post.podcast_id) {
          void celebratePodcastIfCompleted(post.podcast_id, post.id);
        }
      }
    } else {
      const { data, error } = await supabase.from("posts").insert(payload as never).select().single();
      if (error) toast.error("Erro ao criar");
      else {
        toast.success("Postagem criada");
        if (data) {
          if (syncToGoogle) await syncCalendar("upsert", data as Post);
          notifyByEmail(data as Post);
          const p = data as Post;
          const { data: userRes } = await supabase.auth.getUser();
          notifyNewPost({ postId: p.id, title: p.title, date: p.date, time: p.time, excludeUserId: userRes.user?.id });
        }
        // Recorrência: criar cópias em datas futuras
        if (recurrence !== "none" && recurrenceCount > 0) {
          const stepDays = recurrence === "daily" ? 1
            : recurrence === "every2" ? 2
            : recurrence === "weekly" ? 7
            : recurrence === "biweekly" ? 14
            : recurrence === "monthly" ? 30
            : 0;
          if (stepDays > 0) {
            const base = new Date(`${form.date}T00:00:00`);
            const copies = [];
            for (let i = 1; i <= recurrenceCount; i++) {
              const d = new Date(base);
              d.setDate(d.getDate() + stepDays * i);
              copies.push({ ...payload, date: d.toISOString().slice(0, 10), completed: false, completed_at: null, completed_by: null });
            }
            const { data: rec, error: recErr } = await supabase.from("posts").insert(copies as never).select();
            if (recErr) toast.error("Erro ao criar recorrências");
            else {
              toast.success(`${rec?.length ?? copies.length} cópias recorrentes criadas`);
              if (rec && syncToGoogle) for (const r of rec) syncCalendar("upsert", r as Post).catch(() => {});
            }
          }
        }
      }
    }
    setSaving(false);
    // Clear draft on successful save of a new post
    if (!post) {
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* noop */ }
    }
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!post) return;
    const snapshot = post;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) { toast.error("Erro ao excluir"); return; }
    // Fire-and-forget: sync + report do lado remoto
    void syncCalendar("delete", snapshot);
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
          if (data) void syncCalendar("upsert", data as Post);
        },
      },
    });
    // Só envia o e-mail de exclusão se ninguém desfizer no tempo
    setTimeout(() => { if (!undone) sendDeletionReport(snapshot); }, 6500);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{post ? "Editar postagem" : "Nova postagem"}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="dados">
          <TabsList className={post ? "grid w-full grid-cols-2" : "hidden"}>
            <TabsTrigger value="dados">Dados</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="dados" className="mt-4">
            <div className="grid gap-4">

              <div className="grid gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
                <Label className="text-sm font-semibold">
                  Quem está fazendo esta postagem? <span className="text-destructive">*</span>
                </Label>
                <Input
                  required
                  autoFocus={!post}
                  value={form.updated_by}
                  onChange={(e) => setForm({ ...form, updated_by: e.target.value })}
                  placeholder="Digite seu nome (obrigatório)"
                />
              </div>

              <div className="grid gap-2">
                <Label>Título</Label>
                <div className="flex gap-2">
                  <Input
                    className="flex-1"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Reels sobre tendências"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={improveTitle}
                    disabled={improvingTitle || !form.title.trim()}
                    title="Melhorar título com IA"
                    aria-label="Melhorar título com IA"
                  >
                    {improvingTitle ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary" />}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="grid gap-2">
                  <Label>Data</Label>
                  <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  <DateQuickShortcuts value={form.date} onChange={(d) => setForm({ ...form, date: d })} />
                </div>
                <div className="grid gap-2">
                  <Label>Hora</Label>
                  <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Tipo</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {POST_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.value}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.type === "Aniversário integrante ZForce" && (
                <BirthdayIntegrantesPicker
                  profiles={profiles}
                  selectedIds={form.birthday_user_ids}
                  onChange={(ids) => setForm({ ...form, birthday_user_ids: ids })}
                />
              )}



              <div className="grid gap-2">
                <Label>Onde vai ser postado? <span className="text-muted-foreground text-xs font-normal">(selecione um ou vários)</span></Label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORMS.map((p) => {
                    const active = form.platforms.includes(p.value);
                    const Icon = p.icon;
                    return (
                      <button
                        type="button"
                        key={p.value}
                        aria-pressed={active}
                        onClick={() =>
                          setForm({
                            ...form,
                            platforms: active
                              ? form.platforms.filter((x) => x !== p.value)
                              : [...form.platforms, p.value],
                          })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium border transition ${
                          active
                            ? "text-white border-transparent shadow-sm"
                            : "bg-background text-foreground border-border hover:bg-muted"
                        }`}
                        style={active ? { backgroundColor: p.color } : undefined}
                      >
                        <Icon className="h-4 w-4" />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Responsável</Label>
                  <Input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="Nome" />
                </div>
                <div className="grid gap-2">
                  <Label>Campanha</Label>
                  <Input value={form.campaign} onChange={(e) => setForm({ ...form, campaign: e.target.value })} placeholder="Nome da campanha" />
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Imagem / referência</Label>
                <div className="flex items-center gap-3">
              {form.cover_url ? (
                <div className="relative">
                  <img src={form.cover_url} alt="capa" className="h-32 w-32 rounded-md border object-cover" />
                  <button
                    type="button"
                    aria-label="Remover imagem"
                    onClick={() => setForm({ ...form, cover_url: "" })}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full h-5 w-5 flex items-center justify-center"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="h-32 w-32 rounded-md border border-dashed flex items-center justify-center text-muted-foreground text-xs">Sem imagem</div>
              )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }}
                  />
                  <Button type="button" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                    <Upload className="h-4 w-4 mr-2" />
                    {uploading ? "Enviando…" : "Enviar imagem"}
                  </Button>
                </div>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5"><Link2 className="h-4 w-4" /> Links do Drive / referências</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm({
                        ...form,
                        drive_links: [
                          ...form.drive_links,
                          { label: form.drive_links.length === 0 ? "Capa" : form.drive_links.length === 1 ? "Vídeo" : form.drive_links.length === 2 ? "Descrição" : "Link", url: "" },
                        ],
                      })
                    }
                    className="h-8"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar link
                  </Button>
                </div>
                {form.drive_links.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Nenhum link. Adicione um ou mais (ex.: Capa, Vídeo, Descrição) apontando para Google Drive ou qualquer URL.
                  </p>
                )}
                <div className="space-y-2">
                  {form.drive_links.map((link, idx) => {
                    const valid = /^https?:\/\//i.test(link.url);
                    return (
                      <div key={idx} className="flex gap-2 items-start">
                        <Input
                          className="w-32 shrink-0"
                          placeholder="Rótulo"
                          value={link.label}
                          onChange={(e) => {
                            const next = [...form.drive_links];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setForm({ ...form, drive_links: next });
                          }}
                        />
                        <Input
                          type="url"
                          inputMode="url"
                          placeholder="https://drive.google.com/..."
                          value={link.url}
                          onChange={(e) => {
                            const next = [...form.drive_links];
                            next[idx] = { ...next[idx], url: e.target.value };
                            setForm({ ...form, drive_links: next });
                          }}
                        />
                        {valid && (
                          <Button type="button" variant="outline" size="icon" asChild aria-label={`Abrir ${link.label}`}>
                            <a href={link.url} target="_blank" rel="noopener noreferrer">
                              <Link2 className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remover link"
                          onClick={() => setForm({ ...form, drive_links: form.drive_links.filter((_, i) => i !== idx) })}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <ScriptPicker
                scriptId={form.script_id}
                onChange={(id) => setForm({ ...form, script_id: id })}
                onCopyToCaption={(text) => {
                  captionBackupRef.current = form.caption;
                  setForm((f) => ({ ...f, caption: f.caption ? `${f.caption}\n\n${text}` : text }));
                }}
              />


              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Legenda / ideia central</Label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={improveCopy}
                      disabled={improving || !form.caption.trim()}
                      className="h-8"
                      title="Refina o texto com IA (Gemini Flash Lite — gasto mínimo)"
                    >
                      {improving ? (
                        <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Melhorando…</>
                      ) : (
                        <><Sparkles className="h-3.5 w-3.5 mr-1.5" /> Melhorar copy</>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setCaptionsDialogOpen(true)}
                      disabled={form.platforms.length === 0 || (!form.title.trim() && !form.caption.trim())}
                      className="h-8"
                      title={
                        form.platforms.length === 0
                          ? "Selecione uma plataforma primeiro"
                          : "Gera uma legenda adaptada pra cada rede selecionada"
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
                      Por plataforma
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={recording ? "destructive" : "outline"}
                      onClick={recording ? stopRecording : startRecording}
                      disabled={transcribing}
                      className="h-8"
                    >
                      {transcribing ? (
                        <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Transcrevendo…</>
                      ) : recording ? (
                        <><Square className="h-3.5 w-3.5 mr-1.5" /> Parar</>
                      ) : (
                        <><Mic className="h-3.5 w-3.5 mr-1.5" /> Ditar</>
                      )}
                    </Button>
                  </div>
                </div>
                <Textarea rows={3} value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Observações</Label>
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>

              {!post && (
                <div className="grid gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <Label className="text-sm font-semibold">Repetir postagem (recorrência)</Label>
                  <p className="text-xs text-muted-foreground -mt-1">
                    Cria cópias idênticas em datas futuras a partir da data acima. Cada cópia pode ser editada individualmente depois.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs">Frequência</Label>
                      <Select value={recurrence} onValueChange={setRecurrence}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Não repetir</SelectItem>
                          <SelectItem value="daily">Todos os dias</SelectItem>
                          <SelectItem value="every2">A cada 2 dias</SelectItem>
                          <SelectItem value="weekly">Toda semana (7 dias)</SelectItem>
                          <SelectItem value="biweekly">A cada 15 dias</SelectItem>
                          <SelectItem value="monthly">Todo mês (30 dias)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs">Quantas repetições?</Label>
                      <Input
                        type="number"
                        min={1}
                        max={60}
                        value={recurrenceCount}
                        disabled={recurrence === "none"}
                        onChange={(e) => setRecurrenceCount(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                      />
                    </div>
                  </div>
                  {recurrence !== "none" && (
                    <p className="text-xs text-primary font-medium">
                      Serão criadas 1 postagem original + {recurrenceCount} cópias ({recurrenceCount + 1} no total).
                    </p>
                  )}
                </div>
              )}

              <label
                htmlFor="post-completed"
                className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                  form.completed
                    ? "border-success/60 bg-success/10"
                    : "border-border hover:bg-muted/50"
                }`}
              >
                <Checkbox
                  id="post-completed"
                  checked={form.completed}
                  onCheckedChange={(v) => setForm({ ...form, completed: v === true })}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-success" />
                    Deu tudo certo
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Marque após a publicação para confirmar que o post foi ao ar no dia/hora previstos.
                    {post?.completed_at && form.completed && (
                      <> Confirmado por <strong>{post.completed_by ?? "—"}</strong> em {new Date(post.completed_at).toLocaleString("pt-BR")}.</>
                    )}
                  </p>
                </div>
              </label>
            </div>
          </TabsContent>

          {post && (
            <TabsContent value="historico" className="mt-4">
              <PostHistory postId={post.id} />
            </TabsContent>
          )}
        </Tabs>

        <div className="mt-2 flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2">
          <Checkbox
            id="sync-google-calendar"
            checked={syncToGoogle}
            onCheckedChange={(v) => setSyncToGoogle(v === true)}
          />
          <Label htmlFor="sync-google-calendar" className="text-xs text-muted-foreground cursor-pointer select-none">
            Enviar também para o Google Calendário ao salvar
          </Label>
        </div>


        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          {post && (
            <ConfirmDeleteButton
              className="sm:mr-auto"
              triggerAriaLabel="Excluir postagem"
              title="Excluir esta postagem?"
              description="Esta ação não pode ser desfeita. A postagem sairá do calendário imediatamente."
              onConfirm={handleDelete}
            />
          )}
          {!post && (form.title || form.caption || form.notes) && (
            <Button variant="ghost" onClick={discardDraft} className="sm:mr-auto text-muted-foreground hover:text-destructive" aria-label="Descartar rascunho">
              <Trash2 className="h-4 w-4 mr-2" /> Descartar rascunho
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.updated_by.trim()}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>

      <PlatformCaptionsDialog
        open={captionsDialogOpen}
        onOpenChange={setCaptionsDialogOpen}
        title={form.title}
        caption={form.caption}
        notes={form.notes}
        type={form.type}
        platforms={form.platforms}
        onUseAsMain={(text) => {
          captionBackupRef.current = form.caption;
          setForm((f) => ({ ...f, caption: text }));
        }}
      />
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Seletor de integrantes ZForce para postagens de aniversário          */
/* ------------------------------------------------------------------ */
function BirthdayIntegrantesPicker({
  profiles,
  selectedIds,
  onChange,
}: {
  profiles: Array<{ id: string; display_name: string | null; email: string; avatar_url: string | null }>;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? profiles.filter((p) => `${p.display_name ?? ""} ${p.email}`.toLowerCase().includes(q))
    : profiles;
  const selected = profiles.filter((p) => selectedIds.includes(p.id));
  const toggle = (id: string) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };
  const initials = (p: { display_name: string | null; email: string }) =>
    (p.display_name || p.email).split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

  return (
    <div className="rounded-lg border border-pink-500/30 bg-pink-500/5 p-3 space-y-3">
      <div className="flex items-start gap-2">
        <div className="h-8 w-8 rounded-lg bg-pink-500/15 flex items-center justify-center shrink-0">
          <Cake className="h-4 w-4 text-pink-600 dark:text-pink-400" />
        </div>
        <div className="flex-1 min-w-0">
          <Label className="text-sm font-semibold">Integrantes aniversariantes</Label>
          <p className="text-xs text-muted-foreground mt-0.5">
            Vincule os integrantes da ZForce que estão fazendo aniversário nesta postagem.
          </p>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((p) => (
            <Badge key={p.id} variant="secondary" className="gap-1.5 pl-1 pr-1.5 py-0.5">
              <span className="h-5 w-5 rounded-full bg-pink-500/20 text-pink-700 dark:text-pink-300 text-[10px] font-semibold flex items-center justify-center overflow-hidden">
                {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(p)}
              </span>
              <span className="text-[11px]">{p.display_name || p.email}</span>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remover"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar integrante…"
          className="h-8 pl-7 text-sm"
        />
      </div>

      <div className="max-h-52 overflow-y-auto rounded-md border bg-background divide-y">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            {profiles.length === 0 ? "Nenhum integrante cadastrado." : "Nenhum resultado."}
          </p>
        ) : (
          filtered.map((p) => {
            const checked = selectedIds.includes(p.id);
            return (
              <label
                key={p.id}
                className="flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer hover:bg-muted/50"
              >
                <Checkbox checked={checked} onCheckedChange={() => toggle(p.id)} />
                <span className="h-6 w-6 rounded-full bg-muted text-[10px] font-semibold flex items-center justify-center overflow-hidden shrink-0">
                  {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(p)}
                </span>
                <span className="flex-1 truncate">
                  <span className="font-medium">{p.display_name || "(sem nome)"}</span>
                  <span className="text-[10px] text-muted-foreground ml-1.5">{p.email}</span>
                </span>
              </label>
            );
          })
        )}
      </div>

      {selected.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          {selected.length} integrante{selected.length > 1 ? "s" : ""} vinculado{selected.length > 1 ? "s" : ""}.
        </p>
      )}
    </div>
  );
}
