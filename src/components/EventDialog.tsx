import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useEvents } from "@/hooks/use-events";
import type { EventItem } from "@/lib/events";
import { toast } from "sonner";
import { Trash2, Instagram } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: EventItem | null;
  defaultDate?: string;
  defaultUserName?: string;
}

export function EventDialog({ open, onOpenChange, event, defaultDate, defaultUserName }: Props) {
  const { createEvent, updateEvent, deleteEvent } = useEvents();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    date: defaultDate || new Date().toISOString().slice(0, 10),
    time: "",
    location: "",
    instagram: "",
    notes: "",
    updated_by: defaultUserName || "",
  });

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title,
        date: event.date,
        time: event.time ? event.time.slice(0, 5) : "",
        location: event.location ?? "",
        instagram: event.instagram ?? "",
        notes: event.notes ?? "",
        updated_by: event.updated_by ?? defaultUserName ?? "",
      });
    } else {
      setForm({
        title: "",
        date: defaultDate || new Date().toISOString().slice(0, 10),
        time: "",
        location: "",
        instagram: "",
        notes: "",
        updated_by: defaultUserName || "",
      });
    }
  }, [event, defaultDate, defaultUserName, open]);

  const onSave = async () => {
    if (!form.title.trim()) return toast.error("Informe o título do evento");
    if (!form.updated_by.trim()) return toast.error("Informe quem está cadastrando");
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        date: form.date,
        time: form.time || null,
        location: form.location.trim() || null,
        instagram: form.instagram.trim() || null,
        notes: form.notes.trim() || null,
        updated_by: form.updated_by.trim(),
      };
      if (event) {
        await updateEvent(event.id, payload);
        toast.success("Evento atualizado");
      } else {
        await createEvent(payload);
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
    if (!confirm("Excluir este evento?")) return;
    try {
      await deleteEvent(event.id);
      toast.success("Evento excluído");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao excluir");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{event ? "Editar evento" : "Novo evento"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="bg-accent/40 p-3 rounded-md border">
            <Label htmlFor="ev-by" className="text-xs font-semibold">Quem está cadastrando? *</Label>
            <Input id="ev-by" value={form.updated_by} onChange={(e) => setForm({ ...form, updated_by: e.target.value })} placeholder="Seu nome" autoFocus />
          </div>

          <div>
            <Label htmlFor="ev-title">Título do evento *</Label>
            <Input id="ev-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Workshop de Marketing" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ev-date">Data *</Label>
              <Input id="ev-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="ev-time">Hora</Label>
              <Input id="ev-time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
          </div>

          <div>
            <Label htmlFor="ev-loc">Local</Label>
            <Input id="ev-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Endereço ou nome do local" />
          </div>

          <div>
            <Label htmlFor="ev-ig" className="flex items-center gap-1.5"><Instagram className="h-3.5 w-3.5" /> Instagram do evento</Label>
            <Input id="ev-ig" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="@evento ou https://instagram.com/evento" />
          </div>

          <div>
            <Label htmlFor="ev-notes">Notas</Label>
            <Textarea id="ev-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {event && (
            <Button variant="destructive" onClick={onDelete} className="mr-auto">
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={onSave} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
