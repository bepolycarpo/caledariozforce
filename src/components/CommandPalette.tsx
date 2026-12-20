import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Calendar, CalendarDays, CheckCircle2, ClipboardList, FileSpreadsheet, List, LogOut, Package, PartyPopper, Plus, Printer, Shield, Target, User, Users2 } from "lucide-react";
import type { Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";

type ViewMode = "calendar" | "week" | "list" | "events" | "equipment" | "event-equipment" | "recipients" | "daily";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  posts: Post[];
  events: EventItem[];
  isAdmin: boolean;
  onNewPost: () => void;
  onNewEvent: () => void;
  onOpenPost: (p: Post) => void;
  onOpenEvent: (e: EventItem) => void;
  onChangeView: (v: ViewMode) => void;
  onGoToday: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  onSignOut: () => void;
}

export function CommandPalette({
  open, onOpenChange, posts, events, isAdmin,
  onNewPost, onNewEvent, onOpenPost, onOpenEvent,
  onChangeView, onGoToday, onExportCsv, onPrint, onSignOut,
}: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filteredPosts = useMemo(() => {
    const q = query.toLowerCase().trim();
    const src = q
      ? posts.filter((p) => [p.title, p.campaign, p.owner, p.type, p.status].filter(Boolean).join(" ").toLowerCase().includes(q))
      : [...posts].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return src.slice(0, 8);
  }, [posts, query]);

  const filteredEvents = useMemo(() => {
    const q = query.toLowerCase().trim();
    const src = q
      ? events.filter((e) => [e.title, e.location].filter(Boolean).join(" ").toLowerCase().includes(q))
      : [...events].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return src.slice(0, 5);
  }, [events, query]);

  const run = (fn: () => void) => { onOpenChange(false); setTimeout(fn, 30); };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Buscar postagens, eventos ou pular para uma seção…"
      />
      <CommandList>
        <CommandEmpty>Nada encontrado.</CommandEmpty>

        <CommandGroup heading="Ações">
          <CommandItem onSelect={() => run(onNewPost)}>
            <Plus className="mr-2 h-4 w-4" /> Nova postagem
            <span className="ml-auto text-xs text-muted-foreground">N</span>
          </CommandItem>
          <CommandItem onSelect={() => run(onNewEvent)}>
            <PartyPopper className="mr-2 h-4 w-4" /> Novo evento
          </CommandItem>
          <CommandItem onSelect={() => run(onGoToday)}>
            <CalendarDays className="mr-2 h-4 w-4" /> Ir para hoje
          </CommandItem>
          <CommandItem onSelect={() => run(onExportCsv)}>
            <FileSpreadsheet className="mr-2 h-4 w-4" /> Exportar CSV
          </CommandItem>
          <CommandItem onSelect={() => run(onPrint)}>
            <Printer className="mr-2 h-4 w-4" /> Imprimir
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Visualizações">
          <CommandItem onSelect={() => run(() => onChangeView("calendar"))}>
            <Calendar className="mr-2 h-4 w-4" /> Calendário
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("week"))}>
            <CalendarDays className="mr-2 h-4 w-4" /> Semana
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("list"))}>
            <List className="mr-2 h-4 w-4" /> Lista
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("events"))}>
            <PartyPopper className="mr-2 h-4 w-4" /> Eventos
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("daily"))}>
            <ClipboardList className="mr-2 h-4 w-4" /> Dia a Dia ZFORCE
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("equipment"))}>
            <Package className="mr-2 h-4 w-4" /> Equipamentos
          </CommandItem>
          <CommandItem onSelect={() => run(() => onChangeView("recipients"))}>
            <Users2 className="mr-2 h-4 w-4" /> Destinatários
          </CommandItem>
        </CommandGroup>

        {filteredPosts.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Postagens">
              {filteredPosts.map((p) => (
                <CommandItem key={p.id} value={`post-${p.id}-${p.title}`} onSelect={() => run(() => onOpenPost(p))}>
                  <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span className="truncate">{p.title || "(sem título)"}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{p.date}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {filteredEvents.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Eventos">
              {filteredEvents.map((e) => (
                <CommandItem key={e.id} value={`event-${e.id}-${e.title}`} onSelect={() => run(() => onOpenEvent(e))}>
                  <PartyPopper className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span className="truncate">{e.title}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{e.date}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Navegação">
          <CommandItem onSelect={() => run(() => navigate("/perfil"))}>
            <User className="mr-2 h-4 w-4" /> Meu perfil
          </CommandItem>
          <CommandItem onSelect={() => run(() => navigate("/operacoes"))}>
            <Target className="mr-2 h-4 w-4" /> Central de Operações
          </CommandItem>
          <CommandItem onSelect={() => run(() => navigate("/checklists"))}>
            <ClipboardList className="mr-2 h-4 w-4" /> Checklists de hoje
          </CommandItem>
          <CommandItem onSelect={() => run(() => navigate("/checklists/meu"))}>
            <CheckCircle2 className="mr-2 h-4 w-4" /> Meu Checklist
          </CommandItem>
          {isAdmin && (
            <CommandItem onSelect={() => run(() => navigate("/usuarios"))}>
              <Shield className="mr-2 h-4 w-4" /> Gerenciar usuários
            </CommandItem>
          )}
          <CommandItem onSelect={() => run(onSignOut)}>
            <LogOut className="mr-2 h-4 w-4" /> Sair
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
