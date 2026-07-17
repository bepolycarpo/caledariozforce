import { memo, type ReactNode } from "react";
import { KIND_META, type DailyKind } from "@/lib/daily";

interface Props {
  kind: DailyKind;
  count: number;
  children: ReactNode;
}

function DailySectionBase({ kind, count, children }: Props) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <section>
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
        <span className={`h-6 w-6 rounded flex items-center justify-center ${meta.tint}`}>
          <Icon className={`h-3.5 w-3.5 ${meta.accent}`} />
        </span>
        {meta.label}
        <span className="text-muted-foreground/70">· {count}</span>
      </h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

export const DailySection = memo(DailySectionBase);
