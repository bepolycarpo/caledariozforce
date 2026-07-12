import type { Contact, ContactCategory } from "./contacts";

export type ContactDraft = Partial<Omit<Contact, "id" | "created_at" | "updated_at" | "created_by" | "updated_by">> & {
  name: string;
  category: ContactCategory;
};

const VALID_CATEGORIES: ContactCategory[] = ["loja", "cosplayer", "fornecedor", "midia", "evento", "influenciador", "personalidade", "outro"];

export function normalizeDraft(input: any): ContactDraft | null {
  if (!input || typeof input !== "object") return null;
  const name = String(input.name ?? "").trim();
  if (!name) return null;
  const cat = String(input.category ?? "outro").toLowerCase();
  const category = (VALID_CATEGORIES.includes(cat as ContactCategory) ? cat : "outro") as ContactCategory;
  const str = (v: any) => {
    const s = v == null ? "" : String(v).trim();
    return s || null;
  };
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 20)
    : [];
  return {
    category,
    name,
    nickname: str(input.nickname),
    store_type: str(input.store_type),
    phone: str(input.phone),
    whatsapp: str(input.whatsapp),
    email: str(input.email),
    instagram: str(input.instagram)?.replace(/^@+/, "") ?? null,
    tiktok: str(input.tiktok)?.replace(/^@+/, "") ?? null,
    youtube: str(input.youtube),
    facebook: str(input.facebook),
    website: str(input.website),
    address: str(input.address),
    city: str(input.city),
    state: str(input.state),
    country: str(input.country) ?? "Brasil",
    tags,
    notes: str(input.notes),
    rating: null,
    photo_url: null,
    is_favorite: false,
  };
}

/* ---------- vCard parser (v2.1 / 3.0 / 4.0, best-effort) ---------- */
export function parseVcards(text: string): ContactDraft[] {
  const blocks = text.split(/BEGIN:VCARD/i).slice(1).map((b) => "BEGIN:VCARD" + b.split(/END:VCARD/i)[0]);
  const out: ContactDraft[] = [];
  for (const block of blocks) {
    // Un-fold: RFC lines can wrap with CRLF + space/tab
    const unfolded = block.replace(/\r?\n[ \t]/g, "");
    const lines = unfolded.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const d: any = { category: "outro", tags: [] as string[] };
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const rawKey = line.slice(0, idx);
      const value = decodeVcardValue(line.slice(idx + 1), rawKey);
      const key = rawKey.split(";")[0].toUpperCase();
      const params = rawKey.split(";").slice(1).map((p) => p.toUpperCase());
      if (!value) continue;
      switch (key) {
        case "FN": d.name = value; break;
        case "N":
          if (!d.name) {
            const [last = "", first = ""] = value.split(";");
            d.name = [first, last].filter(Boolean).join(" ").trim();
          }
          break;
        case "NICKNAME": d.nickname = value; break;
        case "ORG": d.store_type = value.split(";")[0]; break;
        case "NOTE": d.notes = value; break;
        case "EMAIL": if (!d.email) d.email = value; break;
        case "TEL": {
          const digits = value.replace(/[^\d+]/g, "");
          if (params.some((p) => p.includes("CELL")) && !d.whatsapp) d.whatsapp = digits;
          else if (!d.phone) d.phone = digits;
          break;
        }
        case "ADR": {
          const parts = value.split(";");
          const street = parts[2] || "";
          const city = parts[3] || "";
          const state = parts[4] || "";
          const country = parts[6] || "";
          if (street && !d.address) d.address = street;
          if (city && !d.city) d.city = city;
          if (state && !d.state) d.state = state;
          if (country) d.country = country;
          break;
        }
        case "URL": {
          const lower = value.toLowerCase();
          if (lower.includes("instagram.com") && !d.instagram) d.instagram = value.split("instagram.com/")[1]?.replace(/[/?].*/, "");
          else if (lower.includes("tiktok.com") && !d.tiktok) d.tiktok = value.split("tiktok.com/@")[1]?.replace(/[/?].*/, "");
          else if (lower.includes("youtube.com") && !d.youtube) d.youtube = value;
          else if (lower.includes("facebook.com") && !d.facebook) d.facebook = value;
          else if (!d.website) d.website = value;
          break;
        }
        case "CATEGORIES":
          d.tags = value.split(",").map((t: string) => t.trim()).filter(Boolean);
          break;
      }
    }
    const draft = normalizeDraft(d);
    if (draft) out.push(draft);
  }
  return out;
}

function decodeVcardValue(raw: string, keyWithParams: string): string {
  let v = raw;
  const params = keyWithParams.toUpperCase();
  if (params.includes("ENCODING=QUOTED-PRINTABLE")) {
    v = v.replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    try { v = decodeURIComponent(escape(v)); } catch { /* keep */ }
  }
  return v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").trim();
}
