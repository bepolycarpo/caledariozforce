import { Home, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { NotificationBell } from "@/components/NotificationBell";
import { EnableNotificationsButton } from "@/components/EnableNotificationsButton";
import { CombatHUD } from "@/components/CombatHUD";
import { UserXpWidget } from "@/components/gamification/UserXpWidget";
import { useUserProgress } from "@/hooks/use-user-progress";
import { HelpButton } from "@/components/help";
import type { Post } from "@/lib/posts";
import type { useNotifications } from "@/hooks/use-notifications";
import { APP_EVENTS, dispatchAppEvent } from "@/lib/app-keys";

interface Props {
  title: string;
  subtitle?: string;
  onOpenCommandPalette: () => void;
  onOpenPost?: (p: Post) => void;
  notifications?: ReturnType<typeof useNotifications>;
  helpTopicId?: string;
}

export function AppHeader({ title, subtitle, onOpenCommandPalette, onOpenPost, notifications, helpTopicId }: Props) {
  const { progress, loading } = useUserProgress();
  return (
    <div className="no-print mb-5 space-y-3">
      <CombatHUD />
      <div className="hidden md:flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
            ZForces · {subtitle || "Painel"}
          </div>
          <div className="font-display text-xl font-semibold truncate">{title}</div>
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground border rounded-full px-3.5 py-2 hover:bg-accent/50 hover:text-foreground transition-colors w-72 max-w-[40vw]"
          aria-label="Abrir busca global (Ctrl+K)"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="truncate">Buscar postagens, eventos, ações…</span>
          <kbd className="ml-auto text-[10px] font-mono bg-muted border rounded px-1.5 py-0.5">Ctrl K</kbd>
        </button>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-full border hover:bg-accent/50"
          aria-label="Abrir busca global"
        >
          <Search className="h-4 w-4" />
        </button>

        <Link
          to="/"
          onClick={() => dispatchAppEvent(APP_EVENTS.goHome)}
          className="inline-flex items-center justify-center h-9 w-9 rounded-full border hover:bg-accent/50"
          aria-label="Ir para a página inicial (calendário do mês)"
          title="Página inicial"
        >
          <Home className="h-4 w-4" />
        </Link>

        <EnableNotificationsButton compact />
        <UserXpWidget progress={progress} loading={loading} compact />
        <NotificationBell onOpenPost={onOpenPost} shared={notifications} />
        {helpTopicId && <HelpButton topicId={helpTopicId} />}
      </div>
    </div>
  );
}
