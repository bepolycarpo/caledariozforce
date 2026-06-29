import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { POST_TYPES, POST_STATUSES, type Post } from "@/lib/posts";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post?: Post | null;
  defaultDate?: string;
}

export function PostDialog({ open, onOpenChange, post, defaultDate }: Props) {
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
    updated_by: "",
  });
  const [saving, setSaving] = useState(false);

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
        updated_by: post.updated_by ?? "",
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
        updated_by: "",
      }));
    }
  }, [post, defaultDate, open]);

  const syncCalendar = async (action: "upsert" | "delete", record: Post) => {
    try {
      const { error } = await supabase.functions.invoke("sync-google-calendar", {
        body: { action, post: record },
      });
      if (error) {
        console.error("Calendar sync error:", error);
        toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
      }
    } catch (e) {
      console.error(e);
      toast.warning("Salvou, mas falhou ao sincronizar com Google Calendar");
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error("Informe um título");
      return;
    }
    if (!form.updated_by.trim()) {
      toast.error("Informe o nome de quem está finalizando a postagem");
      return;
    }
    setSaving(true);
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
    };
    if (post) {
      const { data, error } = await supabase.from("posts").update(payload).eq("id", post.id).select().single();
      if (error) toast.error("Erro ao salvar");
      else {
        toast.success("Postagem atualizada");
        if (data) await syncCalendar("upsert", data as Post);
      }
    } else {
      const { data, error } = await supabase.from("posts").insert(payload).select().single();
      if (error) toast.error("Erro ao criar");
      else {
        toast.success("Postagem criada");
        if (data) await syncCalendar("upsert", data as Post);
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
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{post ? "Editar postagem" : "Nova postagem"}</DialogTitle>
        </DialogHeader>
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
            <p className="text-xs text-muted-foreground">Identifica quem criou ou alterou esta postagem.</p>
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
            <Label>Legenda / ideia central</Label>
            <Textarea rows={3} value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>Observações</Label>
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>
              Finalizado por (seu nome) <span className="text-destructive">*</span>
            </Label>
            <Input
              required
              value={form.updated_by}
              onChange={(e) => setForm({ ...form, updated_by: e.target.value })}
              placeholder="Obrigatório para salvar"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          {post && (
            <Button variant="destructive" onClick={handleDelete} className="sm:mr-auto">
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
