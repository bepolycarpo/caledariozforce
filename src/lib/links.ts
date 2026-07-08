import { Cloud, Facebook, Instagram, Link2, Mail, Youtube, Music2, type LucideIcon } from "lucide-react";

export type LinkCategory =
  | "drive"
  | "email"
  | "instagram"
  | "tiktok"
  | "facebook"
  | "youtube"
  | "outro";

export interface ImportantLink {
  id: string;
  category: LinkCategory;
  label: string;
  url: string | null;
  username: string | null;
  password: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const LINK_CATEGORIES: Array<{
  value: LinkCategory;
  label: string;
  icon: LucideIcon;
  color: string; // tailwind bg class for accent
  hint: string;
}> = [
  { value: "drive", label: "Drive", icon: Cloud, color: "bg-blue-500", hint: "Links dos Google Drives / pastas compartilhadas" },
  { value: "email", label: "E-mail", icon: Mail, color: "bg-red-500", hint: "Contas de e-mail do time (login e senha)" },
  { value: "instagram", label: "Instagram", icon: Instagram, color: "bg-pink-500", hint: "Perfis do Instagram (login e senha)" },
  { value: "tiktok", label: "TikTok", icon: Music2, color: "bg-neutral-900", hint: "Perfis do TikTok (login e senha)" },
  { value: "facebook", label: "Facebook", icon: Facebook, color: "bg-blue-700", hint: "Páginas / perfis do Facebook" },
  { value: "youtube", label: "YouTube", icon: Youtube, color: "bg-red-600", hint: "Canais do YouTube" },
  { value: "outro", label: "Outro", icon: Link2, color: "bg-slate-500", hint: "Qualquer outro link importante" },
];

export function getLinkCategory(v: LinkCategory) {
  return LINK_CATEGORIES.find((c) => c.value === v) ?? LINK_CATEGORIES[LINK_CATEGORIES.length - 1];
}
