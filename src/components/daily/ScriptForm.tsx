import { useEffect, useMemo, useState } from "react";
import { Mail, UserCheck, Check, Scissors, Video as VideoIcon, FileText, Clock, ListChecks, PenLine, Users, CheckCircle2, Link2, ExternalLink } from "lucide-react";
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
  scriptId?: string;
  invitedByName?: string;
}

type LinkedPost = { id: string; title: string; date: string; status: string | null; type: string | null };

export function ScriptForm({ value, onChange, scriptTitle, scriptDate, scriptId, invitedByName }: Props) {
  const { profiles, loading } = useApprovedProfiles();
  const [sending, setSending] = useState(false);
  const [linkedPosts, setLinkedPosts] = useState<LinkedPost[]>([]);

  useEffect(() => {
    if (!scriptId) { setLinkedPosts([]); return; }
    let cancelled = false;
    supabase
      .from("posts")
      .select("id, title, date, status, type")
      .eq("script_id", scriptId)
      .order("date", { ascending: true })
      .then(({ data }) => {
        if (!cancelled && data) setLinkedPosts(data as LinkedPost[]);
      });
    return () => { cancelled = true; };
  }, [scriptId]);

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

  const wordCount = (value.script_text ?? "").trim().split(/\s+/).filter(Boolean).length;
  const readMin = wordCount > 0 ? Math.max(1, Math.round(wordCount / 150)) : 0;
  const checklistDone = value.checklist.filter((c) => c.checked).length;
  const checklistTotal = value.checklist.length;
  const checklistPct = checklistTotal ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  // Timeline das fases
  const phaseRoteiro = { done: !!value.script_text?.trim(), label: "Roteiro", date: scriptDate };
  const phaseGravacao = { done: !!value.recording_date, label: "Gravação", date: value.recording_date };
  const phaseEdicao = { done: !!value.edited, label: "Edição", date: value.edited_date };

  return (
    <div className="space-y-6">
      {/* ————— TIMELINE DE FASES ————— */}
      <div className="rounded-xl border bg-gradient-to-br from-card to-muted/30 p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
            Fluxo do vídeo
          </h4>
          <Badge variant="outline" className="font-normal text-[10px]">
            Sincroniza com o calendário
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { ...phaseRoteiro, icon: PenLine, color: "violet" },
            { ...phaseGravacao, icon: VideoIcon, color: "amber" },
            { ...phaseEdicao, icon: Scissors, color: "emerald" },
          ].map((ph, i, arr) => (
            <div key={ph.label} className="flex-1 flex items-center gap-1.5">
              <div className="flex flex-col items-center gap-1 flex-1">
                <div
                  className={cn(
                    "h-10 w-10 rounded-full flex items-center justify-center border-2 transition-colors",
                    ph.done
                      ? ph.color === "violet" ? "bg-violet-500/15 border-violet-500 text-violet-600 dark:text-violet-400"
                      : ph.color === "amber" ? "bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400"
                      : "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                      : "bg-muted/50 border-dashed border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {ph.done ? <CheckCircle2 className="h-5 w-5" /> : <ph.icon className="h-4 w-4" />}
                </div>
                <div className="text-center">
                  <div className={cn("text-xs font-medium", ph.done ? "text-foreground" : "text-muted-foreground")}>
                    {ph.label}
                  </div>
                  {ph.date && (
                    <div className="text-[10px] text-muted-foreground tabular-nums">{ph.date}</div>
                  )}
                </div>
              </div>
              {i < arr.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 flex-1 rounded-full -mt-6 transition-colors",
                    arr[i + 1].done ? "bg-gradient-to-r from-primary/40 to-primary/60" : "bg-border",
                  )}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ————— ROTEIRO (texto) ————— */}
      <section className="space-y-2">
        <div className="flex items-end justify-between gap-2">
          <div>
            <Label htmlFor="script_text" className="flex items-center gap-1.5 text-sm font-semibold">
              <FileText className="h-4 w-4 text-violet-500" />
              Roteiro
            </Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              O texto completo que será falado no vídeo.
            </p>
          </div>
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
          className="font-mono text-sm leading-relaxed resize-y"
          placeholder={`Escreva aqui o roteiro/fala completa.\n\nEx.:\nINTRO — 0:00\n"E aí galera, bem-vindos ao..."\n\nCORPO — 0:30\n...\n\nCTA — final\n"Se inscreva no canal e ativa o sininho..."`}
        />
        <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3 tabular-nums">
            <span>{wordCount} palavras</span>
            {readMin > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />~{readMin} min de leitura
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="duration" className="text-[11px] text-muted-foreground">
              Duração estimada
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
              className="h-7 w-20 text-xs"
              placeholder="min"
            />
          </div>
        </div>
      </section>

      {/* ————— ELENCO ————— */}
      <section className="rounded-xl border bg-card overflow-hidden">
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h4 className="text-sm font-semibold leading-none">Elenco</h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Quem vai atuar neste vídeo?
                {actorIds.length > 0 && (
                  <span className="ml-1 text-foreground/70">· {actorIds.length} selecionado{actorIds.length > 1 ? "s" : ""}</span>
                )}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant={pendingInvites.length > 0 ? "default" : "outline"}
            onClick={sendInvites}
            disabled={sending || pendingInvites.length === 0}
          >
            <Mail className="h-3.5 w-3.5 mr-1.5" />
            {sending
              ? "Enviando…"
              : pendingInvites.length > 0
                ? `Convidar ${pendingInvites.length}`
                : "Todos convidados"}
          </Button>
        </header>

        <div className="p-2">
          {loading ? (
            <p className="text-xs text-muted-foreground px-2 py-3">Carregando membros…</p>
          ) : profiles.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-3">Nenhum membro cadastrado.</p>
          ) : (
            <div className="space-y-0.5 max-h-64 overflow-y-auto">
              {profiles.map((p) => {
                const checked = actorIds.includes(p.id);
                const notified = notifiedIds.includes(p.id);
                const initials = (p.display_name || p.email || "?")
                  .split(/\s+/)
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                return (
                  <label
                    key={p.id}
                    className={cn(
                      "flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors",
                      checked ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/60",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => toggleActor(p.id, !!v)}
                    />
                    <div className={cn(
                      "h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0",
                      checked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}>
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate font-medium">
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
                    {checked && !notified && (
                      <Badge variant="outline" className="text-[10px] font-normal text-amber-600 dark:text-amber-400 border-amber-500/40">
                        pendente
                      </Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ————— POSTAGENS VINCULADAS ————— */}
      {scriptId && (
        <section className="rounded-xl border bg-card overflow-hidden">
          <header className="flex items-center justify-between gap-2 px-4 py-3 border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Link2 className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h4 className="text-sm font-semibold leading-none">Postagens vinculadas</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {linkedPosts.length === 0
                    ? "Nenhuma postagem usa este roteiro ainda."
                    : `${linkedPosts.length} postagem(ns) referenciando este roteiro.`}
                </p>
              </div>
            </div>
          </header>
          {linkedPosts.length > 0 && (
            <ul className="divide-y">
              {linkedPosts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                      <span className="tabular-nums">{p.date}</span>
                      {p.type && <span>· {p.type}</span>}
                      {p.status && <span>· {p.status}</span>}
                    </div>
                  </div>
                  <a
                    href={`/?post=${p.id}`}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    Abrir <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ————— FASES (detalhes / ação) ————— */}
      <section className="rounded-xl border bg-card overflow-hidden">
        <header className="px-4 py-3 border-b bg-muted/30">
          <h4 className="text-sm font-semibold leading-none">Marcos de produção</h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Cada marco cria ou atualiza um evento no calendário.
          </p>
        </header>

        <div className="divide-y">
          {/* Gravação */}
          <div className="flex items-start gap-3 p-4">
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
              <VideoIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0 text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium">Gravação</span>
                {value.recording_date && (
                  <Badge variant="secondary" className="text-[10px] gap-1 font-normal">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" /> gravado
                  </Badge>
                )}
              </div>
              {value.recording_date ? (
                <>
                  <p className="text-xs text-muted-foreground mt-1">
                    Gravado em <strong className="text-foreground">{value.recording_date}</strong>. Evento 🎬 criado no calendário.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Label htmlFor="rec_date" className="text-xs text-muted-foreground">Data</Label>
                    <Input
                      id="rec_date"
                      type="date"
                      value={value.recording_date ?? ""}
                      onChange={(e) => onChange({ ...value, recording_date: e.target.value || null })}
                      className="h-8 w-44"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => onChange({ ...value, recording_date: null, recording_calendar_event_id: null })}
                    >
                      Desmarcar
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground mt-1">
                    Marque manualmente ou pelo checklist "Dia de Gravação" — em ambos os casos gera o evento 🎬 no calendário.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Label htmlFor="rec_date" className="text-xs text-muted-foreground">Data</Label>
                    <Input
                      id="rec_date"
                      type="date"
                      value=""
                      onChange={(e) => e.target.value && onChange({ ...value, recording_date: e.target.value })}
                      className="h-8 w-44"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => onChange({ ...value, recording_date: scriptDate ?? new Date().toISOString().slice(0, 10) })}
                    >
                      Marcar como gravado
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>


          {/* Edição */}
          <div className="flex items-start gap-3 p-4">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
              <Scissors className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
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
                <span className="font-medium">Edição concluída</span>
              </label>
              <p className="text-xs text-muted-foreground mt-1 ml-6">
                Cria um evento ✂️ no calendário na data indicada.
              </p>
              {value.edited && (
                <div className="flex items-center gap-2 mt-2 ml-6 animate-fade-in">
                  <Label htmlFor="edited_date" className="text-xs text-muted-foreground">
                    Data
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
      </section>

      {/* ————— CHECKLIST ————— */}
      <section className="rounded-xl border bg-card overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <ListChecks className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h4 className="text-sm font-semibold leading-none">Checklist do roteiro</h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {checklistDone} de {checklistTotal} concluídos
              </p>
            </div>
          </div>
          <div className="w-32">
            <Progress value={checklistPct} className="h-2" />
          </div>
        </header>
        <div className="p-3 space-y-1">
          {value.checklist.map((it: ProductionEquipItem, idx) => (
            <label
              key={it.key}
              htmlFor={`sc-${it.key}`}
              className={cn(
                "flex items-center gap-3 px-2 py-2 rounded-lg cursor-pointer transition-colors",
                it.checked ? "bg-emerald-500/5 hover:bg-emerald-500/10" : "hover:bg-muted/60",
              )}
            >
              <Checkbox
                id={`sc-${it.key}`}
                checked={it.checked}
                onCheckedChange={(v) => toggle(idx, !!v)}
              />
              <span
                className={cn(
                  "text-sm select-none flex-1",
                  it.checked && "line-through text-muted-foreground",
                )}
              >
                {it.label}
              </span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

