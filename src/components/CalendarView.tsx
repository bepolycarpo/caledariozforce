import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { typeColor, type Post } from "@/lib/posts";

interface Props {
  posts: Post[];
  currentMonth: Date;
  onSelectPost: (p: Post) => void;
  onCreateAt: (date: string) => void;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarView({ posts, currentMonth, onSelectPost, onCreateAt }: Props) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const cells: { date: string | null; day: number | null }[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;
    if (dayNum < 1 || dayNum > daysInMonth) {
      cells.push({ date: null, day: null });
    } else {
      const d = new Date(year, month, dayNum);
      cells.push({ date: d.toISOString().slice(0, 10), day: dayNum });
    }
  }

  const postsByDate = posts.reduce<Record<string, Post[]>>((acc, p) => {
    (acc[p.date] ||= []).push(p);
    return acc;
  }, {});

  return (
    <div className="bg-card rounded-lg border overflow-hidden">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-2 py-2 text-xs font-medium text-muted-foreground text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((cell, i) => {
          const dayPosts = cell.date ? postsByDate[cell.date] || [] : [];
          const isToday = cell.date === todayStr;
          return (
            <div
              key={i}
              className={`min-h-[110px] sm:min-h-[130px] border-r border-b last:border-r-0 p-1.5 group ${
                !cell.date ? "bg-muted/20" : "bg-card"
              }`}
            >
              {cell.day && (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-medium ${isToday ? "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center" : "text-muted-foreground px-1"}`}>
                      {cell.day}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => cell.date && onCreateAt(cell.date)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-1">
                    {dayPosts.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => onSelectPost(p)}
                        className="w-full text-left text-[11px] leading-tight rounded px-1.5 py-1 truncate text-white hover:opacity-90 transition-opacity"
                        style={{ backgroundColor: typeColor(p.type) }}
                        title={`${p.type} • ${p.status} • ${p.title}`}
                      >
                        {p.time ? <span className="font-semibold mr-1">{p.time.slice(0,5)}</span> : null}
                        {p.title}
                      </button>
                    ))}
                    {dayPosts.length > 4 && (
                      <div className="text-[10px] text-muted-foreground px-1">+{dayPosts.length - 4} mais</div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
