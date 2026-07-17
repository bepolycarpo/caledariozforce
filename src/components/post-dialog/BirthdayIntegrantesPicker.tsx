import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Cake, Search, X } from "lucide-react";
import type { PostDialogProfile } from "./types";

interface Props {
  profiles: PostDialogProfile[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

/* ------------------------------------------------------------------ */
/* Seletor de integrantes ZForce para postagens de aniversário          */
/* ------------------------------------------------------------------ */
export function BirthdayIntegrantesPicker({
  profiles,
  selectedIds,
  onChange,
}: Props) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? profiles.filter((p) => `${p.display_name ?? ""} ${p.email}`.toLowerCase().includes(q))
    : profiles;
  const selected = profiles.filter((p) => selectedIds.includes(p.id));
  const toggle = (id: string) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };
  const initials = (p: { display_name: string | null; email: string }) =>
    (p.display_name || p.email).split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

  return (
    <div className="rounded-lg border border-pink-500/30 bg-pink-500/5 p-3 space-y-3">
      <div className="flex items-start gap-2">
        <div className="h-8 w-8 rounded-lg bg-pink-500/15 flex items-center justify-center shrink-0">
          <Cake className="h-4 w-4 text-pink-600 dark:text-pink-400" />
        </div>
        <div className="flex-1 min-w-0">
          <Label className="text-sm font-semibold">Integrantes aniversariantes</Label>
          <p className="text-xs text-muted-foreground mt-0.5">
            Vincule os integrantes da ZForce que estão fazendo aniversário nesta postagem.
          </p>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((p) => (
            <Badge key={p.id} variant="secondary" className="gap-1.5 pl-1 pr-1.5 py-0.5">
              <span className="h-5 w-5 rounded-full bg-pink-500/20 text-pink-700 dark:text-pink-300 text-[10px] font-semibold flex items-center justify-center overflow-hidden">
                {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(p)}
              </span>
              <span className="text-[11px]">{p.display_name || p.email}</span>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remover"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar integrante…"
          className="h-8 pl-7 text-sm"
        />
      </div>

      <div className="max-h-52 overflow-y-auto rounded-md border bg-background divide-y">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            {profiles.length === 0 ? "Nenhum integrante cadastrado." : "Nenhum resultado."}
          </p>
        ) : (
          filtered.map((p) => {
            const checked = selectedIds.includes(p.id);
            return (
              <label
                key={p.id}
                className="flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer hover:bg-muted/50"
              >
                <Checkbox checked={checked} onCheckedChange={() => toggle(p.id)} />
                <span className="h-6 w-6 rounded-full bg-muted text-[10px] font-semibold flex items-center justify-center overflow-hidden shrink-0">
                  {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(p)}
                </span>
                <span className="flex-1 truncate">
                  <span className="font-medium">{p.display_name || "(sem nome)"}</span>
                  <span className="text-[10px] text-muted-foreground ml-1.5">{p.email}</span>
                </span>
              </label>
            );
          })
        )}
      </div>

      {selected.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          {selected.length} integrante{selected.length > 1 ? "s" : ""} vinculado{selected.length > 1 ? "s" : ""}.
        </p>
      )}
    </div>
  );
}
