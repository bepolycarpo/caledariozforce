import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, FileUp, Camera, Wand2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useContacts } from "@/hooks/use-contacts";
import { CATEGORIES, findDuplicates, getCategoryMeta } from "@/lib/contacts";
import { normalizeDraft, parseVcards, type ContactDraft } from "@/lib/contact-import";
import { createLogger } from "@/lib/logger";

const log = createLogger("quick-add-contact");

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function QuickAddContactDialog({ open, onOpenChange }: Props) {
  const { contacts, createContact } = useContacts();
  const [tab, setTab] = useState<"text" | "vcard" | "photo">("text");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<ContactDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileVcfRef = useRef<HTMLInputElement>(null);
  const filePhotoRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setText(""); setDrafts([]); setPhotoPreview(null); setBusy(false); setSaving(false);
  };

  const close = () => { onOpenChange(false); setTimeout(reset, 200); };

  async function runText() {
    if (!text.trim()) { toast.error("Cole ou dite algum texto"); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("parse-contact", {
        body: { mode: "text", text },
      });
      if (error) throw error;
      const parsed = ((data as any)?.contacts ?? []).map(normalizeDraft).filter(Boolean) as ContactDraft[];
      if (parsed.length === 0) { toast.error("A IA não encontrou contatos nesse texto"); }
      else { setDrafts(parsed); toast.success(`${parsed.length} contato(s) reconhecido(s)`); }
    } catch (e: any) {
      toast.error(e?.message ?? "Falha ao interpretar");
    } finally { setBusy(false); }
  }

  async function handleVcf(file: File) {
    try {
      const txt = await file.text();
      const parsed = parseVcards(txt);
      if (parsed.length === 0) { toast.error("Nenhum contato lido do arquivo"); return; }
      setDrafts(parsed);
      toast.success(`${parsed.length} contato(s) do vCard`);
    } catch { toast.error("Arquivo inválido"); }
  }

  async function handlePhoto(file: File) {
    if (file.size > 8 * 1024 * 1024) { toast.error("Foto muito grande (máx 8MB)"); return; }
    setBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      setPhotoPreview(dataUrl);
      const base64 = dataUrl.split(",")[1];
      const { data, error } = await supabase.functions.invoke("parse-contact", {
        body: { mode: "image", imageBase64: base64, mimeType: file.type || "image/jpeg" },
      });
      if (error) throw error;
      const parsed = ((data as any)?.contacts ?? []).map(normalizeDraft).filter(Boolean) as ContactDraft[];
      if (parsed.length === 0) toast.error("Nada reconhecido no cartão");
      else { setDrafts(parsed); toast.success(`${parsed.length} contato(s) lido(s)`); }
    } catch (e: any) {
      toast.error(e?.message ?? "Falha ao ler a foto");
    } finally { setBusy(false); }
  }

  function updateDraft(i: number, patch: Partial<ContactDraft>) {
    setDrafts((prev) => prev.map((d, idx) => idx === i ? { ...d, ...patch } : d));
  }
  function removeDraft(i: number) {
    setDrafts((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function saveAll() {
    if (drafts.length === 0) return;
    setSaving(true);
    let ok = 0, fail = 0;
    for (const d of drafts) {
      try {
        await createContact({
          category: d.category,
          name: d.name,
          nickname: d.nickname ?? null,
          store_type: d.store_type ?? null,
          phone: d.phone ?? null,
          whatsapp: d.whatsapp ?? null,
          email: d.email ?? null,
          instagram: d.instagram ?? null,
          tiktok: d.tiktok ?? null,
          youtube: d.youtube ?? null,
          facebook: d.facebook ?? null,
          website: d.website ?? null,
          address: d.address ?? null,
          city: d.city ?? null,
          state: d.state ?? null,
          country: d.country ?? "Brasil",
          tags: d.tags ?? [],
          notes: d.notes ?? null,
          rating: null,
          photo_url: null,
          is_favorite: false,
        });
        ok++;
      } catch (e) { fail++; log.error("importar contato falhou", e); }
    }
    setSaving(false);
    if (ok > 0) toast.success(`${ok} contato(s) salvo(s)${fail ? ` — ${fail} falharam` : ""}`);
    else toast.error("Nenhum contato foi salvo");
    if (ok > 0) close();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => v ? onOpenChange(true) : close()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Adicionar rápido
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {drafts.length === 0 ? (
            <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="text"><Wand2 className="h-4 w-4 mr-1.5" /> Texto/IA</TabsTrigger>
                <TabsTrigger value="vcard"><FileUp className="h-4 w-4 mr-1.5" /> vCard</TabsTrigger>
                <TabsTrigger value="photo"><Camera className="h-4 w-4 mr-1.5" /> Cartão</TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-3 mt-3">
                <p className="text-sm text-muted-foreground">
                  Cole ou digite qualquer coisa: assinatura de e-mail, mensagem, lista bruta. A IA separa
                  nome, categoria, WhatsApp, Instagram, cidade e tags.
                </p>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Ex.: Loja Nerdverso, av Paulista 900 SP, contato Bruno (11) 99887-6655, @nerdverso.sp — vende action figures e mangás`}
                  rows={7}
                  maxLength={6000}
                />
                <div className="flex justify-end">
                  <Button onClick={runText} disabled={busy || !text.trim()}>
                    {busy ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Interpretando…</> : <><Sparkles className="h-4 w-4 mr-1.5" /> Interpretar com IA</>}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="vcard" className="space-y-3 mt-3">
                <p className="text-sm text-muted-foreground">
                  Um <strong>.vcf</strong> exportado do WhatsApp / celular. Pode conter vários contatos de uma vez.
                </p>
                <div className="rounded-lg border border-dashed p-6 text-center space-y-3">
                  <FileUp className="h-8 w-8 mx-auto text-muted-foreground" />
                  <input
                    ref={fileVcfRef} type="file" accept=".vcf,text/vcard,text/x-vcard" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVcf(f); e.target.value = ""; }}
                  />
                  <Button onClick={() => fileVcfRef.current?.click()}>
                    <FileUp className="h-4 w-4 mr-1.5" /> Escolher arquivo .vcf
                  </Button>
                  <p className="text-xs text-muted-foreground">No WhatsApp: contato → Compartilhar → Salvar arquivo.</p>
                </div>
              </TabsContent>

              <TabsContent value="photo" className="space-y-3 mt-3">
                <p className="text-sm text-muted-foreground">
                  Tire foto ou envie a imagem de um cartão de visita. A IA lê o texto e preenche.
                </p>
                <div className="rounded-lg border border-dashed p-6 text-center space-y-3">
                  <Camera className="h-8 w-8 mx-auto text-muted-foreground" />
                  <input
                    ref={filePhotoRef} type="file" accept="image/*" capture="environment" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handlePhoto(f); e.target.value = ""; }}
                  />
                  <Button onClick={() => filePhotoRef.current?.click()} disabled={busy}>
                    {busy ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Lendo…</> : <><Camera className="h-4 w-4 mr-1.5" /> Câmera ou galeria</>}
                  </Button>
                  {photoPreview && <img src={photoPreview} alt="preview" className="mx-auto rounded-md max-h-48 object-contain" />}
                </div>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Confira e ajuste antes de salvar. <strong>{drafts.length}</strong> contato(s) na fila.
                </p>
                <Button variant="ghost" size="sm" onClick={() => setDrafts([])}>Recomeçar</Button>
              </div>
              {drafts.map((d, i) => {
                const dups = findDuplicates(contacts, d);
                const meta = getCategoryMeta(d.category);
                return (
                  <div key={i} className="rounded-lg border bg-card p-3 space-y-2">
                    <div className="flex items-start gap-2">
                      <Badge className={meta.badge} variant="outline">
                        <meta.icon className="h-3 w-3 mr-1" /> {meta.label}
                      </Badge>
                      <div className="flex-1" />
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeDraft(i)} aria-label="Remover">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Field label="Nome *" value={d.name} onChange={(v) => updateDraft(i, { name: v })} />
                      <div className="space-y-1">
                        <Label className="text-xs">Categoria</Label>
                        <select
                          className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                          value={d.category}
                          onChange={(e) => updateDraft(i, { category: e.target.value as any })}
                        >
                          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                      </div>
                      <Field label="WhatsApp" value={d.whatsapp ?? ""} onChange={(v) => updateDraft(i, { whatsapp: v || null })} />
                      <Field label="Telefone" value={d.phone ?? ""} onChange={(v) => updateDraft(i, { phone: v || null })} />
                      <Field label="Instagram" value={d.instagram ?? ""} onChange={(v) => updateDraft(i, { instagram: v || null })} />
                      <Field label="E-mail" value={d.email ?? ""} onChange={(v) => updateDraft(i, { email: v || null })} />
                      <Field label="Cidade" value={d.city ?? ""} onChange={(v) => updateDraft(i, { city: v || null })} />
                      <Field label="UF" value={d.state ?? ""} onChange={(v) => updateDraft(i, { state: v || null })} />
                    </div>
                    {d.notes && (
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">{d.notes}</p>
                    )}
                    {d.tags && d.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {d.tags.map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                      </div>
                    )}
                    {dups.length > 0 && (
                      <InlineAlert tone="warning">
                        <span>Parece duplicado com: {dups.slice(0, 3).map((c) => c.name).join(", ")}. Salvar mesmo assim vai criar outro registro.</span>
                      </InlineAlert>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between border-t pt-3">
          <Button variant="outline" onClick={close} type="button">Cancelar</Button>
          {drafts.length > 0 && (
            <Button onClick={saveAll} disabled={saving || drafts.length === 0}>
              {saving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Salvando…</> : `Salvar ${drafts.length} contato(s)`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
    </div>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
