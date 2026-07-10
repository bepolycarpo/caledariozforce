import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus, Copy, Trash2, Pencil, Heart, Sparkles, Shield, User, Zap,
  MoreHorizontal, Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useRpgSheets, type CharacterSheet } from "@/hooks/use-rpg-sheets";
import { CharacterSheetDialog } from "./CharacterSheetDialog";

export function CharacterSheetList() {
  const { user, isAdmin, profile } = useAuth();
  const { sheets, loading, create, duplicate, remove } = useRpgSheets();

  const [editing, setEditing] = useState<CharacterSheet | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [confirmDel, setConfirmDel] = useState<CharacterSheet | null>(null);
  const [scope, setScope] = useState<"mine" | "all">("mine");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheets.filter((s) => {
      if (scope === "mine" && s.user_id !== user?.id) return false;
      if (!q) return true;
      const hay = [s.character_name, s.player_name, s.class_name, s.origin, s.archetype]
        .filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [sheets, query, scope, user?.id]);

  async function handleNew() {
    try {
      const created = await create({
        player_name: profile?.display_name ?? undefined,
      });
      setEditing(created);
      setDialogOpen(true);
      toast.success("Ficha criada. Boa aventura!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar ficha.");
    }
  }

  async function handleDuplicate(s: CharacterSheet) {
    try {
      const dup = await duplicate(s.id);
      toast.success(`"${dup.character_name}" duplicada.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao duplicar.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar personagem, classe, jogador…"
              className="pl-8 h-9"
            />
          </div>
          {isAdmin && (
            <div className="hidden sm:flex items-center border rounded-md p-0.5 bg-muted/40 text-xs">
              <button
                onClick={() => setScope("mine")}
                className={`px-2.5 py-1 rounded ${scope === "mine" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
              >
                Minhas
              </button>
              <button
                onClick={() => setScope("all")}
                className={`px-2.5 py-1 rounded ${scope === "all" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
              >
                Guilda inteira
              </button>
            </div>
          )}
        </div>
        <Button size="sm" onClick={handleNew} className="rounded-full">
          <Plus className="h-4 w-4 mr-1.5" /> Nova ficha
        </Button>
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground py-10 text-center">Carregando fichas…</div>
      ) : visible.length === 0 ? (
        <div className="relative overflow-hidden rounded-2xl border border-dashed border-primary/30 bg-card/60 p-10 text-center">
          <Sparkles className="h-8 w-8 mx-auto text-primary mb-2" />
          <h3 className="font-display text-lg font-semibold">Nenhuma ficha por aqui ainda</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Toda boa aventura começa com um personagem. Crie o seu — dê nome, classe e um propósito nerd.
          </p>
          <Button onClick={handleNew} size="sm" className="mt-4 rounded-full">
            <Plus className="h-4 w-4 mr-1.5" /> Criar minha primeira ficha
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((s) => (
            <SheetCard
              key={s.id}
              sheet={s}
              canEdit={s.user_id === user?.id || isAdmin}
              onOpen={() => { setEditing(s); setDialogOpen(true); }}
              onDuplicate={() => handleDuplicate(s)}
              onDelete={() => setConfirmDel(s)}
            />
          ))}
        </div>
      )}

      <CharacterSheetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        sheet={editing}
      />

      <AlertDialog open={!!confirmDel} onOpenChange={(v) => !v && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{confirmDel?.character_name}"?</AlertDialogTitle>
            <AlertDialogDescription>Essa ficha vai virar pó de fada. Sem volta.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!confirmDel) return;
                try { await remove(confirmDel.id); toast.success("Ficha excluída."); }
                catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao excluir."); }
                finally { setConfirmDel(null); }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SheetCard({
  sheet, canEdit, onOpen, onDuplicate, onDelete,
}: {
  sheet: CharacterSheet;
  canEdit: boolean;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const hpPct = Math.max(0, Math.min(100, (sheet.hp_current / Math.max(1, sheet.hp_max)) * 100));
  const hpTone = hpPct > 60 ? "bg-emerald-500" : hpPct > 25 ? "bg-amber-500" : "bg-destructive";

  return (
    <div
      className="group relative overflow-hidden rounded-xl border border-border/70 bg-card/80 backdrop-blur p-4 hover:border-primary/50 hover:shadow-glow transition cursor-pointer"
      onClick={onOpen}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-16 h-32 w-32 rounded-full bg-primary/10 blur-2xl group-hover:bg-primary/20 transition"
      />

      <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onOpen}>
              <Pencil className="h-4 w-4 mr-2" /> Abrir / editar
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDuplicate}>
              <Copy className="h-4 w-4 mr-2" /> Duplicar
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => window.print()}>
              <User className="h-4 w-4 mr-2" /> Imprimir / PDF
            </DropdownMenuItem>
            {canEdit && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" /> Excluir
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="relative flex items-start gap-3 pr-8">
        <div className="h-14 w-14 rounded-lg border border-border/70 bg-muted/50 overflow-hidden flex items-center justify-center shrink-0">
          {sheet.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sheet.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <User className="h-6 w-6 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-display text-base font-semibold leading-tight truncate">{sheet.character_name}</h4>
          <div className="text-xs text-muted-foreground truncate">
            {sheet.class_name ?? "Sem classe"} · Nível {sheet.level}
          </div>
          {sheet.player_name && (
            <div className="text-[11px] text-muted-foreground/80 truncate mt-0.5">🎭 {sheet.player_name}</div>
          )}
        </div>
      </div>

      <div className="relative mt-3 space-y-2">
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Heart className="h-3 w-3 text-destructive" /> Vida
            </span>
            <span className="tabular-nums font-medium">{sheet.hp_current}/{sheet.hp_max}</span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div className={`h-full transition-all ${hpTone}`} style={{ width: `${hpPct}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] gap-2">
          <span className="inline-flex items-center gap-1 chip-premium">
            <Sparkles className="h-3 w-3 text-primary" /> XP {sheet.xp}
          </span>
          <span className="inline-flex items-center gap-1 chip-premium">
            <Shield className="h-3 w-3 text-sky-500" /> Def {sheet.defense}
          </span>
          <span className="inline-flex items-center gap-1 chip-premium">
            <Zap className="h-3 w-3 text-amber-500" /> En {sheet.energy}
          </span>
        </div>

        <Button size="sm" variant="outline" className="w-full mt-1 rounded-full" onClick={(e) => { e.stopPropagation(); onOpen(); }}>
          Abrir ficha
        </Button>
      </div>
    </div>
  );
}
