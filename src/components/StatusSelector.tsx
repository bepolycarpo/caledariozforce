import { useMemo, useState, useEffect } from "react";
import {
  Play,
  Wrench,
  Eye,
  Edit3,
  Palette,
  ListTodo,
  CheckCircle2,
  Share2,
  CalendarCheck,
  CheckCheck,
  Check,
  type LucideIcon,
} from "lucide-react";
import { POST_STATUSES, STATUS_CATEGORIES, normalizeStatus } from "@/lib/posts";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const ICON_BY_STATUS: Record<string, LucideIcon> = {
  para_comecar: Play,
  para_reparar: Wrench,
  para_gravar: Eye,
  para_editar: Edit3,
  criando_arte: Palette,
  para_revisar: ListTodo,
  editado: CheckCircle2,
  separado: Share2,
  programado: CalendarCheck,
  finalizado: CheckCheck,
};

const HINT_BY_STATUS: Record<string, string> = {
  para_comecar: "Ideia registrada, aguardando início",
  para_reparar: "Precisa de ajustes antes de seguir",
  para_gravar: "Pronto para gravar o conteúdo",
  para_editar: "Material bruto na fila de edição",
  criando_arte: "Capa, thumb ou arte em produção",
  para_revisar: "Aguardando aprovação",
  editado: "Edição concluída, pronto para separar",
  separado: "Arquivos prontos para publicar",
  programado: "Agendado na plataforma",
  finalizado: "Publicado e encerrado",
};

/**
 * Seletor de status em abas por categoria (Produção / Refinamento / Finalização).
 * Cada opção mostra ícone, rótulo e uma dica curta, com estado ativo claro.
 * Substitui o layout antigo de chips soltos, dando hierarquia e reduzindo ruído visual.
 */
export function StatusSelector({ value, onChange }: Props) {
  const normalized = normalizeStatus(value);
  const activeCategory = useMemo(
    () => POST_STATUSES.find((s) => s.value === normalized)?.category ?? "producao",
    [normalized],
  );
  const [tab, setTab] = useState<string>(activeCategory);

  // Sincroniza aba com status selecionado quando ele muda por fora
  useEffect(() => {
    setTab(activeCategory);
  }, [activeCategory]);

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList className="grid w-full grid-cols-3 h-auto p-1">
        {STATUS_CATEGORIES.map((cat) => {
          const count = POST_STATUSES.filter((s) => s.category === cat.id).length;
          const hasActive = POST_STATUSES.some(
            (s) => s.category === cat.id && s.value === normalized,
          );
          return (
            <TabsTrigger
              key={cat.id}
              value={cat.id}
              className="flex flex-col gap-0.5 py-2 data-[state=active]:shadow-sm"
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: cat.accent }}
                />
                {cat.label}
                {hasActive && (
                  <span className="ml-0.5 h-1 w-1 rounded-full bg-primary" aria-hidden />
                )}
              </span>
              <span className="text-[10px] text-muted-foreground">{count} etapas</span>
            </TabsTrigger>
          );
        })}
      </TabsList>

      {STATUS_CATEGORIES.map((cat) => {
        const items = POST_STATUSES.filter((s) => s.category === cat.id);
        return (
          <TabsContent key={cat.id} value={cat.id} className="mt-3">
            <div
              role="radiogroup"
              aria-label={`Selecionar status em ${cat.label}`}
              className="grid gap-2 sm:grid-cols-2"
            >
              {items.map((s) => {
                const Icon = ICON_BY_STATUS[s.value] ?? Play;
                const active = normalized === s.value;
                const tint = `hsl(var(--${s.color}))`;
                return (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange(s.value)}
                    className={cn(
                      "group relative flex items-start gap-3 rounded-lg border p-3 text-left transition-all",
                      "hover:border-border hover:bg-accent/40",
                      active
                        ? "border-transparent bg-accent shadow-sm"
                        : "border-border/60 bg-card/40",
                    )}
                    style={
                      active
                        ? {
                            borderColor: tint,
                            boxShadow: `0 0 0 1px ${tint}, 0 4px 16px -8px ${tint}`,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                      style={{
                        backgroundColor: `color-mix(in oklab, ${tint} 15%, transparent)`,
                        color: tint,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {s.label}
                        </span>
                        {active && (
                          <Check
                            className="h-4 w-4 shrink-0"
                            style={{ color: tint }}
                            aria-hidden
                          />
                        )}
                      </span>
                      <span className="text-[11px] leading-snug text-muted-foreground">
                        {HINT_BY_STATUS[s.value]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
