import { Store, User, Package, Newspaper, PartyPopper, Circle, type LucideIcon } from "lucide-react";

export type ContactCategory = "loja" | "cosplayer" | "fornecedor" | "midia" | "evento" | "outro";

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
  color: string; // tailwind ring/bg utility
  badge: string; // badge classes
}

export const CATEGORIES: CategoryMeta[] = [
  { value: "loja",       label: "Loja",       plural: "Lojas",       icon: Store,       color: "bg-amber-500",   badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  { value: "cosplayer",  label: "Cosplayer",  plural: "Cosplayers",  icon: User,        color: "bg-pink-500",    badge: "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30" },
  { value: "fornecedor", label: "Fornecedor", plural: "Fornecedores",icon: Package,     color: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  { value: "midia",      label: "Mídia",      plural: "Mídia",       icon: Newspaper,   color: "bg-sky-500",     badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  { value: "evento",     label: "Evento",     plural: "Eventos",     icon: PartyPopper, color: "bg-violet-500",  badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30" },
  { value: "outro",      label: "Outro",      plural: "Outros",      icon: Circle,      color: "bg-slate-500",   badge: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30" },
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
