import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Z_NEWS_CATEGORIES, Z_NEWS_FORMATS, Z_NEWS_RELEVANCE, Z_NEWS_STATUSES, type ZNewsItem } from "@/lib/z-news";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item?: ZNewsItem | null;
  onSave: (payload: Partial<ZNewsItem>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function ZNewsItemDialog({ open, onOpenChange, item, onSave, onDelete }: Props) {
  const [form, setForm] = useState<Partial<ZNewsItem>>(() => item ?? { relevance: "media", editorial_status: "nova" });
  const [saving, setSaving] = useState(false);

  // Reset form when opening
  useState(() => {
    setForm(item ?? { relevance: "media", editorial_status: "nova" });
  });

  const handleSave = async () => {
    if (!form.title?.trim()) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (v) setForm(item ?? { relevance: "media", editorial_status: "nova" }); }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? "Editar notícia" : "Nova notícia Z News"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título *</Label>
            <Input value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label>Resumo</Label>
            <Textarea rows={3} value={form.summary ?? ""} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Categoria</Label>
              <Select value={form.category ?? ""} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  {Z_NEWS_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Relevância</Label>
              <Select value={form.relevance ?? "media"} onValueChange={(v) => setForm({ ...form, relevance: v as ZNewsItem["relevance"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Z_NEWS_RELEVANCE.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Formato sugerido</Label>
              <Select value={form.suggested_format ?? ""} onValueChange={(v) => setForm({ ...form, suggested_format: v as ZNewsItem["suggested_format"] })}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  {Z_NEWS_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.editorial_status ?? "nova"} onValueChange={(v) => setForm({ ...form, editorial_status: v as ZNewsItem["editorial_status"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Z_NEWS_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Fonte</Label>
              <Input value={form.source_name ?? ""} onChange={(e) => setForm({ ...form, source_name: e.target.value })} placeholder="Ex.: Omelete" />
            </div>
            <div>
              <Label>Data de publicação</Label>
              <Input
                type="datetime-local"
                value={form.published_at ? new Date(form.published_at).toISOString().slice(0, 16) : ""}
                onChange={(e) => setForm({ ...form, published_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
              />
            </div>
          </div>
          <div>
            <Label>URL da fonte original</Label>
            <Input value={form.original_url ?? ""} onChange={(e) => setForm({ ...form, original_url: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <Label>Imagem (URL)</Label>
            <Input value={form.image_url ?? ""} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <Label>Ângulo ZForce</Label>
            <Textarea rows={2} value={form.zforce_angle ?? ""} onChange={(e) => setForm({ ...form, zforce_angle: e.target.value })} placeholder="Como a ZForce pode abordar essa notícia?" />
          </div>
          <div>
            <Label>Sugestão de gancho / legenda</Label>
            <Textarea rows={2} value={form.hook_suggestion ?? ""} onChange={(e) => setForm({ ...form, hook_suggestion: e.target.value })} />
          </div>
        </div>
        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
          {item && onDelete && (
            <Button variant="destructive" onClick={async () => { if (confirm("Remover esta notícia?")) { await onDelete(item.id); onOpenChange(false); } }}>
              Excluir
            </Button>
          )}
          <div className="sm:ml-auto flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !form.title?.trim()}>{saving ? "Salvando…" : "Salvar"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
