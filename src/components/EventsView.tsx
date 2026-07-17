import { useMemo, useState } from "react";
import {
  CalendarClock, CalendarDays, Download, ExternalLink, Filter, FilterX, Grid3x3,
  Instagram, LayoutList, MapPin, Phone, Plus, Search, Ticket, Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  EVENT_CATEGORY_META, EVENT_STATUS_META, EVENT_FORMAT_META,
  buildMapUrl, countdownLabel, daysUntil, downloadICS, effectiveStatus,
  formatEventDateRange, fullLocation, instagramDisplay, normalizeInstagram,
  telUrl, whatsappUrl,
  type EventCategory, type EventFormat, type EventItem, type EventStatus,
} from "@/lib/events";

interface Props {
  events: EventItem[];
  onSelectEvent: (e: EventItem) => void;
  onCreate: () => void;
}

type Range = "all" | "upcoming" | "today" | "week" | "month" | "past";
type ViewMode = "grid" | "list";

function todayISO() { return new Date().toISOString().slice(0, 10); }
function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return dt.toISOString().slice(0, 10);
}

export function EventsView({ events, onSelectEvent, onCreate }: Props) {
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<Range>("upcoming");
  const [category, setCategory] = useState<EventCategory | "all">("all");
  const [format, setFormat] = useState<EventFormat | "all">("all");
  const [status, setStatus] = useState<EventStatus | "all">("all");
  const [city, setCity] = useState<string>("all");
  const [view, setView] = useState<ViewMode>("grid");

  const today = todayISO();

  const cities = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => e.city && set.add(e.city));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [events]);

  const kpis = useMemo(() => {
    const upcoming = events.filter((e) => (e.end_date ?? e.date) >= today);
    const todayList = events.filter((e) => e.date <= today && (e.end_date ?? e.date) >= today);
    const monthEnd = addDays(today, 30);
    const next30 = upcoming.filter((e) => e.date <= monthEnd);
    return {
      total: events.length,
      upcoming: upcoming.length,
      today: todayList.length,
      next30: next30.length,
    };
  }, [events, today]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const inRange = (e: EventItem) => {
      const finalDay = e.end_date ?? e.date;
      if (range === "all") return true;
      if (range === "upcoming") return finalDay >= today;
      if (range === "past") return finalDay < today;
      if (range === "today") return e.date <= today && finalDay >= today;
      if (range === "week") return finalDay >= today && e.date <= addDays(today, 7);
      if (range === "month") return finalDay >= today && e.date <= addDays(today, 30);
      return true;
    };
    return events
      .filter(inRange)
      .filter((e) => category === "all" || e.category === category)
      .filter((e) => format === "all" || e.format === format)
      .filter((e) => status === "all" || effectiveStatus(e) === status)
      .filter((e) => city === "all" || e.city === city)
      .filter((e) => {
        if (!s) return true;
        return (
          e.title.toLowerCase().includes(s)
          || (e.venue ?? "").toLowerCase().includes(s)
          || (e.city ?? "").toLowerCase().includes(s)
          || (e.notes ?? "").toLowerCase().includes(s)
          || (e.tags ?? []).some((t) => t.toLowerCase().includes(s))
        );
      })
      .sort((a, b) => {
        const past = range === "past";
        const cmp = a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");
        return past ? -cmp : cmp;
      });
  }, [events, range, category, format, status, city, search, today]);

  const filtersActive =
    search.trim() !== "" || category !== "all" || format !== "all" || status !== "all" || city !== "all";

  const clearFilters = () => {
    setSearch(""); setCategory("all"); setFormat("all"); setStatus("all"); setCity("all");
  };

  // ---------- CARD ----------
  const renderCard = (ev: EventItem) => {
    const cat = EVENT_CATEGORY_META[ev.category ?? "outro"];
    const CatIcon = cat.icon;
    const fmt = EVENT_FORMAT_META[ev.format ?? "presencial"];
    const FmtIcon = fmt.icon;
    const st = EVENT_STATUS_META[effectiveStatus(ev)];
    const igUrl = normalizeInstagram(ev.instagram);
    const mapUrl = buildMapUrl(ev);
    const wa = whatsappUrl(ev.contact_phone);
    const tel = telUrl(ev.contact_phone);
    const days = daysUntil(ev.date);
    const isPast = (ev.end_date ?? ev.date) < today;

    return (
      <div
        key={ev.id}
        className={`bg-card border rounded-lg overflow-hidden hover:shadow-md transition cursor-pointer group flex flex-col ${isPast ? "opacity-80" : ""}`}
        onClick={() => onSelectEvent(ev)}
      >
        {/* Cover */}
        <div className="relative aspect-[16/9] bg-muted overflow-hidden">
          {ev.cover_url ? (
            <img src={ev.cover_url} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${cat.color}, ${cat.color}44)` }}
            >
              <CatIcon className="h-14 w-14 text-white/90" aria-hidden />
            </div>
          )}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
            <Badge className="gap-1 border-0 text-white" style={{ backgroundColor: cat.color }}>
              <CatIcon className="h-3 w-3" /> {cat.label}
            </Badge>
            <Badge variant="secondary" className={`gap-1 border-0 ${st.className}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} aria-hidden /> {st.label}
            </Badge>
          </div>
          {!isPast && (
            <div className="absolute top-2 right-2 bg-background/85 backdrop-blur-sm border rounded-md px-2 py-0.5 text-[11px] font-medium">
              {countdownLabel(ev.date)}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col gap-2">
          <h3 className="font-semibold text-base leading-tight line-clamp-2">{ev.title}</h3>

          <div className="text-sm text-muted-foreground flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{formatEventDateRange(ev)}</span>
          </div>

          {(ev.venue || ev.city || ev.location) && (
            <div className="text-sm text-muted-foreground flex items-start gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{fullLocation(ev) || ev.location}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5">
              <FmtIcon className="h-3 w-3" /> {fmt.label}
            </span>
            {ev.is_free ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 font-medium">
                Gratuito
              </span>
            ) : ev.price_info ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5">
                <Ticket className="h-3 w-3" /> {ev.price_info}
              </span>
            ) : null}
            {ev.capacity != null && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5">
                <Users className="h-3 w-3" /> {ev.capacity.toLocaleString("pt-BR")}
              </span>
            )}
          </div>

          {ev.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {ev.tags.slice(0, 4).map((t) => (
                <span key={t} className="text-[10px] uppercase tracking-wide bg-accent/60 text-accent-foreground rounded px-1.5 py-0.5">#{t}</span>
              ))}
              {ev.tags.length > 4 && <span className="text-[10px] text-muted-foreground">+{ev.tags.length - 4}</span>}
            </div>
          )}

          {ev.notes && <p className="text-sm text-foreground/80 line-clamp-2 mt-1">{ev.notes}</p>}

          {/* Quick actions */}
          <div className="mt-auto pt-2 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {mapUrl && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                <a href={mapUrl} target="_blank" rel="noopener noreferrer"><MapPin className="h-3 w-3 mr-1" /> Mapa</a>
              </Button>
            )}
            {ev.ticket_url && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                <a href={ev.ticket_url} target="_blank" rel="noopener noreferrer"><Ticket className="h-3 w-3 mr-1" /> Ingresso</a>
              </Button>
            )}
            {ev.event_url && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                <a href={ev.event_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3 w-3 mr-1" /> Site</a>
              </Button>
            )}
            {igUrl && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                <a href={igUrl} target="_blank" rel="noopener noreferrer" title={instagramDisplay(ev.instagram)}>
                  <Instagram className="h-3 w-3 mr-1" /> IG
                </a>
              </Button>
            )}
            {(wa || tel) && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                <a href={wa ?? tel!} target={wa ? "_blank" : undefined} rel="noopener noreferrer">
                  <Phone className="h-3 w-3 mr-1" /> {ev.contact_name || "Contato"}
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs ml-auto"
              onClick={() => downloadICS([ev], `${ev.title.toLowerCase().replace(/\s+/g,"-")}.ics`)}
              title="Baixar .ics"
            >
              <CalendarDays className="h-3 w-3 mr-1" /> .ics
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // ---------- LIST ROW ----------
  const renderRow = (ev: EventItem) => {
    const cat = EVENT_CATEGORY_META[ev.category ?? "outro"];
    const CatIcon = cat.icon;
    const st = EVENT_STATUS_META[effectiveStatus(ev)];
    const isPast = (ev.end_date ?? ev.date) < today;
    const days = daysUntil(ev.date);
    return (
      <button
        key={ev.id}
        onClick={() => onSelectEvent(ev)}
        className={`w-full text-left flex items-center gap-3 px-3 py-2.5 hover:bg-accent/40 transition ${isPast ? "opacity-70" : ""}`}
      >
        <div
          className="h-11 w-11 rounded-md shrink-0 flex items-center justify-center text-white"
          style={{ backgroundColor: cat.color }}
          aria-hidden
        >
          <CatIcon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{ev.title}</span>
            <Badge variant="secondary" className={`text-[10px] py-0 px-1.5 ${st.className}`}>{st.label}</Badge>
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {formatEventDateRange(ev)}{ev.city ? ` · ${ev.city}${ev.state ? "-" + ev.state : ""}` : ""}
          </div>
        </div>
        {!isPast && <span className="text-[11px] text-muted-foreground shrink-0">{countdownLabel(ev.date)}</span>}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header — Modo Cobertura */}
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.05] p-4 sm:p-5 shadow-premium-sm">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-warning/15 blur-3xl" />
        <div className="relative flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-brand text-white shadow-glow">
              <Ticket className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] font-bold text-warning border border-warning/40 bg-warning/10 rounded-full px-2 py-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning animate-pulse" /> Modo Cobertura
                </span>
              </div>
              <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight mt-1">Eventos & Missões</h2>
              <p className="text-[12px] text-muted-foreground">Coberturas ZForce, presenciais ou remotas.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {filtered.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadICS(filtered, "eventos-zforce.ics")}
                title="Exportar para Google Calendar / Outlook / Apple"
              >
                <Download className="h-4 w-4 mr-1.5" /> .ics
              </Button>
            )}
            <Button onClick={onCreate} size="sm" className="btn-press" data-help-id="events-new-button"><Plus className="h-4 w-4 mr-1.5" /> Nova cobertura</Button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { label: "Total", value: kpis.total, range: "all" as Range },
          { label: "Próximos", value: kpis.upcoming, range: "upcoming" as Range },
          { label: "Hoje / em curso", value: kpis.today, range: "today" as Range },
          { label: "Próximos 30 dias", value: kpis.next30, range: "month" as Range },
        ].map((k) => {
          const active = range === k.range;
          return (
            <button
              key={k.label}
              onClick={() => setRange(k.range)}
              className={`text-left rounded-lg border p-3 transition ${active ? "border-primary bg-primary/5" : "bg-card hover:bg-accent/40"}`}
            >
              <div className="text-2xl font-bold leading-none">{k.value}</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground mt-1">{k.label}</div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-card border rounded-lg p-3 space-y-2 sticky top-0 z-10">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar evento, local, tag…" className="pl-8" />
          </div>
          <Select value={range} onValueChange={(v) => setRange(v as Range)}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="upcoming">Próximos</SelectItem>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Próximos 7 dias</SelectItem>
              <SelectItem value="month">Próximos 30 dias</SelectItem>
              <SelectItem value="past">Anteriores</SelectItem>
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={(v) => setCategory(v as EventCategory | "all")}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas categorias</SelectItem>
              {Object.entries(EVENT_CATEGORY_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={format} onValueChange={(v) => setFormat(v as EventFormat | "all")}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo formato</SelectItem>
              {Object.entries(EVENT_FORMAT_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => setStatus(v as EventStatus | "all")}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo status</SelectItem>
              {Object.entries(EVENT_STATUS_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {cities.length > 0 && (
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas cidades</SelectItem>
                {cities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <div className="ml-auto flex items-center gap-1 bg-muted rounded-md p-1">
            <Button variant={view === "grid" ? "default" : "ghost"} size="sm" className="h-7" onClick={() => setView("grid")} aria-label="Grade">
              <Grid3x3 className="h-4 w-4" />
            </Button>
            <Button variant={view === "list" ? "default" : "ghost"} size="sm" className="h-7" onClick={() => setView("list")} aria-label="Lista">
              <LayoutList className="h-4 w-4" />
            </Button>
          </div>
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <FilterX className="h-4 w-4 mr-1" /> Limpar
            </Button>
          )}
        </div>
        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
          <Filter className="h-3 w-3" />
          {filtered.length} {filtered.length === 1 ? "evento" : "eventos"}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 bg-card/60 p-10 text-center animate-fade-in">
          <CalendarDays className="h-10 w-10 mx-auto text-muted-foreground/60 mb-3" aria-hidden />
          <p className="font-display text-base font-semibold">
            {filtersActive ? "Nada nesse recorte." : "Nenhuma cobertura no radar."}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {filtersActive
              ? "Tente afrouxar os filtros — pode ter missão escondida ali."
              : "Bora agendar a próxima missão ZForce?"}
          </p>
          {!filtersActive && (
            <Button onClick={onCreate} className="mt-4 btn-press" size="sm">
              <Plus className="h-4 w-4 mr-1.5" /> Criar cobertura
            </Button>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(renderCard)}
        </div>
      ) : (
        <div className="bg-card border rounded-lg divide-y overflow-hidden">
          {filtered.map(renderRow)}
        </div>
      )}
    </div>
  );
}
