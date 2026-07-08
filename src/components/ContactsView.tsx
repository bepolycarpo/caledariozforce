import { useMemo, useState } from "react";
import { useContacts } from "@/hooks/use-contacts";
import { CATEGORIES, getCategoryMeta, instagramUrl, tiktokUrl, youtubeUrl, facebookUrl, websiteUrl, whatsappUrl, telUrl, type Contact, type ContactCategory } from "@/lib/contacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ContactDialog } from "@/components/ContactDialog";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import { Facebook, FileSpreadsheet, Globe, Instagram, Mail, MapPin, MessageCircle, Music2, Phone, Plus, Search, Star, Users2, X, Youtube } from "lucide-react";

interface Props {
  defaultUserName?: string;
}

function contactCsv(rows: Contact[]) {
  const header = [
    "categoria","nome","apelido","tipo_loja","telefone","whatsapp","email",
    "instagram","tiktok","youtube","facebook","site",
    "endereco","cidade","uf","pais","tags","avaliacao","favorito","observacoes",
  ];
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [header.join(";")];
  for (const c of rows) {
    lines.push([
      c.category, c.name, c.nickname, c.store_type, c.phone, c.whatsapp, c.email,
      c.instagram, c.tiktok, c.youtube, c.facebook, c.website,
      c.address, c.city, c.state, c.country, (c.tags ?? []).join(", "),
      c.rating ?? "", c.is_favorite ? "sim" : "", c.notes,
    ].map(esc).join(";"));
  }
  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `contatos_zforce_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ContactsView(_: Props) {
  const { contacts, loading, toggleFavorite } = useContacts();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ContactCategory | "all">("all");
  const [city, setCity] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "recent" | "rating">("name");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [defaultCategory, setDefaultCategory] = useState<ContactCategory | undefined>();

  const cities = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => { if (c.city) set.add(c.city); });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [contacts]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => c.tags?.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [contacts]);

  const counts = useMemo(() => {
    const acc: Record<string, number> = { all: contacts.length };
    CATEGORIES.forEach((c) => { acc[c.value] = 0; });
    contacts.forEach((c) => { acc[c.category] = (acc[c.category] ?? 0) + 1; });
    return acc;
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let out = contacts.filter((c) => {
      if (category !== "all" && c.category !== category) return false;
      if (city !== "all" && c.city !== city) return false;
      if (tag !== "all" && !c.tags?.includes(tag)) return false;
      if (onlyFavorites && !c.is_favorite) return false;
      if (!q) return true;
      const hay = [
        c.name, c.nickname, c.store_type, c.phone, c.whatsapp, c.email,
        c.instagram, c.tiktok, c.youtube, c.facebook, c.website,
        c.address, c.city, c.state, c.notes, ...(c.tags ?? []),
      ].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (sortBy === "name") out = out.sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name));
    else if (sortBy === "recent") out = out.sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
    else if (sortBy === "rating") out = out.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name));
    return out;
  }, [contacts, search, category, city, tag, onlyFavorites, sortBy]);

  const filtersActive = search || category !== "all" || city !== "all" || tag !== "all" || onlyFavorites;

  function openNew(cat?: ContactCategory) {
    setEditing(null);
    setDefaultCategory(cat);
    setDialogOpen(true);
  }
  function openEdit(c: Contact) {
    setEditing(c);
    setDefaultCategory(undefined);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-4">
      {/* Category chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${category === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted"}`}
        >
          <Users2 className="h-3.5 w-3.5" /> Todos <span className="opacity-70">({counts.all ?? 0})</span>
        </button>
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = category === c.value;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${active ? `${c.badge} ring-2 ring-offset-1 ring-current` : "bg-card hover:bg-muted"}`}
            >
              <Icon className="h-3.5 w-3.5" /> {c.plural} <span className="opacity-70">({counts[c.value] ?? 0})</span>
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => contactCsv(filtered)}>
            <FileSpreadsheet className="h-4 w-4 mr-1.5" /> CSV
          </Button>
          <Button size="sm" onClick={() => openNew()}>
            <Plus className="h-4 w-4 mr-1.5" /> Novo contato
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="bg-card border rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, cidade, tag, rede..."
            className="pl-8"
            aria-label="Buscar contatos"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Limpar busca">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Select value={city} onValueChange={setCity}>
          <SelectTrigger aria-label="Filtrar por cidade"><SelectValue placeholder="Cidade" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as cidades</SelectItem>
            {cities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={tag} onValueChange={setTag}>
          <SelectTrigger aria-label="Filtrar por tag"><SelectValue placeholder="Tag" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as tags</SelectItem>
            {allTags.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <SelectTrigger aria-label="Ordenar"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Ordem alfabética</SelectItem>
            <SelectItem value="recent">Atualizados recentemente</SelectItem>
            <SelectItem value="rating">Melhor avaliados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={onlyFavorites} onChange={(e) => setOnlyFavorites(e.target.checked)} className="accent-amber-500" />
            <Star className="h-3.5 w-3.5 text-amber-500" /> Só favoritos
          </label>
          <span>{filtered.length} de {contacts.length} contatos</span>
        </div>
        {filtersActive && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setCategory("all"); setCity("all"); setTag("all"); setOnlyFavorites(false); }}>
            Limpar filtros
          </Button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <CardsSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <div className="bg-card border rounded-lg p-10 text-center">
          <Users2 className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">{contacts.length === 0 ? "Nenhum contato cadastrado ainda" : "Nenhum contato encontrado"}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {contacts.length === 0 ? "Comece adicionando a primeira loja, cosplayer ou fornecedor." : "Ajuste os filtros ou crie um novo contato."}
          </p>
          <Button className="mt-4" onClick={() => openNew()}>
            <Plus className="h-4 w-4 mr-1.5" /> Novo contato
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => <ContactCard key={c.id} contact={c} onOpen={() => openEdit(c)} onToggleFavorite={() => toggleFavorite(c)} />)}
        </div>
      )}

      <ContactDialog open={dialogOpen} onOpenChange={setDialogOpen} contact={editing} defaultCategory={defaultCategory} />
    </div>
  );
}

function ContactCard({ contact, onOpen, onToggleFavorite }: { contact: Contact; onOpen: () => void; onToggleFavorite: () => void; }) {
  const meta = getCategoryMeta(contact.category);
  const Icon = meta.icon;
  const location = [contact.city, contact.state].filter(Boolean).join(" / ");

  const links: Array<{ href: string; label: string; icon: typeof Instagram }> = [];
  if (contact.instagram) links.push({ href: instagramUrl(contact.instagram), label: "Instagram", icon: Instagram });
  if (contact.tiktok) links.push({ href: tiktokUrl(contact.tiktok), label: "TikTok", icon: Music2 });
  if (contact.youtube) links.push({ href: youtubeUrl(contact.youtube), label: "YouTube", icon: Youtube });
  if (contact.facebook) links.push({ href: facebookUrl(contact.facebook), label: "Facebook", icon: Facebook });
  if (contact.website) links.push({ href: websiteUrl(contact.website), label: "Site", icon: Globe });

  return (
    <div className="group bg-card border rounded-lg overflow-hidden hover:shadow-md hover:border-primary/40 transition flex flex-col">
      <button type="button" onClick={onOpen} className="text-left flex-1">
        <div className="p-3 flex gap-3">
          <div className="relative shrink-0">
            <div className="h-14 w-14 rounded-md overflow-hidden bg-muted flex items-center justify-center">
              {contact.photo_url ? (
                <img src={contact.photo_url} alt={contact.name} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <Icon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <span className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center ${meta.color}`} title={meta.label}>
              <Icon className="h-3 w-3 text-white" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold truncate">{contact.name}</h3>
                {contact.nickname && <p className="text-xs text-muted-foreground truncate">{contact.nickname}</p>}
              </div>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${meta.badge}`}>{meta.label}</Badge>
              {contact.store_type && <span className="text-[11px] text-muted-foreground truncate">· {contact.store_type}</span>}
              {contact.rating != null && (
                <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-600 dark:text-amber-400">
                  <Star className="h-3 w-3 fill-current" /> {contact.rating}
                </span>
              )}
            </div>
            {location && (
              <p className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0" /> {location}
              </p>
            )}
            {contact.tags?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {contact.tags.slice(0, 4).map((t) => (
                  <span key={t} className="text-[10px] bg-muted rounded-full px-2 py-0.5">{t}</span>
                ))}
                {contact.tags.length > 4 && <span className="text-[10px] text-muted-foreground">+{contact.tags.length - 4}</span>}
              </div>
            )}
          </div>
        </div>
      </button>

      <div className="px-3 pb-3 pt-1 flex items-center gap-1 flex-wrap border-t bg-muted/30">
        {contact.whatsapp && (
          <a href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noreferrer" title="WhatsApp" className="p-1.5 rounded hover:bg-background" aria-label="Abrir WhatsApp">
            <MessageCircle className="h-4 w-4 text-emerald-600" />
          </a>
        )}
        {contact.phone && (
          <a href={telUrl(contact.phone)} title="Ligar" className="p-1.5 rounded hover:bg-background" aria-label="Ligar">
            <Phone className="h-4 w-4 text-sky-600" />
          </a>
        )}
        {contact.email && (
          <a href={`mailto:${contact.email}`} title="Enviar e-mail" className="p-1.5 rounded hover:bg-background" aria-label="Enviar e-mail">
            <Mail className="h-4 w-4 text-primary" />
          </a>
        )}
        {links.map((l) => {
          const LI = l.icon;
          return (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer" title={l.label} className="p-1.5 rounded hover:bg-background" aria-label={l.label}>
              <LI className="h-4 w-4" />
            </a>
          );
        })}
        <button
          type="button"
          onClick={onToggleFavorite}
          className="ml-auto p-1.5 rounded hover:bg-background"
          title={contact.is_favorite ? "Remover dos favoritos" : "Marcar como favorito"}
          aria-label="Favorito"
        >
          <Star className={`h-4 w-4 ${contact.is_favorite ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
        </button>
      </div>
    </div>
  );
}
