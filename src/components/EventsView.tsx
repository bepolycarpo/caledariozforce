import { Instagram, MapPin, Calendar as CalendarIcon, Clock, Plus, User } from "lucide-react";
import type { EventItem } from "@/lib/events";
import { normalizeInstagram, instagramDisplay } from "@/lib/events";
import { Button } from "@/components/ui/button";

interface Props {
  events: EventItem[];
  onSelectEvent: (e: EventItem) => void;
  onCreate: () => void;
}

function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "long", year: "numeric" });
}

export function EventsView({ events, onSelectEvent, onCreate }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  const past = events.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));

  const renderCard = (ev: EventItem) => {
    const igUrl = normalizeInstagram(ev.instagram);
    return (
      <div
        key={ev.id}
        className="bg-card border rounded-lg p-4 hover:shadow-md transition cursor-pointer"
        onClick={() => onSelectEvent(ev)}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-base">{ev.title}</h3>
        </div>
        <div className="mt-2 grid sm:grid-cols-2 gap-1.5 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5"><CalendarIcon className="h-3.5 w-3.5" /> {formatDate(ev.date)}</div>
          {ev.time && <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {ev.time.slice(0, 5)}</div>}
          {ev.location && <div className="flex items-center gap-1.5 sm:col-span-2"><MapPin className="h-3.5 w-3.5" /> {ev.location}</div>}
          {igUrl && (
            <div className="flex items-center gap-1.5 sm:col-span-2">
              <Instagram className="h-3.5 w-3.5" />
              <a
                href={igUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-primary hover:underline"
              >
                {instagramDisplay(ev.instagram)}
              </a>
            </div>
          )}
          {ev.updated_by && <div className="flex items-center gap-1.5 sm:col-span-2 text-xs"><User className="h-3 w-3" /> Cadastrado por {ev.updated_by}</div>}
        </div>
        {ev.notes && <p className="mt-2 text-sm text-foreground/80 whitespace-pre-line">{ev.notes}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Eventos</h2>
        <Button onClick={onCreate} size="sm"><Plus className="h-4 w-4 mr-1.5" /> Novo evento</Button>
      </div>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Próximos ({upcoming.length})</h3>
        {upcoming.length === 0 ? (
          <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">Nenhum evento futuro cadastrado.</div>
        ) : (
          <div className="grid gap-3">{upcoming.map(renderCard)}</div>
        )}
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Anteriores ({past.length})</h3>
          <div className="grid gap-3 opacity-75">{past.map(renderCard)}</div>
        </section>
      )}
    </div>
  );
}
