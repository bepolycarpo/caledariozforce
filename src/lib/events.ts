export interface EventItem {
  id: string;
  title: string;
  date: string;
  time: string | null;
  location: string | null;
  instagram: string | null;
  notes: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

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
