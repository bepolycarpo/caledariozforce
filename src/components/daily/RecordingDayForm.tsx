import { useMemo } from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDailyItems } from "@/hooks/use-daily-items";
import type { RecordingDayData, RecordingVideoLine, ScriptData } from "@/lib/daily";

interface Props {
  value: RecordingDayData;
  onChange: (v: RecordingDayData) => void;
}

const newLine = (patch: Partial<RecordingVideoLine> = {}): RecordingVideoLine => ({
  id: (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `v-${Math.random().toString(36).slice(2)}`),
  name: "",
  estimated_duration_min: null,
  done: false,
  script_id: null,
  ...patch,
});

export function RecordingDayForm({ value, onChange }: Props) {
  const { items } = useDailyItems();

  const scripts = useMemo(
    () => items.filter((i) => i.kind === "script").sort((a, b) => (a.date < b.date ? 1 : -1)),
    [items]
  );

  const setVideo = (id: string, patch: Partial<RecordingVideoLine>) => {
    onChange({ ...value, videos: value.videos.map((v) => (v.id === id ? { ...v, ...patch } : v)) });
  };
  const removeVideo = (id: string) => {
    onChange({ ...value, videos: value.videos.filter((v) => v.id !== id) });
  };
  const addBlank = () => {
    onChange({ ...value, videos: [...value.videos, newLine()] });
  };
  const attachScript = (scriptId: string) => {
    const s = scripts.find((x) => x.id === scriptId);
    if (!s) return;
    const data = (s.data ?? {}) as Partial<ScriptData>;
    onChange({
      ...value,
      videos: [
        ...value.videos,
        newLine({
          name: s.title,
          estimated_duration_min: data.estimated_duration_min ?? null,
          script_id: s.id,
        }),
      ],
    });
  };

  const done = value.videos.filter((v) => v.done).length;
  const attachedIds = new Set(value.videos.map((v) => v.script_id).filter(Boolean) as string[]);
  const available = scripts.filter((s) => !attachedIds.has(s.id));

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
            placeholder="Ex.: Estúdio 1 · Escritório ZForce"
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
        <div className="flex items-center justify-between mb-3 gap-2">
          <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Vídeos a gravar {value.videos.length > 0 && `· ${done}/${value.videos.length}`}
          </h4>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" variant="outline">
                <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar roteiro
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 max-h-80 overflow-y-auto">
              <DropdownMenuLabel>Anexar roteiro existente</DropdownMenuLabel>
              {available.length === 0 ? (
                <div className="px-2 py-3 text-xs text-muted-foreground">
                  Nenhum roteiro disponível. Crie um em "Dia a Dia ZForce".
                </div>
              ) : (
                available.map((s) => (
                  <DropdownMenuItem key={s.id} onSelect={() => attachScript(s.id)} className="flex items-start gap-2">
                    <FileText className="h-3.5 w-3.5 mt-0.5 text-violet-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{s.title}</div>
                      <div className="text-[10px] text-muted-foreground">{s.date}</div>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={addBlank}>
                <Plus className="h-3.5 w-3.5 mr-2" /> Adicionar linha em branco
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {value.videos.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            Nenhum vídeo adicionado. Clique em "Adicionar roteiro" para anexar um roteiro existente.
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
                {v.script_id ? (
                  <FileText className="h-4 w-4 text-violet-500 shrink-0" aria-label="Roteiro anexado" />
                ) : null}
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
                <Button aria-label="Excluir"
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
