import { useEffect, useRef, useState } from "react";
import {
  CalendarDays, Camera, Globe, Instagram, Loader2, Mail, MapPin, Phone,
  Ticket, Trash2, Upload, X,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { OperationalChecklist } from "@/components/operational-checklist/OperationalChecklist";
import { useEvents } from "@/hooks/use-events";
import { supabase } from "@/integrations/supabase/client";
import {
  EVENT_CATEGORIES, EVENT_CATEGORY_META, EVENT_FORMATS, EVENT_FORMAT_META,
  EVENT_STATUSES, EVENT_STATUS_META, downloadICS,
  type EventCategory, type EventFormat, type EventItem, type EventStatus,
} from "@/lib/events";
import { toast } from "sonner";
import { localDateISO } from "@/lib/task-core";
import { confirmDialog } from "@/components/ConfirmHost";
import { createLogger } from "@/lib/logger";

const log = createLogger("event-dialog");

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: EventItem | null;
  defaultDate?: string;
  defaultUserName?: string;
}

interface FormState {
  title: string;
  date: string;
  end_date: string;
  time: string;
  end_time: string;
  category: EventCategory;
  format: EventFormat;
  status: EventStatus;
  venue: string;
  address: string;
  city: string;
  state: string;
  map_url: string;
  event_url: string;
  ticket_url: string;
  instagram: string;
  is_free: boolean;
  price_info: string;
  capacity: string;
  cover_url: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  tags: string[];
  notes: string;
  updated_by: string;
}

const emptyForm = (defaultDate?: string, defaultUserName?: string): FormState => ({
  title: "",
  date: defaultDate || localDateISO(),
  end_date: "",
  time: "",
  end_time: "",
  category: "outro",
  format: "presencial",
  status: "planejado",
  venue: "",
  address: "",
  city: "",
  state: "",
  map_url: "",
  event_url: "",
  ticket_url: "",
  instagram: "",
  is_free: false,
  price_info: "",
  capacity: "",
  cover_url: "",
  contact_name: "",
  contact_phone: "",
  contact_email: "",
  tags: [],
  notes: "",
  updated_by: defaultUserName || "",
});

const fromEvent = (ev: EventItem, defaultUserName?: string): FormState => ({
  title: ev.title,
  date: ev.date,
  end_date: ev.end_date ?? "",
  time: ev.time ? ev.time.slice(0, 5) : "",
  end_time: ev.end_time ? ev.end_time.slice(0, 5) : "",
  category: ev.category ?? "outro",
  format: ev.format ?? "presencial",
  status: ev.status ?? "planejado",
  venue: ev.venue ?? "",
  address: ev.address ?? ev.location ?? "",
  city: ev.city ?? "",
  state: ev.state ?? "",
  map_url: ev.map_url ?? "",
  event_url: ev.event_url ?? "",
  ticket_url: ev.ticket_url ?? "",
  instagram: ev.instagram ?? "",
  is_free: ev.is_free ?? false,
  price_info: ev.price_info ?? "",
  capacity: ev.capacity != null ? String(ev.capacity) : "",
  cover_url: ev.cover_url ?? "",
  contact_name: ev.contact_name ?? "",
  contact_phone: ev.contact_phone ?? "",
  contact_email: ev.contact_email ?? "",
  tags: Array.isArray(ev.tags) ? ev.tags : [],
  notes: ev.notes ?? "",
  updated_by: ev.updated_by ?? defaultUserName ?? "",
});

export function EventDialog({ open, onOpenChange, event, defaultDate, defaultUserName }: Props) {
  const { createEvent, updateEvent, deleteEvent } = useEvents();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tab, setTab] = useState("basico");
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(defaultDate, defaultUserName));

  useEffect(() => {
    if (!open) return;
    setForm(event ? fromEvent(event, defaultUserName) : emptyForm(defaultDate, defaultUserName));
    setTab("basico");
    setTagInput("");
  }, [event, defaultDate, defaultUserName, open]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (!t) return;
    if (!form.tags.includes(t)) set("tags", [...form.tags, t]);
    setTagInput("");
  };
  const removeTag = (t: string) => set("tags", form.tags.filter((x) => x !== t));

  const handleUpload = async (file: File) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error("Imagem maior que 50MB"); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `events/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("post-covers").upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
      let url = data.publicUrl;
      const probe = await fetch(url, { method: "HEAD" }).catch(() => null);
      if (!probe || !probe.ok) {
        const { data: signed } = await supabase.storage.from("post-covers").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
        if (signed?.signedUrl) url = signed.signedUrl;
      }
      set("cover_url", url);
      toast.success("Capa enviada");
    } catch (e) {
      log.error("salvar evento falhou", e);
      toast.error("Falha ao enviar imagem");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onSave = async () => {
    if (!form.title.trim()) { toast.error("Informe o título do evento"); setTab("basico"); return; }
    if (!form.updated_by.trim()) { toast.error("Informe quem está cadastrando"); setTab("basico"); return; }
    if (form.end_date && form.end_date < form.date) { toast.error("Data final antes da data inicial"); setTab("basico"); return; }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        date: form.date,
        end_date: form.end_date || null,
        time: form.time || null,
        end_time: form.end_time || null,
        category: form.category,
        format: form.format,
        status: form.status,
        venue: form.venue.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        map_url: form.map_url.trim() || null,
        event_url: form.event_url.trim() || null,
        ticket_url: form.ticket_url.trim() || null,
        instagram: form.instagram.trim() || null,
        is_free: form.is_free,
        price_info: form.price_info.trim() || null,
        capacity: form.capacity ? Number(form.capacity) : null,
        cover_url: form.cover_url || null,
        contact_name: form.contact_name.trim() || null,
        contact_phone: form.contact_phone.trim() || null,
        contact_email: form.contact_email.trim() || null,
        tags: form.tags,
        notes: form.notes.trim() || null,
        updated_by: form.updated_by.trim(),
        location: form.address.trim() || form.venue.trim() || null, // mantém compatibilidade
      };
      if (event) {
        await updateEvent(event.id, payload as Partial<EventItem>);
        toast.success("Evento atualizado");
      } else {
        await createEvent(payload as Partial<EventItem> & { title: string; date: string });
        toast.success("Evento criado");
      }
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!event) return;
    if (!(await confirmDialog("Excluir este evento definitivamente?"))) return;
    try {
      await deleteEvent(event.id);
      toast.success("Evento excluído");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao excluir");
    }
  };

  const CatIcon = EVENT_CATEGORY_META[form.category].icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CatIcon className="h-5 w-5" style={{ color: EVENT_CATEGORY_META[form.category].color }} />
            {event ? "Editar evento" : "Novo evento"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="bg-accent/40 p-3 rounded-md border">
            <Label htmlFor="ev-by" className="text-xs font-semibold">Quem está cadastrando? *</Label>
            <Input id="ev-by" value={form.updated_by} onChange={(e) => set("updated_by", e.target.value)} placeholder="Seu nome" autoFocus />
          </div>

          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid grid-cols-5 w-full">
              <TabsTrigger value="basico">Básico</TabsTrigger>
              <TabsTrigger value="checklist">Checklist</TabsTrigger>
              <TabsTrigger value="local">Local</TabsTrigger>
              <TabsTrigger value="publico">Público</TabsTrigger>
              <TabsTrigger value="contato">Contato</TabsTrigger>
            </TabsList>

            {/* -------- CHECKLIST: o que a gente precisa para este evento -------- */}
            <TabsContent value="checklist" className="pt-3">
              {event ? (
                <OperationalChecklist eventId={event.id} />
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Salve o evento primeiro. Depois, abra de novo para montar o checklist do que a equipe precisa.
                </div>
              )}
            </TabsContent>

            {/* -------- BÁSICO -------- */}
            <TabsContent value="basico" className="space-y-3 pt-3">
              <div>
                <Label htmlFor="ev-title">Título do evento *</Label>
                <Input id="ev-title" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex: ComicCon SP 2026" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Categoria</Label>
                  <Select value={form.category} onValueChange={(v) => set("category", v as EventCategory)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EVENT_CATEGORIES.map((c) => {
                        const m = EVENT_CATEGORY_META[c];
                        const Icon = m.icon;
                        return (
                          <SelectItem key={c} value={c}>
                            <span className="flex items-center gap-2">
                              <Icon className="h-3.5 w-3.5" style={{ color: m.color }} /> {m.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => set("status", v as EventStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EVENT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{EVENT_STATUS_META[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ev-date">Data início *</Label>
                  <Input id="ev-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="ev-end-date">Data fim (opcional)</Label>
                  <Input id="ev-end-date" type="date" value={form.end_date} onChange={(e) => set("end_date", e.target.value)} min={form.date} />
                </div>
                <div>
                  <Label htmlFor="ev-time">Hora início</Label>
                  <Input id="ev-time" type="time" value={form.time} onChange={(e) => set("time", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="ev-end-time">Hora fim</Label>
                  <Input id="ev-end-time" type="time" value={form.end_time} onChange={(e) => set("end_time", e.target.value)} />
                </div>
              </div>

              <div>
                <Label>Formato</Label>
                <div className="flex gap-2 mt-1">
                  {EVENT_FORMATS.map((f) => {
                    const m = EVENT_FORMAT_META[f];
                    const Icon = m.icon;
                    const active = form.format === f;
                    return (
                      <Button
                        key={f}
                        type="button"
                        variant={active ? "default" : "outline"}
                        size="sm"
                        onClick={() => set("format", f)}
                        className="flex-1"
                      >
                        <Icon className="h-3.5 w-3.5 mr-1.5" /> {m.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label>Etiquetas</Label>
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                    placeholder="Digite e pressione Enter (ex: anime, feira, parceria)"
                  />
                  <Button type="button" variant="outline" onClick={addTag}>Add</Button>
                </div>
                {form.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {form.tags.map((t) => (
                      <Badge key={t} variant="secondary" className="gap-1">
                        {t}
                        <button type="button" onClick={() => removeTag(t)} aria-label={`Remover ${t}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <Label>Imagem de capa</Label>
                <div className="flex items-center gap-3 mt-1">
                  {form.cover_url ? (
                    <div className="relative">
                      <img src={form.cover_url} alt="Capa" className="h-20 w-32 object-cover rounded-md border" />
                      <button
                        type="button"
                        onClick={() => set("cover_url", "")}
                        className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5"
                        aria-label="Remover capa"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="h-20 w-32 rounded-md border border-dashed flex items-center justify-center text-muted-foreground bg-muted/30">
                      <Camera className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex-1">
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Upload className="h-4 w-4 mr-1.5" />}
                      {form.cover_url ? "Trocar" : "Enviar imagem"}
                    </Button>
                    <p className="text-[11px] text-muted-foreground mt-1">JPG/PNG até 50MB · aparece nos cards de evento.</p>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="ev-notes">Notas / Descrição</Label>
                <Textarea id="ev-notes" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Descrição, briefing, observações internas…" />
              </div>
            </TabsContent>

            {/* -------- LOCAL -------- */}
            <TabsContent value="local" className="space-y-3 pt-3">
              {form.format !== "online" ? (
                <>
                  <div>
                    <Label htmlFor="ev-venue" className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Nome do local</Label>
                    <Input id="ev-venue" value={form.venue} onChange={(e) => set("venue", e.target.value)} placeholder="Ex: Expo Center Norte, Studio ZFORCE, Casa do Cliente" />
                  </div>
                  <div>
                    <Label htmlFor="ev-address">Endereço</Label>
                    <Input id="ev-address" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Rua, número, bairro" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Label htmlFor="ev-city">Cidade</Label>
                      <Input id="ev-city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="São Paulo" />
                    </div>
                    <div>
                      <Label htmlFor="ev-state">UF</Label>
                      <Input id="ev-state" maxLength={2} value={form.state} onChange={(e) => set("state", e.target.value.toUpperCase())} placeholder="SP" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="ev-map">Link do mapa (opcional)</Label>
                    <Input id="ev-map" value={form.map_url} onChange={(e) => set("map_url", e.target.value)} placeholder="https://maps.google.com/…" />
                    <p className="text-[11px] text-muted-foreground mt-1">Se em branco, geramos automaticamente a partir do endereço.</p>
                  </div>
                </>
              ) : (
                <div className="bg-muted/40 rounded-md p-3 text-sm text-muted-foreground">
                  Evento online — preencha o link nas próximas seções (Site do evento / Ingresso).
                </div>
              )}

              <div>
                <Label htmlFor="ev-url" className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5" /> Site do evento</Label>
                <Input id="ev-url" value={form.event_url} onChange={(e) => set("event_url", e.target.value)} placeholder="https://…" />
              </div>

              <div>
                <Label htmlFor="ev-ig" className="flex items-center gap-1.5"><Instagram className="h-3.5 w-3.5" /> Instagram</Label>
                <Input id="ev-ig" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@evento ou URL" />
              </div>
            </TabsContent>

            {/* -------- PÚBLICO / INGRESSOS -------- */}
            <TabsContent value="publico" className="space-y-3 pt-3">
              <div className="flex items-center justify-between bg-accent/40 border rounded-md p-3">
                <div>
                  <Label className="text-sm font-medium">Evento gratuito</Label>
                  <p className="text-[11px] text-muted-foreground">Marque se a entrada é livre / sem custo.</p>
                </div>
                <Switch checked={form.is_free} onCheckedChange={(v) => set("is_free", v)} />
              </div>

              {!form.is_free && (
                <div>
                  <Label htmlFor="ev-price">Informação de preço</Label>
                  <Input id="ev-price" value={form.price_info} onChange={(e) => set("price_info", e.target.value)} placeholder="Ex: R$ 50 · Lote 1 até 30/set" />
                </div>
              )}

              <div>
                <Label htmlFor="ev-ticket" className="flex items-center gap-1.5"><Ticket className="h-3.5 w-3.5" /> Link para ingressos</Label>
                <Input id="ev-ticket" value={form.ticket_url} onChange={(e) => set("ticket_url", e.target.value)} placeholder="https://…" />
              </div>

              <div>
                <Label htmlFor="ev-cap">Capacidade estimada (pessoas)</Label>
                <Input id="ev-cap" type="number" min={0} value={form.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="Ex: 500" />
              </div>
            </TabsContent>

            {/* -------- CONTATO -------- */}
            <TabsContent value="contato" className="space-y-3 pt-3">
              <p className="text-xs text-muted-foreground">Responsável pelo evento — quem contatar em caso de dúvida.</p>
              <div>
                <Label htmlFor="ev-cn">Nome do contato</Label>
                <Input id="ev-cn" value={form.contact_name} onChange={(e) => set("contact_name", e.target.value)} placeholder="Ex: Ana Silva" />
              </div>
              <div>
                <Label htmlFor="ev-cp" className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Telefone / WhatsApp</Label>
                <Input id="ev-cp" value={form.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} placeholder="(11) 91234-5678" />
              </div>
              <div>
                <Label htmlFor="ev-ce" className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> E-mail</Label>
                <Input id="ev-ce" type="email" value={form.contact_email} onChange={(e) => set("contact_email", e.target.value)} placeholder="contato@evento.com" />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 pt-2">
          {event && (
            <>
              <Button variant="destructive" onClick={onDelete} className="mr-auto">
                <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
              </Button>
              <Button
                variant="outline"
                onClick={() => downloadICS([event], `${event.title.toLowerCase().replace(/\s+/g,"-")}.ics`)}
                title="Baixar .ics (Google Calendar, Outlook, Apple)"
              >
                <CalendarDays className="h-4 w-4 mr-1.5" /> .ics
              </Button>
            </>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={onSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
