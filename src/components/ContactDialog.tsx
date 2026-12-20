import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CATEGORIES, STORE_TYPE_SUGGESTIONS, type Contact, type ContactCategory } from "@/lib/contacts";
import { useContacts } from "@/hooks/use-contacts";
import { toast } from "sonner";
import { Loader2, Star, Trash2, Upload, X } from "lucide-react";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contact: Contact | null;
  defaultCategory?: ContactCategory;
}

const empty = (cat: ContactCategory = "outro") => ({
  category: cat,
  name: "",
  nickname: "",
  store_type: "",
  phone: "",
  whatsapp: "",
  email: "",
  instagram: "",
  tiktok: "",
  youtube: "",
  facebook: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "Brasil",
  tags: [] as string[],
  notes: "",
  rating: null as number | null,
  photo_url: "",
  is_favorite: false,
});

export function ContactDialog({ open, onOpenChange, contact, defaultCategory }: Props) {
  const { createContact, updateContact, deleteContact, uploadPhoto } = useContacts();
  const [form, setForm] = useState(empty(defaultCategory));
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (contact) {
      setForm({
        category: contact.category,
        name: contact.name,
        nickname: contact.nickname ?? "",
        store_type: contact.store_type ?? "",
        phone: contact.phone ?? "",
        whatsapp: contact.whatsapp ?? "",
        email: contact.email ?? "",
        instagram: contact.instagram ?? "",
        tiktok: contact.tiktok ?? "",
        youtube: contact.youtube ?? "",
        facebook: contact.facebook ?? "",
        website: contact.website ?? "",
        address: contact.address ?? "",
        city: contact.city ?? "",
        state: contact.state ?? "",
        country: contact.country ?? "Brasil",
        tags: contact.tags ?? [],
        notes: contact.notes ?? "",
        rating: contact.rating,
        photo_url: contact.photo_url ?? "",
        is_favorite: contact.is_favorite,
      });
    } else {
      setForm(empty(defaultCategory));
    }
    setTagInput("");
  }, [open, contact, defaultCategory]);

  const patch = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const suggestedTypes = useMemo(() => {
    if (form.category !== "loja") return [];
    return STORE_TYPE_SUGGESTIONS;
  }, [form.category]);

  function addTag(raw: string) {
    const t = raw.trim().replace(/,+$/, "");
    if (!t) return;
    if (form.tags.includes(t)) return;
    patch("tags", [...form.tags, t]);
    setTagInput("");
  }
  function removeTag(t: string) {
    patch("tags", form.tags.filter((x) => x !== t));
  }

  async function handleFile(file: File) {
    if (file.size > 5 * 1024 * 1024) { toast.error("Foto muito grande (máx 5 MB)."); return; }
    setUploading(true);
    try {
      const url = await uploadPhoto(file);
      patch("photo_url", url);
      toast.success("Foto enviada.");
    } catch (e: any) {
      toast.error(e?.message ?? "Erro no upload.");
    } finally { setUploading(false); }
  }

  async function handleSave() {
    if (!form.name.trim()) { toast.error("Informe o nome."); return; }
    setSaving(true);
    try {
      const payload = {
        category: form.category,
        name: form.name.trim(),
        nickname: form.nickname.trim() || null,
        store_type: form.category === "loja" ? (form.store_type.trim() || null) : null,
        phone: form.phone.trim() || null,
        whatsapp: form.whatsapp.trim() || null,
        email: form.email.trim() || null,
        instagram: form.instagram.trim().replace(/^@+/, "") || null,
        tiktok: form.tiktok.trim().replace(/^@+/, "") || null,
        youtube: form.youtube.trim() || null,
        facebook: form.facebook.trim() || null,
        website: form.website.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim().toUpperCase() || null,
        country: form.country.trim() || null,
        tags: form.tags,
        notes: form.notes.trim() || null,
        rating: form.rating,
        photo_url: form.photo_url || null,
        is_favorite: form.is_favorite,
      };
      if (contact) await updateContact(contact.id, payload as any);
      else await createContact(payload as any);
      toast.success(contact ? "Contato atualizado." : "Contato cadastrado.");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao salvar.");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!contact) return;
    if (!(await confirmDialog(`Excluir contato "${contact.name}"?`))) return;
    try { await deleteContact(contact.id); toast.success("Contato excluído."); onOpenChange(false); }
    catch (e: any) { toast.error(e?.message ?? "Erro ao excluir."); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {contact ? "Editar contato" : "Novo contato"}
            <button
              type="button"
              onClick={() => patch("is_favorite", !form.is_favorite)}
              className="ml-2 text-muted-foreground hover:text-warning"
              aria-label={form.is_favorite ? "Remover dos favoritos" : "Marcar como favorito"}
            >
              <Star className={`h-5 w-5 ${form.is_favorite ? "fill-warning text-warning" : ""}`} />
            </button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Photo + basics */}
          <div className="flex gap-4">
            <div className="shrink-0">
              <div className="h-24 w-24 rounded-lg border bg-muted overflow-hidden flex items-center justify-center relative">
                {form.photo_url ? (
                  <img src={form.photo_url} alt="Foto do contato" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-muted-foreground text-center px-1">Sem foto</span>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                )}
              </div>
              <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-primary cursor-pointer hover:underline">
                <Upload className="h-3.5 w-3.5" />
                {form.photo_url ? "Trocar foto" : "Enviar foto"}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0]; if (f) void handleFile(f);
                  e.target.value = "";
                }} />
              </label>
              {form.photo_url && (
                <button type="button" onClick={() => patch("photo_url", "")} className="block mt-1 text-xs text-destructive hover:underline">Remover</button>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="c-category">Categoria *</Label>
                  <Select value={form.category} onValueChange={(v) => patch("category", v as ContactCategory)}>
                    <SelectTrigger id="c-category"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          <span className="inline-flex items-center gap-2">
                            <c.icon className="h-4 w-4" /> {c.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {form.category === "loja" && (
                  <div>
                    <Label htmlFor="c-store-type">Tipo de loja</Label>
                    <Input id="c-store-type" list="store-type-list" value={form.store_type} onChange={(e) => patch("store_type", e.target.value)} placeholder="ex: Cosplay" />
                    <datalist id="store-type-list">
                      {suggestedTypes.map((s) => <option key={s} value={s} />)}
                    </datalist>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="c-name">Nome *</Label>
                  <Input id="c-name" value={form.name} onChange={(e) => patch("name", e.target.value)} placeholder="Nome ou razão social" />
                </div>
                <div>
                  <Label htmlFor="c-nickname">Apelido / Nome fantasia</Label>
                  <Input id="c-nickname" value={form.nickname} onChange={(e) => patch("nickname", e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          {/* Contacts */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Contato</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="c-phone">Telefone</Label>
                <Input id="c-phone" value={form.phone} onChange={(e) => patch("phone", e.target.value)} placeholder="(11) 98765-4321" />
              </div>
              <div>
                <Label htmlFor="c-whatsapp">WhatsApp</Label>
                <Input id="c-whatsapp" value={form.whatsapp} onChange={(e) => patch("whatsapp", e.target.value)} placeholder="Ex: 5511987654321" />
              </div>
              <div className="col-span-2">
                <Label htmlFor="c-email">E-mail</Label>
                <Input id="c-email" type="email" value={form.email} onChange={(e) => patch("email", e.target.value)} />
              </div>
            </div>
          </div>

          {/* Social */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Redes sociais</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="c-ig">Instagram</Label>
                <Input id="c-ig" value={form.instagram} onChange={(e) => patch("instagram", e.target.value)} placeholder="@usuario" />
              </div>
              <div>
                <Label htmlFor="c-tt">TikTok</Label>
                <Input id="c-tt" value={form.tiktok} onChange={(e) => patch("tiktok", e.target.value)} placeholder="@usuario" />
              </div>
              <div>
                <Label htmlFor="c-yt">YouTube</Label>
                <Input id="c-yt" value={form.youtube} onChange={(e) => patch("youtube", e.target.value)} placeholder="@canal ou URL" />
              </div>
              <div>
                <Label htmlFor="c-fb">Facebook</Label>
                <Input id="c-fb" value={form.facebook} onChange={(e) => patch("facebook", e.target.value)} placeholder="pagina ou URL" />
              </div>
              <div className="col-span-2">
                <Label htmlFor="c-site">Site</Label>
                <Input id="c-site" value={form.website} onChange={(e) => patch("website", e.target.value)} placeholder="https://..." />
              </div>
            </div>
          </div>

          {/* Location */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Localização</h3>
            <div className="grid grid-cols-6 gap-3">
              <div className="col-span-6">
                <Label htmlFor="c-address">Endereço</Label>
                <Input id="c-address" value={form.address} onChange={(e) => patch("address", e.target.value)} placeholder="Rua, número, bairro" />
              </div>
              <div className="col-span-3">
                <Label htmlFor="c-city">Cidade</Label>
                <Input id="c-city" value={form.city} onChange={(e) => patch("city", e.target.value)} />
              </div>
              <div className="col-span-1">
                <Label htmlFor="c-state">UF</Label>
                <Input id="c-state" maxLength={2} value={form.state} onChange={(e) => patch("state", e.target.value.toUpperCase())} />
              </div>
              <div className="col-span-2">
                <Label htmlFor="c-country">País</Label>
                <Input id="c-country" value={form.country} onChange={(e) => patch("country", e.target.value)} />
              </div>
            </div>
          </div>

          {/* Tags + rating */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Etiquetas & avaliação</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Label htmlFor="c-tags">Tags</Label>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {form.tags.map((t) => (
                    <Badge key={t} variant="secondary" className="gap-1">
                      {t}
                      <button type="button" onClick={() => removeTag(t)} className="hover:text-destructive" aria-label={`Remover tag ${t}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <Input
                  id="c-tags"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); }
                    else if (e.key === "Backspace" && !tagInput && form.tags.length) {
                      patch("tags", form.tags.slice(0, -1));
                    }
                  }}
                  onBlur={() => tagInput && addTag(tagInput)}
                  placeholder="Digite e tecle Enter"
                />
              </div>
              <div>
                <Label>Avaliação</Label>
                <div className="flex items-center gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => patch("rating", form.rating === n ? null : n)}
                      aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
                      className="hover:scale-110 transition"
                    >
                      <Star className={`h-5 w-5 ${form.rating && n <= form.rating ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                  {form.rating != null && (
                    <button type="button" onClick={() => patch("rating", null)} className="ml-1 text-xs text-muted-foreground hover:underline">limpar</button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="c-notes">Observações</Label>
            <Textarea id="c-notes" value={form.notes} onChange={(e) => patch("notes", e.target.value)} rows={3} placeholder="Anotações internas, histórico, condições comerciais..." />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {contact && (
            <Button variant="ghost" onClick={handleDelete} className="mr-auto text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || uploading}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
