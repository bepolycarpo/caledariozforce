import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RecordingDayData, RecordingVideoLine } from "@/lib/daily";

interface Props {
  value: RecordingDayData;
  onChange: (v: RecordingDayData) => void;
}

const newLine = (): RecordingVideoLine => ({
  id: (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `v-${Math.random().toString(36).slice(2)}`),
  name: "",
  estimated_duration_min: null,
  done: false,
});

export function RecordingDayForm({ value, onChange }: Props) {
  const setVideo = (id: string, patch: Partial<RecordingVideoLine>) => {
    onChange({ ...value, videos: value.videos.map((v) => (v.id === id ? { ...v, ...patch } : v)) });
  };
  const removeVideo = (id: string) => {
    onChange({ ...value, videos: value.videos.filter((v) => v.id !== id) });
  };
  const addVideo = () => {
    onChange({ ...value, videos: [...value.videos, newLine()] });
  };

  const done = value.videos.filter((v) => v.done).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-3">
          <Label htmlFor="location" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Local
          </Label>
          <Input
            id="location"
            value={value.location}
            onChange={(e) => onChange({ ...value, location: e.target.value })}
            placeholder="Ex.: Estúdio 1 · Escola ZForce"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="start" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Início
          </Label>
          <Input
            id="start"
            type="time"
            value={value.start_time ?? ""}
            onChange={(e) => onChange({ ...value, start_time: e.target.value || null })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="end" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Fim
          </Label>
          <Input
            id="end"
            type="time"
            value={value.end_time ?? ""}
            onChange={(e) => onChange({ ...value, end_time: e.target.value || null })}
            className="mt-1.5"
          />
        </div>
      </div>

      <div className="border rounded-md p-3 bg-card">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Vídeos a gravar {value.videos.length > 0 && `· ${done}/${value.videos.length}`}
          </h4>
          <Button type="button" size="sm" variant="outline" onClick={addVideo}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar vídeo
          </Button>
        </div>
        {value.videos.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            Nenhum vídeo adicionado. Clique em "Adicionar vídeo" para começar.
          </p>
        ) : (
          <div className="space-y-2">
            {value.videos.map((v) => (
              <div key={v.id} className="flex items-center gap-2">
                <Checkbox
                  checked={v.done}
                  onCheckedChange={(c) => setVideo(v.id, { done: !!c })}
                  aria-label="Marcar como gravado"
                />
                <Input
                  value={v.name}
                  onChange={(e) => setVideo(v.id, { name: e.target.value })}
                  placeholder="Nome do vídeo"
                  className={`flex-1 h-8 ${v.done ? "line-through text-muted-foreground" : ""}`}
                />
                <Input
                  type="number"
                  min={0}
                  step={0.5}
                  value={v.estimated_duration_min ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVideo(v.id, { estimated_duration_min: val === "" ? null : Number(val) });
                  }}
                  placeholder="min"
                  className="w-20 h-8"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => removeVideo(v.id)}
                  aria-label="Remover"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
