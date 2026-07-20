import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { ContentIdeaRow, ContentLineRow, IdeaSubcategoryRow, IdeaStatus, IdeaPriority, IdeaVisibility } from "@/lib/content-ideas";
import { IDEA_STATUS_LABELS, IDEA_STATUS_ORDER, IDEA_PRIORITY_LABELS, normalizeTags } from "@/lib/content-ideas";

interface Props {
  idea: ContentIdeaRow | null;
  lines: ContentLineRow[];
  subcategories: IdeaSubcategoryRow[];
  onOpenChange: (o: boolean) => void;
  onSave: (id: string, patch: Partial<ContentIdeaRow>) => Promise<boolean> | boolean;
}

export function IdeaDialog({ idea, lines, subcategories, onOpenChange, onSave }: Props) {
  const [form, setForm] = useState<Partial<ContentIdeaRow>>({});
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (idea) {
      setForm({ ...idea });
      setTagInput((idea.tags ?? []).join(", "));
    }
  }, [idea]);

  if (!idea) return null;

  const availableSubs = subcategories.filter((s) => s.content_line_id === form.content_line_id);

  const save = async () => {
    setSaving(true);
    const patch: Partial<ContentIdeaRow> = {
      title: (form.title ?? "").trim() || idea.title,
      body: form.body ?? null,
      content_line_id: form.content_line_id ?? null,
      subcategory_id: form.subcategory_id ?? null,
      status: form.status ?? idea.status,
      priority: form.priority ?? idea.priority,
      visibility: form.visibility ?? idea.visibility,
      is_pinned: form.is_pinned ?? idea.is_pinned,
      hook: form.hook ?? null,
      approach: form.approach ?? null,
      audience: form.audience ?? null,
      suggested_format: form.suggested_format ?? null,
      suggested_date: form.suggested_date ?? null,
      source_url: form.source_url ?? null,
      reference_notes: form.reference_notes ?? null,
      tags: normalizeTags(tagInput),
    };
    // planned/produced sem post seria bloqueado; força voltar para ready
    if ((patch.status === "planned" || patch.status === "produced") && !idea.converted_post_id) {
      patch.status = "ready";
    }
    const ok = await onSave(idea.id, patch);
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  const setF = <K extends keyof ContentIdeaRow>(k: K, v: ContentIdeaRow[K] | null) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <Dialog open={!!idea} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar ideia</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="idea-title">Título</Label>
            <Input id="idea-title" value={form.title ?? ""} onChange={(e) => setF("title", e.target.value)} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="idea-body">Conteúdo</Label>
            <Textarea id="idea-body" rows={5} value={form.body ?? ""} onChange={(e) => setF("body", e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Linha de conteúdo</Label>
              <Select value={form.content_line_id ?? "none"} onValueChange={(v) => { setF("content_line_id", v === "none" ? null : v); setF("subcategory_id", null); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem linha</SelectItem>
                  {lines.filter((l) => l.is_active || l.id === form.content_line_id).map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Subcategoria</Label>
              <Select
                value={form.subcategory_id ?? "none"}
                onValueChange={(v) => setF("subcategory_id", v === "none" ? null : v)}
                disabled={!form.content_line_id || availableSubs.length === 0}
              >
                <SelectTrigger><SelectValue placeholder={availableSubs.length ? "Escolher…" : "Sem subcategorias"} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem subcategoria</SelectItem>
                  {availableSubs.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={form.status ?? "inbox"} onValueChange={(v) => setF("status", v as IdeaStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {IDEA_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{IDEA_STATUS_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Prioridade</Label>
              <Select value={form.priority ?? "normal"} onValueChange={(v) => setF("priority", v as IdeaPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(IDEA_PRIORITY_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Visibilidade</Label>
              <Select value={form.visibility ?? "team"} onValueChange={(v) => setF("visibility", v as IdeaVisibility)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="team">Coletiva</SelectItem>
                  <SelectItem value="private">Privada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Tags (separadas por vírgula)</Label>
            <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="anime, tier list, retrospectiva" />
          </div>

          <details className="rounded-md border border-border/60 p-3">
            <summary className="cursor-pointer text-sm font-medium">Desenvolvimento</summary>
            <div className="grid gap-3 mt-3">
              <div className="grid gap-2"><Label>Gancho</Label><Textarea rows={2} value={form.hook ?? ""} onChange={(e) => setF("hook", e.target.value)} /></div>
              <div className="grid gap-2"><Label>Abordagem</Label><Textarea rows={2} value={form.approach ?? ""} onChange={(e) => setF("approach", e.target.value)} /></div>
              <div className="grid gap-2"><Label>Público</Label><Input value={form.audience ?? ""} onChange={(e) => setF("audience", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2"><Label>Formato sugerido</Label><Input value={form.suggested_format ?? ""} onChange={(e) => setF("suggested_format", e.target.value)} /></div>
                <div className="grid gap-2"><Label>Data sugerida</Label><Input type="date" value={form.suggested_date ?? ""} onChange={(e) => setF("suggested_date", e.target.value || null)} /></div>
              </div>
            </div>
          </details>

          <details className="rounded-md border border-border/60 p-3">
            <summary className="cursor-pointer text-sm font-medium">Referências</summary>
            <div className="grid gap-3 mt-3">
              <div className="grid gap-2"><Label>URL</Label><Input value={form.source_url ?? ""} onChange={(e) => setF("source_url", e.target.value)} placeholder="https://…" /></div>
              <div className="grid gap-2"><Label>Notas de referência</Label><Textarea rows={3} value={form.reference_notes ?? ""} onChange={(e) => setF("reference_notes", e.target.value)} /></div>
            </div>
          </details>

          <div className="flex items-center justify-between rounded-md border border-border/60 p-3">
            <div>
              <div className="text-sm font-medium">Fixar ideia</div>
              <div className="text-xs text-muted-foreground">Ideias fixadas aparecem primeiro na biblioteca.</div>
            </div>
            <Switch checked={!!form.is_pinned} onCheckedChange={(v) => setF("is_pinned", v)} />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
