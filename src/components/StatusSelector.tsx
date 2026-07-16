import { POST_STATUSES, STATUS_CATEGORIES, normalizeStatus } from "@/lib/posts";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

/**
 * Chips agrupados por categoria (Produção / Refinamento / Finalização),
 * conforme a proposta do usuário. Substitui o Select padrão para dar contexto
 * visual e reduzir cliques.
 */
export function StatusSelector({ value, onChange }: Props) {
  const normalized = normalizeStatus(value);
  return (
    <div className="space-y-3 rounded-lg border bg-card/60 p-3">
      {STATUS_CATEGORIES.map((cat) => {
        const items = POST_STATUSES.filter((s) => s.category === cat.id);
        return (
          <div key={cat.id}>
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-1.5 flex items-center gap-1.5">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: cat.accent }}
              />
              {cat.label}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {items.map((s) => {
                const active = normalized === s.value;
                const tint = `hsl(var(--${s.color}))`;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => onChange(s.value)}
                    aria-pressed={active}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all hover-scale"
                    style={
                      active
                        ? {
                            backgroundColor: tint,
                            borderColor: tint,
                            color: "hsl(var(--primary-foreground))",
                            boxShadow: `0 0 12px ${tint}`,
                          }
                        : {
                            backgroundColor: `color-mix(in oklab, ${tint} 8%, transparent)`,
                            borderColor: `color-mix(in oklab, ${tint} 35%, transparent)`,
                            color: tint,
                          }
                    }
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: active ? "hsl(var(--primary-foreground))" : tint }}
                    />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
