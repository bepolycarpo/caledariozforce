import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { POST_TYPES, POST_STATUSES, type Post } from "@/lib/posts";
import { toast } from "sonner";
import { Trash2, Upload, X, CheckCircle2, Mic, Square, Loader2, Sparkles } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { PostHistory } from "./PostHistory";
import { PLATFORMS } from "@/lib/platforms";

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
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [lastTranscript, setLastTranscript] = useState<string>("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [form, setForm] = useState({
    title: "",
    date: defaultDate || new Date().toISOString().slice(0, 10),
    time: "",
    type: "Post feed",
    status: "Ideia",
    owner: "",
    campaign: "",
    caption: "",
    notes: "",
    updated_by: defaultUserName || "",
    cover_url: "" as string,
    drive_url: "" as string,
    completed: false,
    platforms: [] as string[],
  });
  const [saving, setSaving] = useState(false);
  const [recurrence, setRecurrence] = useState<string>("none");
  const [recurrenceCount, setRecurrenceCount] = useState<number>(4);

  useEffect(() => {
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
        drive_url: post.drive_url ?? "",
        completed: post.completed ?? false,
        platforms: post.platforms ?? [],
      });
    } else {
      setForm((f) => ({
        ...f,
        title: "",
        date: defaultDate || new Date().toISOString().slice(0, 10),
        time: "",
        type: "Post feed",
        status: "Ideia",
        owner: "",
        campaign: "",
        caption: "",
        notes: "",
        updated_by: defaultUserName || "",
        cover_url: "",
        drive_url: "",
        completed: false,
        platforms: [],
      }));
    }
    setRecurrence("none");
    setRecurrenceCount(4);
  }, [post, defaultDate, defaultUserName, open]);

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
    if (file.size > 5 * 1024 * 1024) { toast.error("Imagem maior que 5MB"); return; }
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

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size < 1500) { toast.error("Gravação muito curta — tente de novo"); return; }
        await sendAudioForExtraction(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      toast.info("Gravando… fale o título, data, hora, tipo, status, plataformas…");
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível acessar o microfone");
    }
  };

  const stopRecording = () => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    setRecording(false);
  };

  const sendAudioForExtraction = async (blob: Blob) => {
    setTranscribing(true);
    try {
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      const file = new File([blob], `audio.${ext}`, { type: blob.type });
      const fd = new FormData();
      fd.append("file", file);
      const { data, error } = await supabase.functions.invoke("voice-to-post", { body: fd });
      if (error) throw error;
      const fields = (data as any)?.fields ?? {};
      const transcript = (data as any)?.transcript ?? "";
      setLastTranscript(transcript);
      setForm((f) => ({
        ...f,
        title: fields.title || f.title,
        date: fields.date || f.date,
        time: fields.time || f.time,
        type: TYPE_SET.has(fields.type) ? fields.type : f.type,
        status: STATUS_SET.has(fields.status) ? fields.status : f.status,
        owner: fields.owner ?? f.owner,
        campaign: fields.campaign ?? f.campaign,
        caption: fields.caption ?? f.caption,
        notes: fields.notes ?? f.notes,
        platforms: Array.isArray(fields.platforms) && fields.platforms.length
          ? fields.platforms.filter((p: string) => PLATFORM_SET.has(p))
          : f.platforms,
      }));
      toast.success("Campos preenchidos pela IA — revise e salve");
    } catch (e) {
      console.error(e);
      toast.error("Falha ao processar áudio");
    } finally {
      setTranscribing(false);
    }
  };


  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Informe um título"); return; }
    if (!form.updated_by.trim()) { toast.error("Informe o nome de quem está finalizando a postagem"); return; }
    const driveUrl = form.drive_url.trim();
    if (driveUrl && !/^https?:\/\//i.test(driveUrl)) {
      toast.error("O link deve começar com http:// ou https://");
      return;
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
      drive_url: driveUrl || null,
      completed: form.completed,
      completed_at: form.completed ? (post?.completed_at ?? new Date().toISOString()) : null,
      completed_by: form.completed ? (post?.completed_by ?? form.updated_by.trim()) : null,
      platforms: form.platforms,
    };
    if (post) {
      const { data, error } = await supabase.from("posts").update(payload).eq("id", post.id).select().single();
      if (error) toast.error("Erro ao salvar");
      else {
        toast.success("Postagem atualizada");
        if (data && confirm("Você quer que essa postagem vá para o Google Calendário?")) {
          await syncCalendar("upsert", data as Post);
        }
      }
    } else {
      const { data, error } = await supabase.from("posts").insert(payload).select().single();
      if (error) toast.error("Erro ao criar");
      else {
        toast.success("Postagem criada");
        const sendToGoogle = data ? confirm("Você quer que essa postagem vá para o Google Calendário?") : false;
        if (data) {
          if (sendToGoogle) await syncCalendar("upsert", data as Post);
          notifyByEmail(data as Post);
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
            const { data: rec, error: recErr } = await supabase.from("posts").insert(copies).select();
            if (recErr) toast.error("Erro ao criar recorrências");
            else {
              toast.success(`${rec?.length ?? copies.length} cópias recorrentes criadas`);
              if (rec && sendToGoogle) for (const r of rec) syncCalendar("upsert", r as Post).catch(() => {});
            }
          }
        }
      }
    }
    setSaving(false);
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!post) return;
    if (!confirm("Excluir esta postagem?")) return;
    const snapshot = post;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) toast.error("Erro ao excluir");
    else {
      toast.success("Postagem excluída");
      await syncCalendar("delete", snapshot);
      sendDeletionReport(snapshot);
      onOpenChange(false);
    }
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
              <div className="rounded-lg border border-dashed border-primary/50 bg-primary/5 p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="h-4 w-4 text-primary" /> Criar por voz (IA)
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Clique no microfone e fale: título, data, hora, tipo, status, responsável, plataformas, legenda…
                  </p>
                  {lastTranscript && (
                    <p className="text-[11px] text-muted-foreground mt-1 italic line-clamp-2">"{lastTranscript}"</p>
                  )}
                </div>
                <Button
                  type="button"
                  variant={recording ? "destructive" : "default"}
                  onClick={recording ? stopRecording : startRecording}
                  disabled={transcribing}
                  className="shrink-0"
                >
                  {transcribing ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processando…</>)
                    : recording ? (<><Square className="h-4 w-4 mr-2" /> Parar e enviar</>)
                    : (<><Mic className="h-4 w-4 mr-2" /> Gravar</>)}
                </Button>
              </div>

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
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Reels sobre tendências" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="grid gap-2">
                  <Label>Data</Label>
                  <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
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
                      {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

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
                <Label>Link do Drive (ou outro)</Label>
                <div className="flex gap-2">
                  <Input
                    type="url"
                    inputMode="url"
                    placeholder="https://drive.google.com/..."
                    value={form.drive_url}
                    onChange={(e) => setForm({ ...form, drive_url: e.target.value })}
                  />
                  {form.drive_url && /^https?:\/\//i.test(form.drive_url) && (
                    <Button type="button" variant="outline" asChild>
                      <a href={form.drive_url} target="_blank" rel="noopener noreferrer" aria-label="Abrir link">
                        Abrir
                      </a>
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Cole o link do arquivo/pasta no Google Drive. Aparecerá como botão clicável na postagem.
                </p>
              </div>


              <div className="grid gap-2">
                <Label>Legenda / ideia central</Label>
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
                    ? "border-emerald-500/60 bg-emerald-500/10"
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
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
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

        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          {post && (
            <Button variant="destructive" onClick={handleDelete} className="sm:mr-auto" aria-label="Excluir postagem">
              <Trash2 className="h-4 w-4 mr-2" /> Excluir
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.updated_by.trim()}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
