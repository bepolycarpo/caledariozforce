import {
  Building2, Cake, Camera, Cpu, Globe, MapPin, Mic, PartyPopper, Radio, Sparkles, Trophy, Users, Beer,
  type LucideIcon,
} from "lucide-react";

export type EventCategory =
  | "feira"
  | "workshop"
  | "palestra"
  | "live"
  | "gravacao"
  | "reuniao"
  | "festa"
  | "aniversario"
  | "role_turma"
  | "esporte"
  | "cultural"
  | "outro";


export type EventFormat = "presencial" | "online" | "hibrido";

export type EventStatus =
  | "planejado"
  | "confirmado"
  | "em_andamento"
  | "concluido"
  | "cancelado";

export interface EventItem {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  time: string | null;
  end_time: string | null;
  category: EventCategory;
  format: EventFormat;
  status: EventStatus;
  venue: string | null;
  location: string | null; // legado — endereço curto / cidade rápida
  address: string | null;
  city: string | null;
  state: string | null;
  map_url: string | null;
  event_url: string | null;
  ticket_url: string | null;
  instagram: string | null;
  is_free: boolean;
  price_info: string | null;
  capacity: number | null;
  cover_url: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  tags: string[];
  notes: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

// ---------- METADADOS ----------

export const EVENT_CATEGORY_META: Record<EventCategory, { label: string; icon: LucideIcon; color: string }> = {
  feira:     { label: "Feira / Convenção", icon: Building2,   color: "hsl(215 75% 55%)" },
  workshop:  { label: "Workshop",           icon: Sparkles,    color: "hsl(280 65% 58%)" },
  palestra:  { label: "Palestra",           icon: Mic,         color: "hsl(160 65% 42%)" },
  live:      { label: "Live",               icon: Radio,       color: "hsl(0 78% 52%)"   },
  gravacao:  { label: "Gravação",           icon: Camera,      color: "hsl(330 80% 58%)" },
  reuniao:   { label: "Reunião",            icon: Users,       color: "hsl(200 60% 50%)" },
  festa:        { label: "Festa",              icon: PartyPopper, color: "hsl(18 90% 55%)"  },
  aniversario:  { label: "Aniversário",        icon: Cake,        color: "hsl(340 85% 60%)" },
  role_turma:   { label: "Rolê da turma",      icon: Beer,        color: "hsl(45 90% 50%)"  },
  esporte:      { label: "Esporte",            icon: Trophy,      color: "hsl(38 92% 50%)"  },
  cultural:     { label: "Cultural",           icon: Sparkles,    color: "hsl(295 55% 55%)" },
  outro:        { label: "Outro",              icon: Cpu,         color: "hsl(270 15% 50%)" },
};

export const EVENT_FORMAT_META: Record<EventFormat, { label: string; icon: LucideIcon }> = {
  presencial: { label: "Presencial", icon: MapPin },
  online:     { label: "Online",     icon: Globe },
  hibrido:    { label: "Híbrido",    icon: Globe },
};

export const EVENT_STATUS_META: Record<EventStatus, { label: string; className: string; dot: string }> = {
  planejado:    { label: "Planejado",    className: "bg-muted text-muted-foreground",                          dot: "bg-muted-foreground/60" },
  confirmado:   { label: "Confirmado",   className: "bg-sky-500/15 text-sky-700 dark:text-sky-300",            dot: "bg-sky-500" },
  em_andamento: { label: "Em andamento", className: "bg-amber-500/20 text-amber-800 dark:text-amber-300",      dot: "bg-amber-500" },
  concluido:    { label: "Concluído",    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  cancelado:    { label: "Cancelado",    className: "bg-destructive/15 text-destructive",                       dot: "bg-destructive" },
};

export const EVENT_CATEGORIES: EventCategory[] = [
  "feira", "workshop", "palestra", "live", "gravacao", "reuniao", "festa", "aniversario", "role_turma", "esporte", "cultural", "outro",
];
export const EVENT_FORMATS: EventFormat[] = ["presencial", "online", "hibrido"];
export const EVENT_STATUSES: EventStatus[] = ["planejado", "confirmado", "em_andamento", "concluido", "cancelado"];

// ---------- HELPERS ----------

export function normalizeInstagram(input: string | null | undefined): string | null {
  if (!input) return null;
  const v = input.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  return `https://instagram.com/${handle}`;
}

export function instagramDisplay(input: string | null | undefined): string {
  if (!input) return "";
  const v = input.trim();
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      const path = u.pathname.replace(/^\/+|\/+$/g, "");
      return path ? `@${path.split("/")[0]}` : u.host;
    } catch {
      return v;
    }
  }
  return v.startsWith("@") ? v : `@${v}`;
}

const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

export function whatsappUrl(phone: string | null | undefined, message?: string): string | null {
  const d = digits(phone);
  if (d.length < 8) return null;
  const withCountry = d.startsWith("55") ? d : `55${d}`;
  const base = `https://wa.me/${withCountry}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function telUrl(phone: string | null | undefined): string | null {
  const d = digits(phone);
  return d ? `tel:+${d.startsWith("55") ? d : `55${d}`}` : null;
}

export function mailtoUrl(email: string | null | undefined, subject?: string): string | null {
  if (!email) return null;
  const q = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return `mailto:${email}${q}`;
}

/** Constrói uma URL do Google Maps a partir dos campos de local disponíveis. */
export function buildMapUrl(ev: Pick<EventItem, "map_url" | "address" | "venue" | "city" | "state" | "location">): string | null {
  if (ev.map_url) return ev.map_url;
  const parts = [ev.venue, ev.address, ev.city, ev.state, ev.location].filter(Boolean).join(", ");
  if (!parts) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts)}`;
}

export function fullLocation(ev: Pick<EventItem, "venue" | "address" | "city" | "state" | "location">): string {
  const parts = [ev.venue, ev.address, [ev.city, ev.state].filter(Boolean).join(" - "), ev.location].filter(Boolean);
  return parts.join(" · ");
}

// ---------- FORMATAÇÃO DE DATAS ----------

const WEEKDAY_LONG = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
const MONTH_LONG = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatEventDateRange(ev: Pick<EventItem, "date" | "end_date" | "time" | "end_time">): string {
  const start = parseDate(ev.date);
  const end = ev.end_date ? parseDate(ev.end_date) : null;
  const startStr = `${WEEKDAY_LONG[start.getDay()]}, ${start.getDate()} de ${MONTH_LONG[start.getMonth()]}`;
  if (!end || ev.end_date === ev.date) {
    const timeStr = ev.time
      ? ev.end_time
        ? ` · ${ev.time.slice(0,5)}–${ev.end_time.slice(0,5)}`
        : ` · ${ev.time.slice(0,5)}`
      : "";
    return `${startStr}${timeStr}`;
  }
  const endStr = `${WEEKDAY_LONG[end.getDay()]}, ${end.getDate()} de ${MONTH_LONG[end.getMonth()]}`;
  return `${startStr} → ${endStr}`;
}

/** Retorna dias restantes (negativo se passou, 0 se é hoje). */
export function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = parseDate(iso);
  const ms = target.getTime() - today.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function countdownLabel(iso: string): string {
  const d = daysUntil(iso);
  if (d === 0) return "hoje";
  if (d === 1) return "amanhã";
  if (d > 1 && d <= 30) return `em ${d} dias`;
  if (d > 30) {
    const months = Math.round(d / 30);
    return `em ${months} ${months === 1 ? "mês" : "meses"}`;
  }
  if (d === -1) return "ontem";
  return `há ${Math.abs(d)} dias`;
}

/**
 * Deriva um status "efetivo" baseado na data, mas respeita cancelamento manual.
 * Isto NÃO altera o banco — é só uma sugestão visual.
 */
export function effectiveStatus(ev: Pick<EventItem, "status" | "date" | "end_date">): EventStatus {
  if (ev.status === "cancelado") return "cancelado";
  const todayISO = new Date().toISOString().slice(0, 10);
  const finalDay = ev.end_date ?? ev.date;
  if (todayISO > finalDay) return "concluido";
  if (todayISO >= ev.date && todayISO <= finalDay) return "em_andamento";
  return ev.status;
}

// ---------- EXPORT ICS ----------

function icsDate(dateISO: string, time: string | null): string {
  if (!time) return dateISO.replace(/-/g, "");
  const [h, m] = time.split(":").map(Number);
  return `${dateISO.replace(/-/g, "")}T${String(h).padStart(2,"0")}${String(m).padStart(2,"0")}00`;
}

function icsEscape(s: string | null | undefined) {
  return (s ?? "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function buildICS(evs: EventItem[]): string {
  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZForce//Agenda//PT-BR"];
  for (const ev of evs) {
    const dtStart = icsDate(ev.date, ev.time);
    const dtEnd = icsDate(ev.end_date ?? ev.date, ev.end_time ?? ev.time);
    const isAllDay = !ev.time;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@zforce`,
      `DTSTAMP:${now}`,
      isAllDay ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`,
      isAllDay ? `DTEND;VALUE=DATE:${dtEnd}`   : `DTEND:${dtEnd}`,
      `SUMMARY:${icsEscape(ev.title)}`,
      `LOCATION:${icsEscape(fullLocation(ev) || ev.location || "")}`,
      `DESCRIPTION:${icsEscape([ev.notes, ev.event_url, ev.ticket_url].filter(Boolean).join("\n"))}`,
      ev.status === "cancelado" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadICS(evs: EventItem[], filename = "eventos-zforce.ics") {
  const blob = new Blob([buildICS(evs)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
