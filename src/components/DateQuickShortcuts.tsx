import { Button } from "@/components/ui/button";

interface Props {
  value: string;
  onChange: (isoDate: string) => void;
  /** Optional: minimum date (YYYY-MM-DD). Shortcuts before it are hidden. */
  min?: string;
  className?: string;
}

/**
 * Small row of one-tap date shortcuts: Hoje · Amanhã · +7d · +15d.
 * Renders below/next to a <input type="date" />. Keeps the dialog "amável":
 * the user rarely needs to open the calendar picker.
 */
export function DateQuickShortcuts({ value, onChange, min, className = "" }: Props) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const iso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  };
  const add = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return iso(d);
  };
  const opts: Array<{ label: string; date: string }> = [
    { label: "Hoje", date: iso(today) },
    { label: "Amanhã", date: add(1) },
    { label: "+7 dias", date: add(7) },
    { label: "+15 dias", date: add(15) },
  ];
  const visible = min ? opts.filter((o) => o.date >= min) : opts;
  if (visible.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {visible.map((o) => {
        const active = value === o.date;
        return (
          <Button
            key={o.label}
            type="button"
            variant={active ? "default" : "outline"}
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={() => onChange(o.date)}
          >
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}
