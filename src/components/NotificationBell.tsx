import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotifications, type NotificationItem } from "@/hooks/use-notifications";
import { supabase } from "@/integrations/supabase/client";
import type { Post } from "@/lib/posts";

interface Props {
  onOpenPost?: (post: Post) => void;
  // Optional shared state — when provided, this bell reads from it instead
  // of subscribing on its own. Prevents duplicate realtime subscriptions when
  // multiple bells are mounted (e.g. mobile header + desktop header).
  shared?: ReturnType<typeof useNotifications>;
}

export function NotificationBell({ onOpenPost, shared }: Props) {
  const own = useNotifications({ enabled: !shared });
  const source = shared ?? own;
  const { items, unread, markAllRead, clearAll } = source;
  const [open, setOpen] = useState(false);

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (v && unread > 0) {
      // mark as read shortly after opening so the badge doesn't flash
      setTimeout(() => markAllRead(), 400);
    }
  };

  const openPost = async (n: NotificationItem) => {
    setOpen(false);
    if (!onOpenPost) return;
    const { data } = await supabase.from("posts").select("*").eq("id", n.postId).maybeSingle();
    if (data) onOpenPost(data as Post);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notificações (${unread} não lidas)`} className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center leading-none">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <div className="text-sm font-semibold">Notificações</div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <>
                <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px]" onClick={markAllRead} title="Marcar todas como lidas">
                  <CheckCheck className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px]" onClick={clearAll} title="Limpar tudo">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Nenhuma notificação ainda.
              <div className="mt-1 opacity-70">Novas postagens da equipe aparecem aqui.</div>
            </div>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openPost(n)}
                    className="w-full text-left px-3 py-2.5 hover:bg-accent/50 transition-colors flex flex-col gap-0.5"
                  >
                    <div className="flex items-center gap-2">
                      {n.at > 0 && (
                        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${!n.read ? "bg-primary" : "bg-transparent"}`} />
                      )}
                      <span className="text-xs font-medium truncate flex-1">Nova postagem: {n.title}</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground ml-3.5">
                      {n.date} · {formatDistanceToNow(new Date(n.at), { locale: ptBR, addSuffix: true })}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
