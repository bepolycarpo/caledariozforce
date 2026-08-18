import { CalendarDays, Menu, Plus, Sparkles, Ticket, type LucideIcon } from "lucide-react";
import { CreateNewMenu, type CreateNewKind } from "@/components/CreateNewMenu";
import type { ViewMode } from "@/components/ViewSelector";

interface Props {
  view: ViewMode;
  onChangeView: (v: ViewMode) => void;
  onGoToday: () => void;
  onOpenMenu: () => void;
  onCreateNew: (kind: CreateNewKind) => void;
}

/**
 * Bottom navigation mobile — 5 slots com o botão central "Criar" em destaque.
 * Aparece só em telas < md. Substitui o antigo FAB solto.
 */
export function MobileBottomNav({
  view,
  onChangeView,
  onGoToday,
  onOpenMenu,
  onCreateNew,
}: Props) {
  const items = [
    {
      key: "today",
      label: "Hoje",
      icon: Sparkles,
      active: false,
      onClick: () => {
        onChangeView("week");
        onGoToday();
      },
    },
    {
      key: "agenda",
      label: "Agenda",
      icon: CalendarDays,
      active: view === "calendar" || view === "week" || view === "list",
      onClick: () => onChangeView("calendar"),
    },
  ];

  const trailing = [
    {
      key: "inventory",
      label: "Inventário",
      icon: Ticket,
      active: view === "equipment",
      onClick: () => onChangeView("equipment"),
    },
    {
      key: "menu",
      label: "Menu",
      icon: Menu,
      active: false,
      onClick: onOpenMenu,
    },
  ];

  return (
    <nav
      aria-label="Navegação inferior"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 no-print"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto max-w-md">
        <div className="mx-2 mb-2 rounded-2xl border border-border/70 bg-card/85 backdrop-blur-xl shadow-premium-lg grid grid-cols-5 items-end">
          {items.map((it) => (
            <NavButton key={it.key} {...it} />
          ))}

          {/* Center: Criar */}
          <div className="flex items-start justify-center -mt-5">
            <CreateNewMenu onSelect={onCreateNew}>
              <button
                type="button"
                aria-label="Criar novo"
                className="h-14 w-14 rounded-2xl bg-gradient-brand text-white shadow-glow shadow-premium-lg flex items-center justify-center active:scale-95 transition-transform border border-white/10"
              >
                <Plus className="h-6 w-6" />
              </button>
            </CreateNewMenu>
          </div>

          {trailing.map((it) => (
            <NavButton key={it.key} {...it} />
          ))}
        </div>
      </div>
    </nav>
  );
}

function NavButton({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-11 text-[10px] font-semibold transition-colors ${
        active ? "text-primary" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? "drop-shadow-[0_0_6px_hsl(var(--primary)/0.55)]" : ""}`} aria-hidden="true" />
      <span className="leading-none">{label}</span>
    </button>
  );
}
