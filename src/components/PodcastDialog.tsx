import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Upload, X, Plus, Link2, Mic, Scissors, Megaphone } from "lucide-react";
import { POST_STATUSES, PODCAST_STAGE_LABEL, PODCAST_STAGE_ICON, type DriveLink, type PodcastStage } from "@/lib/posts";
import { PLATFORMS } from "@/lib/platforms";
import { DateQuickShortcuts } from "@/components/DateQuickShortcuts";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";

export interface PodcastRow {
  id: string;
  title: string;
  guest: string | null;
  description: string | null;
  cover_url: string | null;
  drive_links: DriveLink[] | unknown | null;
  owner: string | null;
  record_date: string | null;
  record_time: string | null;
  edit_date: string | null;
  edit_time: string | null;
  publish_date: string | null;
  publish_time: string | null;
  platforms: string[] | null;
  status: string;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  podcastId?: string | null;
  defaultDate?: string;
  defaultUserName?: string;
}

const emptyForm = (defaultDate?: string, defaultUserName?: string) => ({
  title: "",
  guest: "",
  description: "",
  cover_url: "",
  drive_links: [] as DriveLink[],
  owner: "",
  record_date: defaultDate || new Date().toISOString().slice(0, 10),
  record_time: "",
  edit_date: "",
  edit_time: "",
  publish_date: "",
  publish_time: "",
  platforms: [] as string[],
  status: "Ideia",
  updated_by: defaultUserName || "",
});

export function PodcastDialog({ open, onOpenChange, podcastId, defaultDate, defaultUserName }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm(defaultDate, defaultUserName));
  const [loadingRow, setLoadingRow] = useState(false);

  // Load existing podcast when editing
  useEffect(() => {
    if (!open) return;
    if (!podcastId) {
      setForm(emptyForm(defaultDate, defaultUserName));
      return;
    }
    setLoadingRow(true);
    supabase
      .from("podcasts" as never)
      .select("*")
      .eq("id", podcastId)
      .maybeSingle()
      .then(({ data, error }) => {
        setLoadingRow(false);
        if (error || !data) {
          toast.error("Não foi possível carregar o podcast");
          return;
        }
        const p = data as unknown as PodcastRow;
        const rawLinks = Array.isArray(p.drive_links) ? (p.drive_links as DriveLink[]) : [];
        setForm({
          title: p.title,
          guest: p.guest ?? "",
          description: p.description ?? "",
          cover_url: p.cover_url ?? "",
          drive_links: rawLinks,
          owner: p.owner ?? "",
          record_date: p.record_date ?? "",
          record_time: p.record_time ? p.record_time.slice(0, 5) : "",
          edit_date: p.edit_date ?? "",
          edit_time: p.edit_time ? p.edit_time.slice(0, 5) : "",
          publish_date: p.publish_date ?? "",
          publish_time: p.publish_time ? p.publish_time.slice(0, 5) : "",
          platforms: p.platforms ?? [],
          status: p.status || "Ideia",
          updated_by: p.updated_by ?? defaultUserName ?? "",
        });
      });
  }, [open, podcastId, defaultDate, defaultUserName]);

  const handleUpload = async (file: File) => {
    if (!file) return;
    const MAX_MB = 200;
    if (file.size > MAX_MB * 1024 * 1024) { toast.error(`Arquivo maior que ${MAX_MB}MB`); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `podcast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("post-covers").upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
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

  const buildStagePosts = (podcastRowId: string) => {
    const cleanLinks = form.drive_links
      .map((l) => ({ label: (l.label || "").trim() || "Link", url: (l.url || "").trim() }))
      .filter((l) => l.url.length > 0);

    const stages: Array<{
      stage: PodcastStage;
      date: string;
      time: string;
      includePlatforms: boolean;
    }> = [];
    if (form.record_date) stages.push({ stage: "gravacao", date: form.record_date, time: form.record_time, includePlatforms: false });
    if (form.edit_date) stages.push({ stage: "edicao", date: form.edit_date, time: form.edit_time, includePlatforms: false });
    if (form.publish_date) stages.push({ stage: "publicacao", date: form.publish_date, time: form.publish_time, includePlatforms: true });

    return stages.map(({ stage, date, time, includePlatforms }) => ({
      title: `${PODCAST_STAGE_ICON[stage]} ${PODCAST_STAGE_LABEL[stage]} — ${form.title}`,
      date,
      time: time ? time : null,
      type: "Podcast",
      status: form.status,
      owner: form.owner || null,
      campaign: null,
      caption: form.description || null,
      notes: form.guest ? `Convidado(a): ${form.guest}` : null,
      updated_by: form.updated_by.trim().length > 36 ? "System" : form.updated_by.trim(),
      cover_url: form.cover_url || null,
      drive_url: cleanLinks[0]?.url ?? null,
      drive_links: cleanLinks,
      completed: false,
      platforms: includePlatforms ? form.platforms : [],
      podcast_id: podcastRowId,
      podcast_stage: stage,
    }));
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Informe o título do episódio"); return; }
    if (!form.updated_by.trim()) { toast.error("Informe seu nome"); return; }
    if (!form.record_date && !form.edit_date && !form.publish_date) {
      toast.error("Preencha ao menos uma das datas (gravação, edição ou publicação)");
      return;
    }
    for (const l of form.drive_links) {
      if (l.url && !/^https?:\/\//i.test(l.url)) {
        toast.error(`O link "${l.label || "Link"}" deve começar com http:// ou https://`);
        return;
      }
    }
    setSaving(true);

    const cleanLinks = form.drive_links
      .map((l) => ({ label: (l.label || "").trim() || "Link", url: (l.url || "").trim() }))
      .filter((l) => l.url.length > 0);

    const payload: any = {
      title: form.title.trim(),
      guest: form.guest || null,
      description: form.description || null,
      cover_url: form.cover_url || null,
      drive_links: cleanLinks,
      owner: form.owner || null,
      record_date: form.record_date || null,
      record_time: form.record_time || null,
      edit_date: form.edit_date || null,
      edit_time: form.edit_time || null,
      publish_date: form.publish_date || null,
      publish_time: form.publish_time || null,
      platforms: form.platforms,
      status: form.status,
    };

    // If updated_by looks like a UUID (which is what the DB expects), use it.
    // Otherwise, it's a legacy display name, so we let the DB default or handled by triggers.
    if (form.updated_by.trim() && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(form.updated_by.trim())) {
      payload.updated_by = form.updated_by.trim();
    }

    let podcastRowId = podcastId ?? null;
    if (podcastRowId) {
      console.log("PodcastDialog: Updating podcast", podcastRowId, payload);
      const { error } = await supabase.from("podcasts" as never).update(payload as never).eq("id", podcastRowId);
      if (error) { 
        console.error("PodcastDialog: Error updating podcast", error);
        setSaving(false); 
        toast.error("Erro ao salvar podcast: " + error.message); 
        return; 
      }
    } else {
      console.log("PodcastDialog: Inserting podcast", payload);
      const { data, error } = await supabase.from("podcasts" as never).insert(payload as never).select().single();
      if (error || !data) { 
        console.error("PodcastDialog: Error inserting podcast", error);
        setSaving(false); 
        toast.error("Erro ao criar podcast: " + (error?.message || "Sem dados retornados")); 
        return; 
      }
      podcastRowId = (data as { id: string }).id;
    }
    console.log("PodcastDialog: Podcast row ID", podcastRowId);

    // Delete previous linked posts and re-create — simplest way to keep stages in sync
    await supabase.from("posts").delete().eq("podcast_id", podcastRowId);
    const stagePosts = buildStagePosts(podcastRowId!);
    if (stagePosts.length > 0) {
      const { error: insErr } = await supabase.from("posts").insert(stagePosts as never);
      if (insErr) { setSaving(false); toast.error("Podcast salvo, mas falhou ao gerar as etapas no calendário"); return; }
    }

    toast.success(podcastId ? "Podcast atualizado" : "Podcast criado", {
      description: `${stagePosts.length} etapa(s) adicionadas ao calendário.`,
    });
    setSaving(false);
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!podcastId) return;
    const { error } = await supabase.from("podcasts" as never).delete().eq("id", podcastId);
    if (error) { toast.error("Erro ao excluir"); return; }
    toast.success("Podcast excluído");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-xl" aria-hidden>🎙️</span>
            {podcastId ? "Editar podcast" : "Novo podcast"}
          </DialogTitle>
        </DialogHeader>

        {loadingRow ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Carregando…</div>
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
              <Label className="text-sm font-semibold">
                Quem está registrando? <span className="text-destructive">*</span>
              </Label>
              <Input
                required
                value={form.updated_by}
                onChange={(e) => setForm({ ...form, updated_by: e.target.value })}
                placeholder="Digite seu nome (obrigatório)"
              />
            </div>

            <div className="grid gap-2">
              <Label>Título do episódio <span className="text-destructive">*</span></Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Ep. 42 — Marketing em 2026" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Convidado(s)</Label>
                <Input value={form.guest} onChange={(e) => setForm({ ...form, guest: e.target.value })} placeholder="Nome do convidado" />
              </div>
              <div className="grid gap-2">
                <Label>Responsável</Label>
                <Input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="Nome" />
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Pauta / descrição</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tópicos que serão abordados no episódio…" />
            </div>

            <div className="grid gap-2">
              <Label>Status geral</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* 3 STAGES */}
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-3">
              <div className="text-sm font-semibold flex items-center gap-2">
                Etapas no calendário
                <span className="text-xs text-muted-foreground font-normal">
                  (cada data cria uma entrada vinculada)
                </span>
              </div>

              <StageRow
                icon={<Mic className="h-4 w-4" />}
                label="Gravação"
                date={form.record_date}
                time={form.record_time}
                onDateChange={(v) => setForm({ ...form, record_date: v })}
                onTimeChange={(v) => setForm({ ...form, record_time: v })}
              />
              <StageRow
                icon={<Scissors className="h-4 w-4" />}
                label="Edição"
                date={form.edit_date}
                time={form.edit_time}
                min={form.record_date || undefined}
                onDateChange={(v) => setForm({ ...form, edit_date: v })}
                onTimeChange={(v) => setForm({ ...form, edit_time: v })}
              />
              <StageRow
                icon={<Megaphone className="h-4 w-4" />}
                label="Publicação"
                date={form.publish_date}
                time={form.publish_time}
                min={form.edit_date || form.record_date || undefined}
                onDateChange={(v) => setForm({ ...form, publish_date: v })}
                onTimeChange={(v) => setForm({ ...form, publish_time: v })}
              />
            </div>

            <div className="grid gap-2">
              <Label>Onde vai ser publicado?</Label>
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

            <div className="grid gap-2">
              <Label>Capa</Label>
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
                        { label: form.drive_links.length === 0 ? "Roteiro" : "Link", url: "" },
                      ],
                    })
                  }
                  className="h-8"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar link
                </Button>
              </div>
              <div className="space-y-2">
                {form.drive_links.map((link, idx) => (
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
                ))}
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          {podcastId && (
            <ConfirmDeleteButton
              className="sm:mr-auto"
              triggerAriaLabel="Excluir podcast"
              triggerLabel={<><Trash2 className="h-4 w-4 mr-2" /> Excluir podcast</>}
              title="Excluir este podcast?"
              description="Todas as três etapas (gravação, edição e publicação) serão removidas do calendário. Esta ação não pode ser desfeita."
              confirmLabel="Excluir podcast"
              onConfirm={handleDelete}
            />
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.updated_by.trim()}>
            {saving ? "Salvando..." : "Salvar podcast"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StageRow({
  icon,
  label,
  date,
  time,
  min,
  onDateChange,
  onTimeChange,
}: {
  icon: React.ReactNode;
  label: string;
  date: string;
  time: string;
  min?: string;
  onDateChange: (v: string) => void;
  onTimeChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-center">
        <div className="inline-flex items-center gap-1.5 text-sm font-medium min-w-[110px]">
          {icon}
          {label}
        </div>
        <Input type="date" value={date} min={min} onChange={(e) => onDateChange(e.target.value)} aria-label={`Data de ${label.toLowerCase()}`} />
        <Input type="time" value={time} onChange={(e) => onTimeChange(e.target.value)} disabled={!date} aria-label={`Hora de ${label.toLowerCase()}`} />
        {date ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Limpar ${label.toLowerCase()}`}
            onClick={() => { onDateChange(""); onTimeChange(""); }}
          >
            <X className="h-4 w-4" />
          </Button>
        ) : (
          <span className="w-9" aria-hidden />
        )}
      </div>
      <div className="pl-[118px]">
        <DateQuickShortcuts value={date} onChange={onDateChange} min={min} />
      </div>
    </div>
  );
}

