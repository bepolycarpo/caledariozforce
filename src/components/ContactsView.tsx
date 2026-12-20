import { useMemo, useState } from "react";
import { useContacts } from "@/hooks/use-contacts";
import {
  CATEGORIES, avatarColor, downloadVcard, facebookUrl, getCategoryMeta, initialsOf,
  instagramUrl, telUrl, tiktokUrl, websiteUrl, whatsappUrl, youtubeUrl,
  type Contact, type ContactCategory,
} from "@/lib/contacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ContactDialog } from "@/components/ContactDialog";
import { ContactDetailSheet } from "@/components/ContactDetailSheet";
import { QuickAddContactDialog } from "@/components/QuickAddContactDialog";
import { Sparkles } from "lucide-react";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import {
  Download, Facebook, FileSpreadsheet, Globe, Grid3x3, Instagram, LayoutList,
  Mail, MapPin, MessageCircle, MoreVertical, Music2, Phone, Plus, Search, Star,
  Users2, X, Youtube,
} from "lucide-react";
import { localDateISO } from "@/lib/task-core";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props { defaultUserName?: string; }

function contactsCsv(rows: Contact[]) {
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
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `contatos_zforce_${localDateISO()}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ContactsView(_: Props) {
  const { contacts, loading, toggleFavorite, deleteContact } = useContacts();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ContactCategory | "all">("all");
  const [city, setCity] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "recent" | "rating">("name");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [groupByCategory, setGroupByCategory] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [defaultCategory, setDefaultCategory] = useState<ContactCategory | undefined>();
  const [quickOpen, setQuickOpen] = useState(false);

  const [detailContact, setDetailContact] = useState<Contact | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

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
    const acc: Record<string, number> = { all: contacts.length, favorites: 0 };
    CATEGORIES.forEach((c) => { acc[c.value] = 0; });
    contacts.forEach((c) => {
      acc[c.category] = (acc[c.category] ?? 0) + 1;
      if (c.is_favorite) acc.favorites++;
    });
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
    if (sortBy === "name") out.sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name));
    else if (sortBy === "recent") out.sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
    else if (sortBy === "rating") out.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name));
    return out;
  }, [contacts, search, category, city, tag, onlyFavorites, sortBy]);

  const groups = useMemo(() => {
    if (!groupByCategory) return null;
    const map = new Map<ContactCategory, Contact[]>();
    CATEGORIES.forEach((c) => map.set(c.value, []));
    filtered.forEach((c) => map.get(c.category)?.push(c));
    return Array.from(map.entries()).filter(([, arr]) => arr.length > 0);
  }, [filtered, groupByCategory]);

  const filtersActive = search || category !== "all" || city !== "all" || tag !== "all" || onlyFavorites;

  const openNew = (cat?: ContactCategory) => {
    setEditing(null); setDefaultCategory(cat); setDialogOpen(true);
  };
  const openEdit = (c: Contact) => {
    setEditing(c); setDefaultCategory(undefined); setDialogOpen(true); setDetailOpen(false);
  };
  const openDetail = (c: Contact) => { setDetailContact(c); setDetailOpen(true); };

  return (
    <div className="space-y-4">
      {/* KPI cards — clickable, act as quick filters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2">
        <KpiCard active={category === "all" && !onlyFavorites} label="Todos" value={counts.all ?? 0}
          onClick={() => { setCategory("all"); setOnlyFavorites(false); }}
          icon={Users2} accent="bg-primary/10 text-primary" />
        <KpiCard active={onlyFavorites} label="Favoritos" value={counts.favorites ?? 0}
          onClick={() => { setOnlyFavorites((v) => !v); }}
          icon={Star} accent="bg-warning/15 text-warning" />
        {CATEGORIES.filter((c) => c.value !== "outro").map((c) => (
          <KpiCard
            key={c.value}
            active={category === c.value}
            label={c.plural}
            value={counts[c.value] ?? 0}
            onClick={() => setCategory(category === c.value ? "all" : c.value)}
            icon={c.icon}
            accent={c.badge}
          />
        ))}
      </div>

      {/* Filter bar (sticky) */}
      <div className="bg-card border rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-card/90">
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
        <div className="flex items-center gap-1 justify-end">
          <div className="inline-flex bg-muted rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setLayout("grid")}
              aria-pressed={layout === "grid"}
              aria-label="Visualização em grade"
              className={`h-8 w-8 rounded flex items-center justify-center ${layout === "grid" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              <Grid3x3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("list")}
              aria-pressed={layout === "list"}
              aria-label="Visualização em lista"
              className={`h-8 w-8 rounded flex items-center justify-center ${layout === "list" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              <LayoutList className="h-4 w-4" />
            </button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Mais ações"><MoreVertical className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setGroupByCategory((v) => !v)}>
                {groupByCategory ? "Não agrupar" : "Agrupar por categoria"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => contactsCsv(filtered)}>
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Exportar CSV ({filtered.length})
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" variant="outline" onClick={() => setQuickOpen(true)} className="shrink-0">
            <Sparkles className="h-4 w-4 mr-1" /> Rápido
          </Button>
          <Button size="sm" onClick={() => openNew()} className="shrink-0">
            <Plus className="h-4 w-4 mr-1" /> Novo
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{filtered.length} de {contacts.length} contatos</span>
        {filtersActive && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setCategory("all"); setCity("all"); setTag("all"); setOnlyFavorites(false); }}>
            Limpar filtros
          </Button>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <CardsSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={contacts.length > 0} onNew={openNew} />
      ) : groups ? (
        <div className="space-y-6">
          {groups.map(([cat, arr]) => {
            const m = getCategoryMeta(cat);
            const Icon = m.icon;
            return (
              <section key={cat}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`h-6 w-6 rounded-full flex items-center justify-center ${m.color}`}>
                    <Icon className="h-3.5 w-3.5 text-white" />
                  </span>
                  <h2 className="text-sm font-semibold">{m.plural}</h2>
                  <span className="text-xs text-muted-foreground">({arr.length})</span>
                  <Button variant="ghost" size="sm" className="ml-auto h-7 text-xs" onClick={() => openNew(cat)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
                  </Button>
                </div>
                {layout === "grid" ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {arr.map((c) => <ContactCard key={c.id} contact={c} onOpen={() => openDetail(c)} onEdit={() => openEdit(c)} onToggleFavorite={() => toggleFavorite(c)} onDelete={() => confirmDelete(c, deleteContact)} />)}
                  </div>
                ) : (
                  <ContactTable rows={arr} onOpen={openDetail} onEdit={openEdit} onToggleFavorite={toggleFavorite} onDelete={(c) => confirmDelete(c, deleteContact)} />
                )}
              </section>
            );
          })}
        </div>
      ) : layout === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => <ContactCard key={c.id} contact={c} onOpen={() => openDetail(c)} onEdit={() => openEdit(c)} onToggleFavorite={() => toggleFavorite(c)} onDelete={() => confirmDelete(c, deleteContact)} />)}
        </div>
      ) : (
        <ContactTable rows={filtered} onOpen={openDetail} onEdit={openEdit} onToggleFavorite={toggleFavorite} onDelete={(c) => confirmDelete(c, deleteContact)} />
      )}

      <ContactDialog open={dialogOpen} onOpenChange={setDialogOpen} contact={editing} defaultCategory={defaultCategory} />
      <ContactDetailSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        contact={detailContact}
        onEdit={openEdit}
        onToggleFavorite={toggleFavorite}
      />
      <QuickAddContactDialog open={quickOpen} onOpenChange={setQuickOpen} />
    </div>
  );
}

async function confirmDelete(c: Contact, del: (id: string) => Promise<void>) {
  if (!(await confirmDialog(`Excluir contato "${c.name}"?`))) return;
  try { await del(c.id); } catch (e: any) { alert(e?.message ?? "Erro ao excluir."); }
}

/* ---------- Sub-components ---------- */

function KpiCard({ label, value, icon: Icon, accent, active, onClick }: {
  label: string; value: number; icon: any; accent: string; active?: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left bg-card border rounded-lg p-2.5 hover:shadow-sm transition ${active ? "ring-2 ring-primary border-primary" : ""}`}
    >
      <div className="flex items-center gap-2">
        <div className={`h-8 w-8 rounded-md flex items-center justify-center ${accent}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground truncate">{label}</p>
          <p className="text-lg font-bold leading-none">{value}</p>
        </div>
      </div>
    </button>
  );
}

function Avatar({ contact, size = 56 }: { contact: Contact; size?: number }) {
  const style = { height: size, width: size };
  if (contact.photo_url) {
    return <img src={contact.photo_url} alt={contact.name} style={style} className="rounded-lg object-cover shrink-0" loading="lazy" />;
  }
  return (
    <div
      style={style}
      className={`rounded-lg flex items-center justify-center text-white font-bold shrink-0 ${avatarColor(contact.name)}`}
    >
      <span className="text-base">{initialsOf(contact.name)}</span>
    </div>
  );
}

function ContactCard({ contact, onOpen, onEdit, onToggleFavorite, onDelete }: {
  contact: Contact; onOpen: () => void; onEdit: () => void; onToggleFavorite: () => void; onDelete: () => void;
}) {
  const meta = getCategoryMeta(contact.category);
  const CIcon = meta.icon;
  const location = [contact.city, contact.state].filter(Boolean).join(" / ");

  const chan: Array<{ href: string; label: string; icon: any; color?: string }> = [];
  if (contact.whatsapp) chan.push({ href: whatsappUrl(contact.whatsapp), label: "WhatsApp", icon: MessageCircle, color: "text-success" });
  if (contact.phone) chan.push({ href: telUrl(contact.phone), label: "Ligar", icon: Phone, color: "text-sky-600" });
  if (contact.email) chan.push({ href: `mailto:${contact.email}`, label: "E-mail", icon: Mail, color: "text-primary" });
  if (contact.instagram) chan.push({ href: instagramUrl(contact.instagram), label: "Instagram", icon: Instagram, color: "text-pink-600" });
  if (contact.tiktok) chan.push({ href: tiktokUrl(contact.tiktok), label: "TikTok", icon: Music2 });
  if (contact.youtube) chan.push({ href: youtubeUrl(contact.youtube), label: "YouTube", icon: Youtube, color: "text-red-600" });
  if (contact.facebook) chan.push({ href: facebookUrl(contact.facebook), label: "Facebook", icon: Facebook, color: "text-sky-600" });
  if (contact.website) chan.push({ href: websiteUrl(contact.website), label: "Site", icon: Globe });

  return (
    <div className="group bg-card border rounded-lg overflow-hidden hover:shadow-md hover:border-primary/40 transition flex flex-col">
      <button type="button" onClick={onOpen} className="text-left flex-1 p-3">
        <div className="flex gap-3">
          <div className="relative">
            <Avatar contact={contact} size={56} />
            <span className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center ${meta.color} ring-2 ring-card`} title={meta.label}>
              <CIcon className="h-3 w-3 text-white" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-1.5">
              <h3 className="font-semibold truncate flex-1">{contact.name}</h3>
              {contact.is_favorite && <Star className="h-3.5 w-3.5 fill-warning text-warning shrink-0 mt-0.5" />}
            </div>
            {contact.nickname && <p className="text-xs text-muted-foreground truncate">{contact.nickname}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${meta.badge}`}>{meta.label}</Badge>
              {contact.store_type && <span className="text-[11px] text-muted-foreground truncate">· {contact.store_type}</span>}
              {contact.rating != null && (
                <span className="inline-flex items-center gap-0.5 text-[11px] text-warning">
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

      <div className="px-3 pb-2 pt-1 flex items-center gap-0.5 flex-wrap border-t bg-muted/30">
        {chan.slice(0, 5).map((l) => {
          const LI = l.icon;
          return (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer" title={l.label}
               onClick={(e) => e.stopPropagation()}
               className={`p-1.5 rounded hover:bg-background ${l.color ?? ""}`} aria-label={l.label}>
              <LI className="h-4 w-4" />
            </a>
          );
        })}
        <button type="button" onClick={onToggleFavorite}
          className="ml-auto p-1.5 rounded hover:bg-background"
          title={contact.is_favorite ? "Remover dos favoritos" : "Marcar como favorito"} aria-label="Favorito">
          <Star className={`h-4 w-4 ${contact.is_favorite ? "fill-warning text-warning" : "text-muted-foreground"}`} />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1.5 rounded hover:bg-background text-muted-foreground" aria-label="Mais ações"><MoreVertical className="h-4 w-4" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>Editar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => downloadVcard(contact)}>
              <Download className="h-4 w-4 mr-2" /> Salvar como vCard
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">Excluir</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function ContactTable({ rows, onOpen, onEdit, onToggleFavorite, onDelete }: {
  rows: Contact[]; onOpen: (c: Contact) => void; onEdit: (c: Contact) => void; onToggleFavorite: (c: Contact) => void; onDelete: (c: Contact) => void;
}) {
  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-muted-foreground bg-muted/50">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Contato</th>
              <th className="text-left px-3 py-2 font-medium hidden sm:table-cell">Categoria</th>
              <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Cidade</th>
              <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">Contato principal</th>
              <th className="text-right px-3 py-2 font-medium">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => {
              const meta = getCategoryMeta(c.category);
              const Icon = meta.icon;
              const primary = c.whatsapp || c.phone || c.email || c.instagram;
              return (
                <tr key={c.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => onOpen(c)}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar contact={c} size={36} />
                      <div className="min-w-0">
                        <p className="font-medium truncate flex items-center gap-1">
                          {c.name}
                          {c.is_favorite && <Star className="h-3 w-3 fill-warning text-warning" />}
                        </p>
                        {c.nickname && <p className="text-[11px] text-muted-foreground truncate">{c.nickname}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 hidden sm:table-cell">
                    <Badge variant="outline" className={`text-[10px] ${meta.badge}`}><Icon className="h-3 w-3 mr-1" />{meta.label}</Badge>
                  </td>
                  <td className="px-3 py-2 hidden md:table-cell text-muted-foreground">
                    {[c.city, c.state].filter(Boolean).join(" / ") || "—"}
                  </td>
                  <td className="px-3 py-2 hidden lg:table-cell text-muted-foreground truncate max-w-[220px]">{primary || "—"}</td>
                  <td className="px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1">
                      <button className="p-1.5 rounded hover:bg-background" onClick={() => onToggleFavorite(c)} aria-label="Favorito">
                        <Star className={`h-4 w-4 ${c.is_favorite ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 rounded hover:bg-background text-muted-foreground" aria-label="Ações"><MoreVertical className="h-4 w-4" /></button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onEdit(c)}>Editar</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => downloadVcard(c)}>vCard</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(c)}>Excluir</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ hasAny, onNew }: { hasAny: boolean; onNew: (cat?: ContactCategory) => void }) {
  if (hasAny) {
    return (
      <div className="bg-card border rounded-lg p-10 text-center">
        <Users2 className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
        <p className="font-medium">Nenhum contato encontrado</p>
        <p className="text-sm text-muted-foreground mt-1">Ajuste os filtros ou crie um novo contato.</p>
      </div>
    );
  }
  return (
    <div className="bg-card border rounded-lg p-8 text-center">
      <Users2 className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
      <p className="font-medium text-lg">Comece o seu catálogo ZFORCE</p>
      <p className="text-sm text-muted-foreground mt-1 mb-6">Cadastre lojas parceiras, cosplayers, influenciadores, fornecedores, mídia e mais.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-2xl mx-auto">
        {CATEGORIES.filter((c) => c.value !== "outro").map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => onNew(c.value)}
              className={`border rounded-lg p-3 text-left hover:border-primary/50 hover:shadow-sm transition ${c.badge}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-4 w-4" />
                <span className="font-semibold text-sm">{c.plural}</span>
              </div>
              <p className="text-[11px] opacity-80 leading-tight">{c.hint}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
