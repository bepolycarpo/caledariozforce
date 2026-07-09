import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Z_NEWS_CATEGORIES } from "@/lib/z-news";

interface ZNewsSettings {
  id: string;
  categories: string[];
  keywords: string[];
  sources: string[];
  daily_update_time: string;
  max_items_per_day: number;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ZNewsSettingsDialog({ open, onOpenChange }: Props) {
  const [settings, setSettings] = useState<ZNewsSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [keywordsRaw, setKeywordsRaw] = useState("");
  const [sourcesRaw, setSourcesRaw] = useState("");

  useEffect(() => {
    if (!open) return;
    supabase.from("z_news_settings").select("*").eq("id", "global").maybeSingle().then(({ data }) => {
      if (data) {
        setSettings(data as ZNewsSettings);
        setKeywordsRaw((data.keywords ?? []).join(", "));
        setSourcesRaw((data.sources ?? []).join(", "));
      }
    });
  }, [open]);

  const toggleCategory = (v: string) => {
    if (!settings) return;
    const has = settings.categories.includes(v);
    setSettings({
      ...settings,
      categories: has ? settings.categories.filter((c) => c !== v) : [...settings.categories, v],
    });
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("z_news_settings").update({
      categories: settings.categories,
      keywords: keywordsRaw.split(",").map((s) => s.trim()).filter(Boolean),
      sources: sourcesRaw.split(",").map((s) => s.trim()).filter(Boolean),
      daily_update_time: settings.daily_update_time,
      max_items_per_day: settings.max_items_per_day,
      updated_by: u.user?.id ?? null,
    }).eq("id", "global");
    setSaving(false);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Configurações salvas" });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configurações do Z News</DialogTitle>
        </DialogHeader>
        {!settings ? (
          <div className="text-sm text-muted-foreground">Carregando…</div>
        ) : (
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Categorias ativas</Label>
              <div className="grid grid-cols-2 gap-2">
                {Z_NEWS_CATEGORIES.map((c) => (
                  <label key={c.value} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={settings.categories.includes(c.value)} onCheckedChange={() => toggleCategory(c.value)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label>Palavras-chave (separadas por vírgula)</Label>
              <Textarea rows={2} value={keywordsRaw} onChange={(e) => setKeywordsRaw(e.target.value)} placeholder="one piece, cosplay, CCXP…" />
            </div>
            <div>
              <Label>Fontes ativadas (separadas por vírgula)</Label>
              <Textarea rows={2} value={sourcesRaw} onChange={(e) => setSourcesRaw(e.target.value)} placeholder="Omelete, IGN Brasil, Jovem Nerd…" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Horário da atualização</Label>
                <Input type="time" value={settings.daily_update_time?.slice(0, 5) ?? "08:00"} onChange={(e) => setSettings({ ...settings, daily_update_time: e.target.value })} />
              </div>
              <div>
                <Label>Máx. notícias/dia</Label>
                <Input type="number" min={1} max={200} value={settings.max_items_per_day} onChange={(e) => setSettings({ ...settings, max_items_per_day: Number(e.target.value) || 20 })} />
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !settings}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
