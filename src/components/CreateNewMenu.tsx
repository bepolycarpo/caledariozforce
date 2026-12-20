import { useState, type ReactNode } from "react";
import {
  Calendar,
  FileText,
  Link2,
  ListChecks,
  Mic,
  Plus,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

export type CreateNewKind = "post" | "podcast" | "event" | "daily" | "contact" | "link";

interface Props {
  onSelect: (kind: CreateNewKind) => void;
  children: ReactNode;
}

type Item = {
  kind: CreateNewKind;
  label: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  bg: string;
  shortcut?: string;
};

const ITEMS: Item[] = [
  {
    kind: "post",
    label: "Postagem",
    description: "Novo conteúdo para o calendário editorial",
    icon: FileText,
    accent: "text-primary",
    bg: "bg-primary/10 border-primary/25",
    shortcut: "N",
  },
  {
    kind: "podcast",
    label: "Podcast",
    description: "Gravação, edição e publicação",
    icon: Mic,
    accent: "text-[hsl(var(--type-podcast))]",
    bg: "bg-[hsl(var(--type-podcast))]/10 border-[hsl(var(--type-podcast))]/25",
  },
  {
    kind: "event",
    label: "Evento",
    description: "Programar um evento ZFORCE",
    icon: Calendar,
    accent: "text-warning",
    bg: "bg-warning/10 border-warning/25",
  },
  {
    kind: "daily",
    label: "Item do Dia a Dia",
    description: "Produção, roteiro ou dia de gravação",
    icon: ListChecks,
    accent: "text-success",
    bg: "bg-success/10 border-success/25",
  },
  {
    kind: "contact",
    label: "Contato",
    description: "Adicionar pessoa à agenda",
    icon: UserPlus,
    accent: "text-[hsl(var(--status-editando))]",
    bg: "bg-[hsl(var(--status-editando))]/10 border-[hsl(var(--status-editando))]/25",
  },
  {
    kind: "link",
    label: "Link importante",
    description: "Guardar link, credencial ou pasta",
    icon: Link2,
    accent: "text-[hsl(var(--status-edicao-finalizada))]",
    bg: "bg-[hsl(var(--status-edicao-finalizada))]/10 border-[hsl(var(--status-edicao-finalizada))]/25",
  },
];

export function CreateNewMenu({ onSelect, children }: Props) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  const handle = (kind: CreateNewKind) => {
    setOpen(false);
    // slight delay so the sheet/dropdown close animation doesn't fight the dialog opening
    setTimeout(() => onSelect(kind), 60);
  };

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{children}</SheetTrigger>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl border-t border-border/70 p-0 max-h-[85vh]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-muted-foreground/25" aria-hidden />
          <SheetHeader className="px-5 pt-4 pb-2 text-left">
            <SheetTitle className="font-display text-lg flex items-center gap-2">
              <span className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-gradient-brand text-white shadow-glow">
                <Plus className="h-4 w-4" aria-hidden />
              </span>
              Criar novo
            </SheetTitle>
            <p className="text-[12px] text-muted-foreground">O que você quer adicionar hoje?</p>
          </SheetHeader>

          <div className="px-3 pb-4 grid gap-1.5">
            {ITEMS.map((it) => {
              const Icon = it.icon;
              return (
                <button
                  key={it.kind}
                  type="button"
                  onClick={() => handle(it.kind)}
                  className="w-full flex items-center gap-3 rounded-2xl border border-border/60 bg-card hover:bg-accent/50 active:scale-[0.99] transition-all p-3 text-left"
                >
                  <span
                    className={`inline-flex items-center justify-center h-11 w-11 rounded-xl border ${it.bg} ${it.accent} shrink-0`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[14px] leading-tight">{it.label}</span>
                    <span className="block text-[11.5px] text-muted-foreground truncate mt-0.5">
                      {it.description}
                    </span>
                  </span>
                  <Plus className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-72 p-1.5 border-border/70 surface-glass shadow-premium-lg"
      >
        <DropdownMenuLabel className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Criar novo
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />
        {ITEMS.map((it) => {
          const Icon = it.icon;
          return (
            <DropdownMenuItem
              key={it.kind}
              onSelect={(e) => {
                e.preventDefault();
                handle(it.kind);
              }}
              className="gap-3 rounded-lg px-2 py-2 cursor-pointer focus:bg-accent/70"
            >
              <span
                className={`inline-flex items-center justify-center h-9 w-9 rounded-lg border ${it.bg} ${it.accent} shrink-0`}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[13px] leading-tight">{it.label}</span>
                <span className="block text-[11px] text-muted-foreground truncate mt-0.5">
                  {it.description}
                </span>
              </span>
              {it.shortcut && (
                <kbd className="text-[10px] font-mono bg-muted/70 border border-border/60 rounded px-1.5 py-0.5 text-muted-foreground">
                  {it.shortcut}
                </kbd>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
