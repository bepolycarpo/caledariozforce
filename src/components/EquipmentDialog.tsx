import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EQUIPMENT_TYPES, EQUIPMENT_STATUSES, subtypesFor, type Equipment } from "@/lib/equipment";
import { useEquipment } from "@/hooks/use-equipment";
import { toast } from "sonner";
import { Trash2, Printer, FileText, Image as ImageIcon } from "lucide-react";
import { printEquipmentLabel } from "@/lib/equipment-print";
import { exportEquipmentLabelJpeg, exportEquipmentLabelsPdf } from "@/lib/equipment-export-lazy";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  equipment: Equipment | null;
}

export function EquipmentDialog({ open, onOpenChange, equipment }: Props) {
  const { createEquipment, updateEquipment, deleteEquipment } = useEquipment();
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState(EQUIPMENT_TYPES[0]);
  const [subtype, setSubtype] = useState<string>("");
  const [status, setStatus] = useState("disponivel");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const availableSubtypes = subtypesFor(type);

  useEffect(() => {
    if (!open) return;
    if (equipment) {
      setNumber(equipment.number);
      setName(equipment.name);
      setType(equipment.type);
      setSubtype(equipment.subtype ?? "");
      setStatus(equipment.status);
      setNotes(equipment.notes ?? "");
    } else {
      setNumber(""); setName(""); setType(EQUIPMENT_TYPES[0]); setSubtype(""); setStatus("disponivel"); setNotes("");
    }
  }, [open, equipment]);

  // Limpa subcategoria se não pertencer ao tipo escolhido
  useEffect(() => {
    if (subtype && !availableSubtypes.includes(subtype)) setSubtype("");
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps


  async function handleSave() {
    if (!number.trim() || !name.trim()) { toast.error("Preencha número e nome."); return; }
    setSaving(true);
    try {
      const payload = { number: number.trim(), name: name.trim(), type, subtype: subtype || null, status, notes: notes.trim() || null };
      let savedEquipment: Equipment;
      if (equipment) {
        await updateEquipment(equipment.id, payload);
        savedEquipment = { ...equipment, ...payload } as Equipment;
      } else {
        savedEquipment = await createEquipment(payload);
      }
      toast.success(equipment ? "Equipamento atualizado." : "Equipamento cadastrado.");
      
      // Oferecer impressão imediata se for novo ou se o usuário quiser
      if (!equipment) {
        toast("Deseja imprimir a etiqueta agora?", {
          action: {
            label: "Imprimir",
            onClick: () => printEquipmentLabel(savedEquipment)
          },
        });
      }
      
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message?.includes("equipment_number_unique") ? "Já existe equipamento com esse número." : (e?.message ?? "Erro ao salvar."));
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!equipment) return;
    if (!(await confirmDialog("Excluir este equipamento?"))) return;
    try { await deleteEquipment(equipment.id); toast.success("Excluído."); onOpenChange(false); }
    catch (e: any) { toast.error(e?.message ?? "Erro ao excluir."); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{equipment ? "Editar equipamento" : "Novo equipamento"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="eq-number">Número *</Label>
              <Input id="eq-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="ex: 001" />
            </div>
            <div>
              <Label htmlFor="eq-type">Tipo *</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="eq-type"><SelectValue /></SelectTrigger>
                <SelectContent>{EQUIPMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {availableSubtypes.length > 0 && (
            <div>
              <Label htmlFor="eq-subtype">Subcategoria</Label>
              <Select value={subtype || "__none__"} onValueChange={(v) => setSubtype(v === "__none__" ? "" : v)}>
                <SelectTrigger id="eq-subtype"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Sem subcategoria —</SelectItem>
                  {availableSubtypes.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="eq-name">Nome *</Label>
            <Input id="eq-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex: Sony A7 IV" />
          </div>
          <div>
            <Label htmlFor="eq-status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="eq-status"><SelectValue /></SelectTrigger>
              <SelectContent>{EQUIPMENT_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="eq-notes">Observações</Label>
            <Textarea id="eq-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          {equipment && (
            <div className="flex gap-2 mr-auto">
              <Button variant="ghost" onClick={handleDelete} className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
              </Button>
              <Button variant="ghost" onClick={() => printEquipmentLabel(equipment)}>
                <Printer className="h-4 w-4 mr-1.5" /> Etiqueta
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await exportEquipmentLabelsPdf([equipment]);
                    toast.success("PDF da etiqueta gerado.");
                  } catch {
                    toast.error("Não foi possível gerar o PDF.");
                  }
                }}
              >
                <FileText className="h-4 w-4 mr-1.5" /> PDF
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await exportEquipmentLabelJpeg(equipment);
                    toast.success("Imagem da etiqueta gerada.");
                  } catch {
                    toast.error("Não foi possível gerar a imagem.");
                  }
                }}
              >
                <ImageIcon className="h-4 w-4 mr-1.5" /> JPEG
              </Button>
            </div>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
