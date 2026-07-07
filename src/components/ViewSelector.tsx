import { Calendar, CalendarDays, ClipboardList, List, Mail, Package, PartyPopper, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ViewMode =
  | "calendar"
  | "week"
  | "list"
  | "events"
  | "equipment"
  | "event-equipment"
  | "recipients"
  | "daily";

interface Props {
  view: ViewMode;
  onChange: (v: ViewMode) => void;
}

const TABS: Array<{ value: ViewMode; label: string; icon: typeof Calendar; ariaLabel: string }> = [
  { value: "calendar", label: "Mês", icon: Calendar, ariaLabel: "Visualização mensal" },
  { value: "week", label: "Semana", icon: CalendarDays, ariaLabel: "Visualização semanal" },
  { value: "list", label: "Lista", icon: List, ariaLabel: "Visualização em lista" },
  { value: "events", label: "Eventos", icon: PartyPopper, ariaLabel: "Eventos" },
  { value: "daily", label: "Dia a Dia ZForce", icon: ClipboardList, ariaLabel: "Dia a Dia ZForce" },
  { value: "equipment", label: "Equipamentos ZForce", icon: Package, ariaLabel: "Equipamentos ZForce" },
  { value: "event-equipment", label: "Equip. Eventos", icon: Users2, ariaLabel: "Equipamentos ZForce por evento" },
  { value: "recipients", label: "E-mails", icon: Mail, ariaLabel: "E-mails de notificação" },
];

export function ViewSelector({ view, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 bg-muted rounded-md p-1 overflow-x-auto max-w-full">
      {TABS.map(({ value, label, icon: Icon, ariaLabel }) => (
        <Button
          key={value}
          variant={view === value ? "default" : "ghost"}
          size="sm"
          onClick={() => onChange(value)}
          className="h-8 shrink-0"
          aria-label={ariaLabel}
          aria-pressed={view === value}
        >
          <Icon className="h-4 w-4 mr-1.5" /> {label}
        </Button>
      ))}
    </div>
  );
}
