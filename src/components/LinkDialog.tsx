import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LINK_CATEGORIES, type ImportantLink, type LinkCategory } from "@/lib/links";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: ImportantLink | null;
  defaultCategory?: LinkCategory;
  onSaved: () => void;
}

export function LinkDialog({ open, onOpenChange, editing, defaultCategory, onSaved }: Props) {
  const [category, setCategory] = useState<LinkCategory>(defaultCategory ?? "drive");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setLabel(editing.label);
      setUrl(editing.url ?? "");
      setUsername(editing.username ?? "");
      setPassword(editing.password ?? "");
      setNotes(editing.notes ?? "");
    } else {
      setCategory(defaultCategory ?? "drive");
      setLabel("");
      setUrl("");
      setUsername("");
      setPassword("");
      setNotes("");
    }
  }, [open, editing, defaultCategory]);

  const save = async () => {
    if (!label.trim()) { toast.error("Dê um nome para o link"); return; }
    if (label.length > 200) { toast.error("Nome muito longo (máx 200)"); return; }
    setSaving(true);
    const payload = {
      category,
      label: label.trim(),
      url: url.trim() || null,
      username: username.trim() || null,
      password: password || null,
      notes: notes.trim() || null,
    };
    try {
      if (editing) {
        const { error } = await supabase.from("important_links" as any).update(payload).eq("id", editing.id);
        if (error) throw error;
        toast.success("Link atualizado");
      } else {
        const { data: userRes } = await supabase.auth.getUser();
        const { error } = await supabase.from("important_links" as any).insert({ ...payload, created_by: userRes.user?.id ?? null } as any);
        if (error) throw error;
        toast.success("Link adicionado");
      }
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!(await confirmDialog(`Apagar "${editing.label}"?`))) return;
    const { error } = await supabase.from("important_links" as any).delete().eq("id", editing.id);
    if (error) { toast.error("Não foi possível apagar"); return; }
    toast.success("Apagado");
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar link" : "Novo link importante"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as LinkCategory)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {LINK_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    <span className="inline-flex items-center gap-2">
                      <c.icon className="h-4 w-4" /> {c.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Nome / rótulo *</Label>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Drive Roteiros, Instagram principal" maxLength={200} />
          </div>
          <div className="space-y-1.5">
            <Label>URL / link</Label>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" type="url" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Usuário / e-mail</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@usuário ou e-mail" autoComplete="off" />
            </div>
            <div className="space-y-1.5">
              <Label>Senha</Label>
              <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="senha" autoComplete="new-password" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Observações</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Ex.: 2FA no telefone do fulano, e-mail de recuperação…" maxLength={1000} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <div>
            {editing && (
              <Button variant="destructive" onClick={remove} type="button">
                <Trash2 className="h-4 w-4 mr-1.5" /> Apagar
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} type="button">Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Salvando…" : editing ? "Salvar" : "Adicionar"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
