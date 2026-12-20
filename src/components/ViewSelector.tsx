import { BookUser, Calendar, ChevronDown, LayoutGrid, Gauge, CalendarDays, ClipboardList, FileText, KeyRound, Lightbulb, List, Mail, Package, PartyPopper, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export type ViewMode =
  | "calendar"
  | "week"
  | "list"
  | "events"
  | "equipment"
  | "event-equipment"
  | "recipients"
  | "daily"
  | "contacts"
  | "links"
  | "ideas"
  | "scripts"
  | "bottlenecks";

interface Props {
  view: ViewMode;
  onChange: (v: ViewMode) => void;
}

type Tab = { value: ViewMode; label: string; shortLabel: string; icon: typeof Calendar; ariaLabel: string };

/** Visões do calendário: sempre primeiro, na ordem de uso. */
const CALENDAR_TABS: Tab[] = [
  { value: "calendar", label: "Mês", shortLabel: "Mês", icon: Calendar, ariaLabel: "Visualização mensal" },
  { value: "week", label: "Semana", shortLabel: "Semana", icon: CalendarDays, ariaLabel: "Visualização semanal" },
  { value: "list", label: "Lista", shortLabel: "Lista", icon: List, ariaLabel: "Visualização em lista" },
  { value: "bottlenecks", label: "Gargalos", shortLabel: "Gargalos", icon: Gauge, ariaLabel: "Gargalos de produção" },
];

/** Áreas de trabalho da equipe, em ordem alfabética. */
const AREA_TABS: Tab[] = ([
  { value: "contacts", label: "Contatos ZFORCE", shortLabel: "Contatos", icon: BookUser, ariaLabel: "Contatos ZFORCE" },
  { value: "links", label: "Links importantes", shortLabel: "Links", icon: KeyRound, ariaLabel: "Links importantes para a ZFORCE" },
  { value: "daily", label: "Dia a Dia ZFORCE", shortLabel: "Dia a Dia", icon: ClipboardList, ariaLabel: "Dia a Dia ZFORCE" },
  { value: "ideas", label: "Ideias Editoriais", shortLabel: "Ideias", icon: Lightbulb, ariaLabel: "Central de Ideias Editoriais" },
  { value: "scripts", label: "Roteiros", shortLabel: "Roteiros", icon: FileText, ariaLabel: "Roteiros importados do Google Docs" },
  { value: "recipients", label: "E-mails", shortLabel: "E-mails", icon: Mail, ariaLabel: "E-mails de notificação" },
  { value: "event-equipment", label: "Equip. Eventos", shortLabel: "Equip. Ev.", icon: Users2, ariaLabel: "Equipamentos ZFORCE por evento" },
  { value: "equipment", label: "Equipamentos ZFORCE", shortLabel: "Equip.", icon: Package, ariaLabel: "Equipamentos ZFORCE" },
  { value: "events", label: "Eventos", shortLabel: "Eventos", icon: PartyPopper, ariaLabel: "Eventos" },
] as Tab[]).sort((a, b) => a.shortLabel.localeCompare(b.shortLabel, "pt-BR"));

const TABS: Tab[] = [...CALENDAR_TABS, ...AREA_TABS];

export function ViewSelector({ view, onChange }: Props) {
  const renderTab = ({ value, shortLabel, icon: Icon, ariaLabel }: Tab) => (
    <Button
      key={value}
      variant={view === value ? "default" : "ghost"}
      size="sm"
      onClick={() => onChange(value)}
      className={`h-8 shrink-0 rounded-full transition-smooth ${view === value ? "shadow-premium-sm" : "hover:bg-background/60"}`}
      aria-label={ariaLabel}
      aria-pressed={view === value}
    >
      <Icon className="h-4 w-4 mr-1.5" /> <span className="whitespace-nowrap">{shortLabel}</span>
    </Button>
  );

  const activeArea = AREA_TABS.find((t) => t.value === view) ?? null;

  return (
    <>
      {/* Mobile: compact dropdown so all views are reachable in one tap */}
      <div className="sm:hidden w-full">
        <Select value={view} onValueChange={(v) => onChange(v as ViewMode)}>
          <SelectTrigger aria-label="Escolher visualização" className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Calendário</SelectLabel>
              {CALENDAR_TABS.map(({ value, label, icon: Icon }) => (
                <SelectItem key={value} value={value}>
                  <span className="inline-flex items-center gap-2"><Icon className="h-4 w-4" /> {label}</span>
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>Áreas da equipe</SelectLabel>
              {AREA_TABS.map(({ value, label, icon: Icon }) => (
                <SelectItem key={value} value={value}>
                  <span className="inline-flex items-center gap-2"><Icon className="h-4 w-4" /> {label}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {/* Tablet/desktop: uma linha só — visões do calendário + menu "Áreas" com o resto */}
      <div className="hidden sm:flex items-center gap-1 bg-muted/60 backdrop-blur-sm border border-border/60 rounded-full p-1 w-full shadow-xs overflow-x-auto">
        {CALENDAR_TABS.map(renderTab)}
        <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={activeArea ? "default" : "ghost"}
              size="sm"
              className={`h-8 shrink-0 rounded-full ${activeArea ? "shadow-premium-sm" : "hover:bg-background/60"}`}
              aria-label="Áreas da equipe"
            >
              {activeArea ? <activeArea.icon className="h-4 w-4 mr-1.5" /> : <LayoutGrid className="h-4 w-4 mr-1.5" />}
              <span className="whitespace-nowrap">{activeArea ? activeArea.label : "Áreas"}</span>
              <ChevronDown className="h-3.5 w-3.5 ml-1 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {AREA_TABS.map(({ value, label, icon: Icon }) => (
              <DropdownMenuItem key={value} onSelect={() => onChange(value)} className={view === value ? "bg-accent" : ""}>
                <Icon className="h-4 w-4 mr-2" /> {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

    </>
  );
}
