import { useCallback, useMemo } from "react";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ListRow } from "@/components/list-view/ListRow";
import { type Post } from "@/lib/posts";

interface Props {
  posts: Post[];
  onSelectPost: (p: Post) => void;
}

export function ListView({ posts, onSelectPost }: Props) {
  const sorted = useMemo(
    () =>
      [...posts].sort((a, b) =>
        (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")),
      ),
    [posts],
  );

  const handleSelect = useCallback((p: Post) => onSelectPost(p), [onSelectPost]);

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={CalendarX}
        title="Nada por aqui ainda"
        hints={[
          "A paz reinou… por enquanto. Aproveita pra planejar a próxima missão.",
          "Filtros zerados costumam trazer surpresas. Ou pressione N para criar uma postagem.",
          "Sem postagens visíveis. Bora abastecer o calendário editorial?",
        ]}
      />
    );
  }

  return (
    <div className="bg-card rounded-2xl border border-border/70 divide-y overflow-hidden shadow-premium-sm">
      {sorted.map((p) => (
        <ListRow key={p.id} post={p} onSelect={handleSelect} />
      ))}
    </div>
  );
}
