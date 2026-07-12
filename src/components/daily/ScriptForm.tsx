import { useMemo, useState } from "react";
import { Mail, UserCheck, Check, Scissors, Video as VideoIcon, FileText, Clock, ListChecks, PenLine, Users, CheckCircle2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import type { ProductionEquipItem, ScriptData } from "@/lib/daily";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { supabase } from "@/integrations/supabase/client";
import { TobiasScriptAssistant } from "./TobiasScriptAssistant";
import { cn } from "@/lib/utils";

interface Props {
  value: ScriptData;
  onChange: (v: ScriptData) => void;
  scriptTitle?: string;
  scriptDate?: string;
  invitedByName?: string;
}

export function ScriptForm({ value, onChange, scriptTitle, scriptDate, invitedByName }: Props) {
  const { profiles, loading } = useApprovedProfiles();
  const [sending, setSending] = useState(false);

  const actorIds = value.actor_ids ?? [];
  const notifiedIds = value.notified_actor_ids ?? [];

  const toggle = (idx: number, v: boolean) => {
    const next = value.checklist.slice();
    next[idx] = { ...next[idx], checked: v };
    onChange({ ...value, checklist: next });
  };

  const toggleActor = (id: string, v: boolean) => {
    const set = new Set(actorIds);
    if (v) set.add(id);
    else set.delete(id);
    onChange({ ...value, actor_ids: Array.from(set) });
  };

  const pendingInvites = useMemo(
    () => actorIds.filter((id) => !notifiedIds.includes(id)),
    [actorIds, notifiedIds],
  );

  async function sendInvites() {
    const targets = profiles.filter((p) => pendingInvites.includes(p.id) && !!p.email);
    if (targets.length === 0) {
      toast.info("Nenhum novo convite pendente.");
      return;
    }
    setSending(true);
    const excerpt = value.script_text ? value.script_text.slice(0, 500) : null;
    const invitedBy = invitedByName?.trim() || "A equipe ZForce";
    const results = await Promise.allSettled(
      targets.map((p) =>
        supabase.functions.invoke("send-transactional-email", {
          body: {
            templateName: "script-actor-invite",
            recipientEmail: p.email,
            idempotencyKey: `script-actor-${p.id}-${scriptTitle ?? ""}-${scriptDate ?? ""}`,
            templateData: {
              actorName: p.display_name ?? "",
              scriptTitle: scriptTitle || "Novo roteiro",
              date: scriptDate ?? "",
              invitedBy,
              scriptExcerpt: excerpt,
              estimatedDurationMin: value.estimated_duration_min,
            },
          },
        }),
      ),
    );
    const okIds: string[] = [];
    let failCount = 0;
    results.forEach((r, i) => {
      const invokeErr = r.status === "fulfilled" ? (r.value as { error?: unknown }).error : true;
      if (r.status === "fulfilled" && !invokeErr) okIds.push(targets[i].id);
      else failCount++;
    });
    if (okIds.length > 0) {
      onChange({
        ...value,
        notified_actor_ids: Array.from(new Set([...notifiedIds, ...okIds])),
      });
      toast.success(`Convite enviado para ${okIds.length} pessoa(s).`);
    }
    if (failCount > 0) toast.error(`Falha ao enviar ${failCount} convite(s).`);
    setSending(false);
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <Label htmlFor="script_text" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Roteiro
          </Label>
          <TobiasScriptAssistant
            scriptTitle={scriptTitle}
            scriptText={value.script_text}
            estimatedDurationMin={value.estimated_duration_min}
            onInsert={(text, mode) => {
              const current = value.script_text ?? "";
              const next =
                mode === "replace"
                  ? text
                  : current.trim()
                    ? `${current.trimEnd()}\n\n${text}`
                    : text;
              onChange({ ...value, script_text: next });
            }}
          />
        </div>
        <Textarea
          id="script_text"
          value={value.script_text}
          onChange={(e) => onChange({ ...value, script_text: e.target.value })}
          rows={14}
          className="font-mono text-sm leading-relaxed"
          placeholder={`Escreva aqui o roteiro/fala completa.\n\nEx.:\nINTRO — 0:00\n"E aí galera, bem-vindos ao..."\n\nCORPO — 0:30\n...\n\nCTA — final\n"Se inscreva no canal e ativa o sininho..."`}
        />
      </div>

      <div>
        <Label htmlFor="duration" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Duração estimada (min)
        </Label>
        <Input
          id="duration"
          type="number"
          min={0}
          step={0.5}
          value={value.estimated_duration_min ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            onChange({ ...value, estimated_duration_min: v === "" ? null : Number(v) });
          }}
          className="mt-1.5 w-32"
          placeholder="Ex.: 3"
        />
      </div>

      {/* Quem vai atuar */}
      <div className="border rounded-md p-3 bg-card">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5" />
            Quem vai atuar nesse vídeo?
          </h4>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={sendInvites}
            disabled={sending || pendingInvites.length === 0}
          >
            <Mail className="h-3.5 w-3.5 mr-1.5" />
            {sending
              ? "Enviando..."
              : pendingInvites.length > 0
                ? `Convidar ${pendingInvites.length} por email`
                : "Todos convidados"}
          </Button>
        </div>

        {loading ? (
          <p className="text-xs text-muted-foreground">Carregando membros…</p>
        ) : profiles.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum membro cadastrado.</p>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {profiles.map((p) => {
              const checked = actorIds.includes(p.id);
              const notified = notifiedIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  className="flex items-center gap-2 py-1 px-1.5 rounded hover:bg-accent/40 cursor-pointer"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => toggleActor(p.id, !!v)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">
                      {p.display_name || p.email}
                    </div>
                    {p.display_name && (
                      <div className="text-[11px] text-muted-foreground truncate">{p.email}</div>
                    )}
                  </div>
                  {checked && notified && (
                    <Badge variant="secondary" className="gap-1 text-[10px] font-normal">
                      <Check className="h-3 w-3" /> convidado
                    </Badge>
                  )}
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Fases de gravação e edição — sincronizam com o calendário */}
      <div className="border rounded-md p-3 bg-card space-y-3">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Fases no calendário
        </h4>

        {/* Gravação (read-only, preenchido pelo Dia de Gravação) */}
        <div className="flex items-start gap-2 rounded-md border border-dashed p-2">
          <VideoIcon className="h-4 w-4 mt-0.5 text-amber-500 shrink-0" />
          <div className="flex-1 min-w-0 text-xs">
            <div className="font-medium text-foreground">Gravação</div>
            {value.recording_date ? (
              <div className="text-muted-foreground">
                Marcada como gravada em <strong>{value.recording_date}</strong>. Evento "🎬 Gravação" no calendário.
              </div>
            ) : (
              <div className="text-muted-foreground">
                Marque este roteiro como <em>gravado</em> em um "Dia de Gravação" para gerar o evento automaticamente.
              </div>
            )}
          </div>
        </div>

        {/* Edição (manual) */}
        <div className="flex items-start gap-2 rounded-md border p-2">
          <Scissors className="h-4 w-4 mt-0.5 text-emerald-500 shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={!!value.edited}
                onCheckedChange={(v) => {
                  const checked = !!v;
                  onChange({
                    ...value,
                    edited: checked,
                    edited_date: checked ? (value.edited_date ?? scriptDate ?? null) : value.edited_date,
                  });
                }}
              />
              <span className="font-medium">Editado</span>
              <span className="text-xs text-muted-foreground">— cria evento "✂️ Edição" no calendário</span>
            </label>
            {value.edited && (
              <div className="flex items-center gap-2">
                <Label htmlFor="edited_date" className="text-xs text-muted-foreground">
                  Data da edição
                </Label>
                <Input
                  id="edited_date"
                  type="date"
                  value={value.edited_date ?? ""}
                  onChange={(e) =>
                    onChange({ ...value, edited_date: e.target.value || null })
                  }
                  className="h-8 w-44"
                />
              </div>
            )}
          </div>
        </div>
      </div>



      <div className="border rounded-md p-3 bg-card">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold mb-2">
          Checklist do roteiro
        </h4>
        <div className="space-y-2">
          {value.checklist.map((it: ProductionEquipItem, idx) => (
            <div key={it.key} className="flex items-center gap-2">
              <Checkbox
                id={`sc-${it.key}`}
                checked={it.checked}
                onCheckedChange={(v) => toggle(idx, !!v)}
              />
              <label
                htmlFor={`sc-${it.key}`}
                className={`text-sm cursor-pointer select-none ${it.checked ? "line-through text-muted-foreground" : ""}`}
              >
                {it.label}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
