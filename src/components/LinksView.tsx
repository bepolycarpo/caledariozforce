import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Copy, Ellipsis, ExternalLink, Eye, EyeOff, Pencil, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LINK_CATEGORIES, getLinkCategory, type ImportantLink, type LinkCategory } from "@/lib/links";
import { LinkDialog } from "@/components/LinkDialog";

export function LinksView() {
  const [items, setItems] = useState<ImportantLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [activeCat, setActiveCat] = useState<LinkCategory | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ImportantLink | null>(null);
  const [defaultCat, setDefaultCat] = useState<LinkCategory | undefined>(undefined);
  const [showPw, setShowPw] = useState<Set<string>>(new Set());

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("important_links" as any)
      .select("*")
      .order("category", { ascending: true })
      .order("label", { ascending: true });
    if (error) { toast.error("Não foi possível carregar"); setLoading(false); return; }
    setItems((data as unknown as ImportantLink[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel(`important-links-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "important_links" }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((it) => {
      if (activeCat !== "all" && it.category !== activeCat) return false;
      if (!needle) return true;
      return [it.label, it.url, it.username, it.notes].filter(Boolean).some((s) => s!.toLowerCase().includes(needle));
    });
  }, [items, q, activeCat]);

  const grouped = useMemo(() => {
    const m: Record<string, ImportantLink[]> = {};
    for (const it of filtered) (m[it.category] ||= []).push(it);
    return m;
  }, [filtered]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const it of items) m[it.category] = (m[it.category] ?? 0) + 1;
    return m;
  }, [items]);

  const openNew = (cat?: LinkCategory) => { setEditing(null); setDefaultCat(cat); setDialogOpen(true); };
  const openEdit = (it: ImportantLink) => { setEditing(it); setDefaultCat(undefined); setDialogOpen(true); };

  const copy = async (label: string, val: string | null) => {
    if (!val) return;
    try { await navigator.clipboard.writeText(val); toast.success(`${label} copiado`); } catch { toast.error("Não deu para copiar"); }
  };

  const togglePw = (id: string) => setShowPw((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar link, usuário, observação…" className="pl-8" aria-label="Buscar link" />
        </div>
        <Button onClick={() => openNew()} className="shrink-0"><Plus className="h-4 w-4 mr-1.5" /> Novo link</Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant={activeCat === "all" ? "default" : "outline"} className="rounded-full h-8" onClick={() => setActiveCat("all")}>
          Todas <Badge variant="secondary" className="ml-1.5">{items.length}</Badge>
        </Button>
        {LINK_CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = activeCat === c.value;
          return (
            <Button key={c.value} size="sm" variant={active ? "default" : "outline"} className="rounded-full h-8" onClick={() => setActiveCat(c.value)}>
              <Icon className="h-3.5 w-3.5 mr-1.5" /> {c.label}
              <Badge variant="secondary" className="ml-1.5">{counts[c.value] ?? 0}</Badge>
            </Button>
          );
        })}
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Carregando…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            {items.length === 0 ? "Ainda não há nenhum link salvo." : "Nada encontrado com esses filtros."}
          </p>
          {items.length === 0 && (
            <Button onClick={() => openNew()}><Plus className="h-4 w-4 mr-1.5" /> Adicionar o primeiro link</Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {LINK_CATEGORIES.filter((c) => grouped[c.value]?.length).map((c) => {
            const Icon = c.icon;
            const list = grouped[c.value];
            return (
              <section key={c.value} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-white ${c.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    {c.label}
                    <span className="text-xs text-muted-foreground font-normal">· {c.hint}</span>
                  </h3>
                  <Button size="sm" variant="ghost" onClick={() => openNew(c.value)} className="h-7">
                    <Plus className="h-3.5 w-3.5 mr-1" /> adicionar
                  </Button>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {list.map((it) => {
                    const cat = getLinkCategory(it.category);
                    const CIcon = cat.icon;
                    const isPwVisible = showPw.has(it.id);
                    return (
                      <li key={it.id} className="rounded-lg border bg-card p-3 space-y-2 hover:shadow-premium-sm transition-shadow">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white ${cat.color}`}>
                            <CIcon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">{it.label}</div>
                            {it.url && (
                              <a href={it.url} target="_blank" rel="noreferrer" className="text-xs text-primary underline underline-offset-2 break-all inline-flex items-center gap-1">
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate">{it.url}</span>
                              </a>
                            )}
                          </div>
                          <Button aria-label="Editar" size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => openEdit(it)} aria-label="Editar">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {(it.username || it.password) && (
                          <div className="grid grid-cols-1 gap-1 rounded-md bg-muted/40 p-2 text-xs">
                            {it.username && (
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-muted-foreground shrink-0 w-16">Usuário</span>
                                <span className="font-mono truncate flex-1">{it.username}</span>
                                <Button aria-label="Copiar" size="icon" variant="ghost" className="h-6 w-6" onClick={() => copy("Usuário", it.username)} aria-label="Copiar usuário">
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                            {it.password && (
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-muted-foreground shrink-0 w-16">Senha</span>
                                <span className="font-mono truncate flex-1">{isPwVisible ? it.password : "•".repeat(Math.min(12, it.password.length))}</span>
                                <Button aria-label="Ocultar" size="icon" variant="ghost" className="h-6 w-6" onClick={() => togglePw(it.id)} aria-label={isPwVisible ? "Ocultar senha" : "Ver senha"}>
                                  {isPwVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                </Button>
                                <Button aria-label="Copiar" size="icon" variant="ghost" className="h-6 w-6" onClick={() => copy("Senha", it.password)} aria-label="Copiar senha">
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                        {it.notes && (
                          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <Ellipsis className="h-3 w-3 mt-0.5 shrink-0" />
                            <span className="whitespace-pre-wrap break-words">{it.notes}</span>
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground pt-2 border-t">
        ⚠️ Área compartilhada com todos os usuários aprovados. Só coloque senhas que a equipe realmente precisa dividir.
      </p>

      <LinkDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        defaultCategory={defaultCat}
        onSaved={load}
      />
    </div>
  );
}
