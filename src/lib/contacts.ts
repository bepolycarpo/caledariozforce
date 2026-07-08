import { Store, User, Package, Newspaper, PartyPopper, Circle, Sparkles, Star, type LucideIcon } from "lucide-react";

export type ContactCategory = "loja" | "cosplayer" | "fornecedor" | "midia" | "evento" | "influenciador" | "personalidade" | "outro";

export interface Contact {
  id: string;
  category: ContactCategory;
  name: string;
  nickname: string | null;
  store_type: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  instagram: string | null;
  tiktok: string | null;
  youtube: string | null;
  facebook: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  tags: string[];
  notes: string | null;
  rating: number | null;
  photo_url: string | null;
  is_favorite: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryMeta {
  value: ContactCategory;
  label: string;
  plural: string;
  icon: LucideIcon;
  color: string; // tailwind bg utility (badge dot)
  badge: string; // badge classes
  hint: string;  // used in empty states / dialog
}

export const CATEGORIES: CategoryMeta[] = [
  { value: "loja",          label: "Loja",          plural: "Lojas",          icon: Store,       color: "bg-amber-500",   badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",     hint: "Lojas parceiras, pontos de venda, revendas" },
  { value: "cosplayer",     label: "Cosplayer",     plural: "Cosplayers",     icon: User,        color: "bg-pink-500",    badge: "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30",         hint: "Cosplayers, modelos e talentos" },
  { value: "influenciador", label: "Influenciador", plural: "Influenciadores",icon: Sparkles,    color: "bg-fuchsia-500", badge: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30", hint: "Criadores de conteúdo, streamers, digital influencers" },
  { value: "fornecedor",    label: "Fornecedor",    plural: "Fornecedores",   icon: Package,     color: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30", hint: "Materiais, impressão, produção, serviços" },
  { value: "midia",         label: "Mídia",         plural: "Mídia",          icon: Newspaper,   color: "bg-sky-500",     badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",             hint: "Imprensa, portais, jornalistas" },
  { value: "evento",        label: "Evento",        plural: "Eventos",        icon: PartyPopper, color: "bg-violet-500",  badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30", hint: "Produtoras, convenções, feiras" },
  { value: "personalidade", label: "Personalidade", plural: "Personalidades", icon: Star,        color: "bg-yellow-500",  badge: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-500/30", hint: "Personalidades importantes para a ZForce" },
  { value: "outro",         label: "Outro",         plural: "Outros",         icon: Circle,      color: "bg-slate-500",   badge: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",     hint: "Qualquer outro contato" },
];

export function getCategoryMeta(v: ContactCategory): CategoryMeta {
  return CATEGORIES.find((c) => c.value === v) ?? CATEGORIES[CATEGORIES.length - 1];
}

// Common Brazilian store type suggestions (used when category = loja)
export const STORE_TYPE_SUGGESTIONS = [
  "Cosplay",
  "Action figures",
  "Mangás e HQs",
  "Games",
  "Card games / TCG",
  "Colecionáveis",
  "Estúdio de tatuagem",
  "Fantasias",
  "Papelaria geek",
  "Roupas alternativas",
  "Livraria",
  "Bar / Café temático",
  "Outros",
];

export function normalizeInstagram(v: string | null | undefined): string {
  if (!v) return "";
  const t = v.trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/+$/, "");
  return t;
}
export function instagramUrl(v: string | null | undefined) {
  const h = normalizeInstagram(v);
  return h ? `https://instagram.com/${h}` : "";
}
export function tiktokUrl(v: string | null | undefined) {
  if (!v) return "";
  const h = v.trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, "").replace(/\/+$/, "");
  return h ? `https://tiktok.com/@${h}` : "";
}
export function youtubeUrl(v: string | null | undefined) {
  if (!v) return "";
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  const h = t.replace(/^@+/, "");
  return `https://youtube.com/@${h}`;
}
export function facebookUrl(v: string | null | undefined) {
  if (!v) return "";
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://facebook.com/${t.replace(/^\/+/, "")}`;
}
export function websiteUrl(v: string | null | undefined) {
  if (!v) return "";
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
export function whatsappUrl(v: string | null | undefined) {
  if (!v) return "";
  const digits = v.replace(/\D+/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}
export function telUrl(v: string | null | undefined) {
  if (!v) return "";
  const digits = v.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "";
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Stable color for avatar background based on name — matches Tailwind palette
const AVATAR_COLORS = [
  "bg-rose-500", "bg-orange-500", "bg-amber-500", "bg-lime-500",
  "bg-emerald-500", "bg-teal-500", "bg-cyan-500", "bg-sky-500",
  "bg-indigo-500", "bg-violet-500", "bg-fuchsia-500", "bg-pink-500",
];
export function avatarColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function vcardEscape(v: string) {
  return v.replace(/([\\,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
}

export function contactToVcard(c: Contact): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0"];
  lines.push(`FN:${vcardEscape(c.name)}`);
  const last = c.name.trim().split(/\s+/).slice(-1)[0] ?? "";
  const first = c.name.trim().split(/\s+/).slice(0, -1).join(" ");
  lines.push(`N:${vcardEscape(last)};${vcardEscape(first)};;;`);
  if (c.nickname) lines.push(`NICKNAME:${vcardEscape(c.nickname)}`);
  if (c.store_type) lines.push(`ORG:${vcardEscape(c.store_type)}`);
  if (c.notes) lines.push(`NOTE:${vcardEscape(c.notes)}`);
  if (c.phone) lines.push(`TEL;TYPE=voice:${c.phone}`);
  if (c.whatsapp) lines.push(`TEL;TYPE=cell:${c.whatsapp}`);
  if (c.email) lines.push(`EMAIL:${c.email}`);
  const addr = [c.address, c.city, c.state, c.country].filter(Boolean).join(", ");
  if (addr) lines.push(`ADR:;;${vcardEscape(addr)};;;;`);
  if (c.website) lines.push(`URL:${websiteUrl(c.website)}`);
  if (c.instagram) lines.push(`URL;TYPE=Instagram:${instagramUrl(c.instagram)}`);
  if (c.tiktok) lines.push(`URL;TYPE=TikTok:${tiktokUrl(c.tiktok)}`);
  if (c.youtube) lines.push(`URL;TYPE=YouTube:${youtubeUrl(c.youtube)}`);
  if (c.facebook) lines.push(`URL;TYPE=Facebook:${facebookUrl(c.facebook)}`);
  if (c.tags?.length) lines.push(`CATEGORIES:${c.tags.map(vcardEscape).join(",")}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function downloadVcard(c: Contact) {
  const blob = new Blob([contactToVcard(c)], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${c.name.replace(/[^a-z0-9-_]+/gi, "_")}.vcf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Cheap duplicate signal: same normalized phone digits or same instagram handle
export function findDuplicates(list: Contact[], target: Partial<Contact>, ignoreId?: string): Contact[] {
  const phone = (target.phone || target.whatsapp || "").replace(/\D+/g, "");
  const ig = normalizeInstagram(target.instagram ?? "").toLowerCase();
  const nameKey = (target.name ?? "").trim().toLowerCase();
  if (!phone && !ig && !nameKey) return [];
  return list.filter((c) => {
    if (ignoreId && c.id === ignoreId) return false;
    const cPhone = ((c.phone ?? "") + (c.whatsapp ?? "")).replace(/\D+/g, "");
    if (phone && cPhone.includes(phone)) return true;
    if (ig && normalizeInstagram(c.instagram ?? "").toLowerCase() === ig) return true;
    if (nameKey && c.name.trim().toLowerCase() === nameKey) return true;
    return false;
  });
}

