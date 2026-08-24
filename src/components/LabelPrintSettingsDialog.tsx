import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import {
  LABEL_PROFILES,
  getLabelSettings,
  saveLabelSettings,
  type LabelProfileId,
  type LabelSettings,
} from "@/lib/equipment-label-settings";
import { printEquipmentLabel } from "@/lib/equipment-print";
import type { Equipment } from "@/lib/equipment";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Equipamento usado no teste de impressão (opcional) */
  sample?: Equipment | null;
}

export function LabelPrintSettingsDialog({ open, onOpenChange, sample }: Props) {
  const [settings, setSettings] = useState<LabelSettings>(getLabelSettings);

  useEffect(() => {
    if (open) setSettings(getLabelSettings());
  }, [open]);

  function pickProfile(id: LabelProfileId) {
    const profile = LABEL_PROFILES.find((p) => p.id === id)!;
    setSettings((s) => ({
      profileId: id,
      widthMm: id === "thermal-custom" ? s.widthMm : profile.widthMm,
      heightMm: id === "thermal-custom" ? s.heightMm : profile.heightMm,
      scale: s.scale,
    }));
  }

  function handleSave() {
    saveLabelSettings(settings);
    toast.success("Formato de etiqueta salvo.");
    onOpenChange(false);
  }

  function handleTest() {
    saveLabelSettings(settings);
    printEquipmentLabel(
      sample ?? ({ id: "new", number: "TESTE", name: "Microfone de Teste", type: "Áudio", status: "disponivel" } as Equipment),
      settings,
    );
  }

  const isCustom = settings.profileId === "thermal-custom";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Formato de impressão da etiqueta</DialogTitle>
          <DialogDescription>
            Escolha o tamanho do papel. Para impressoras Bluetooth de rolo, use um formato térmico — cada etiqueta sai
            sozinha, ocupando o adesivo inteiro.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            {LABEL_PROFILES.map((p) => {
              const active = settings.profileId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pickProfile(p.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    active ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "hover:bg-accent/40"
                  }`}
                >
                  <div className="text-sm font-medium">{p.label}</div>
                  <div className="text-xs text-muted-foreground">{p.hint}</div>
                </button>
              );
            })}
          </div>

          {isCustom && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="lbl-w">Largura (mm)</Label>
                <Input
                  id="lbl-w"
                  type="number"
                  min={20}
                  max={120}
                  value={settings.widthMm}
                  onChange={(e) => setSettings((s) => ({ ...s, widthMm: Number(e.target.value) || s.widthMm }))}
                />
              </div>
              <div>
                <Label htmlFor="lbl-h">Altura (mm)</Label>
                <Input
                  id="lbl-h"
                  type="number"
                  min={15}
                  max={120}
                  value={settings.heightMm}
                  onChange={(e) => setSettings((s) => ({ ...s, heightMm: Number(e.target.value) || s.heightMm }))}
                />
              </div>
            </div>
          )}

          <div>
            <Label className="flex items-center justify-between">
              <span>Tamanho do conteúdo</span>
              <span className="text-xs text-muted-foreground">{Math.round(settings.scale * 100)}%</span>
            </Label>
            <Slider
              className="mt-2"
              min={70}
              max={140}
              step={5}
              value={[Math.round(settings.scale * 100)]}
              onValueChange={([v]) => setSettings((s) => ({ ...s, scale: v / 100 }))}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Aumente se o QR Code e o nome estiverem saindo pequenos na sua impressora.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={handleTest} className="mr-auto">
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir teste
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
