import { Link } from "react-router-dom";
import {
  AlertCircle,
  BellRing,
  HelpCircle,
  Instagram,
  Lock,
  LogOut,
  MessageCircle,
  PanelLeftOpen,
  Plus,
  Search,
  Shield,
  Swords,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/ThemeToggle";
import zforceBrasao from "@/assets/zforce-brasao.jpg.asset.json";

interface SidebarRailProps {
  isAdmin: boolean;
  onExpand: () => void;
  onSignOut: () => void;
  onCreateNew: () => void;
  onOpenChat: () => void;
  onOpenInstagram: () => void;
  onOpenCommandPalette: () => void;
  chatUnread: number;
}

type RailItem = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  to?: string;
  badge?: number;
  highlight?: boolean;
  className?: string;
};

export function SidebarRail({
  isAdmin,
  onExpand,
  onSignOut,
  onCreateNew,
  onOpenChat,
  onOpenInstagram,
  onOpenCommandPalette,
  chatUnread,
}: SidebarRailProps) {
  const items: RailItem[] = [
    { label: "Criar novo", icon: Plus, onClick: onCreateNew, highlight: true },
    { label: "Buscar (Ctrl+K)", icon: Search, onClick: onOpenCommandPalette },
    { label: "Mensagens", icon: MessageCircle, onClick: onOpenChat, badge: chatUnread },
    { label: "Painel de Operações", icon: Target, to: "/painel" },
    { label: "Pendências", icon: AlertCircle, to: "/pendencias" },
    { label: "Tarefas da Guilda", icon: Swords, to: "/tarefas-da-guilda" },
    { label: "Progresso da Guilda", icon: Shield, to: "/guilda" },
    { label: "Meu Espaço", icon: Lock, to: "/meu-espaco" },
    { label: "Missões estratégicas", icon: Target, to: "/operacoes" },
    { label: "Central de Ajuda", icon: HelpCircle, to: "/ajuda" },
    { label: "Instagram", icon: Instagram, onClick: onOpenInstagram },
  ];

  if (isAdmin) {
    items.push(
      { label: "Usuários", icon: Shield, to: "/usuarios" },
      { label: "Alertas", icon: BellRing, to: "/alertas" },
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-full flex-col items-center gap-1 py-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onExpand}
              aria-label="Expandir menu lateral"
              className="h-10 w-10 rounded-lg flex items-center justify-center hover:bg-accent/60 transition-colors focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Expandir menu</TooltipContent>
        </Tooltip>

        <img
          src={zforceBrasao.url}
          alt="ZForce"
          className="h-9 w-9 rounded-md object-cover my-1"
        />

        <div className="w-8 h-px bg-border/70 my-1" />

        <nav className="flex flex-col items-center gap-1 flex-1 overflow-y-auto w-full px-1">
          {items.map((item) => {
            const Icon = item.icon;
            const content = (
              <span className="relative inline-flex">
                <Icon className="h-4 w-4" />
                {item.badge && item.badge > 0 ? (
                  <Badge className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 rounded-full text-[9px] pointer-events-none">
                    {item.badge > 9 ? "9+" : item.badge}
                  </Badge>
                ) : null}
              </span>
            );
            const baseClass =
              "h-10 w-10 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
            const styleClass = item.highlight
              ? "bg-gradient-primary text-primary-foreground shadow-premium hover:opacity-95"
              : "hover:bg-accent/60 text-foreground/80 hover:text-foreground";
            return (
              <Tooltip key={item.label}>
                <TooltipTrigger asChild>
                  {item.to ? (
                    <Link to={item.to} aria-label={item.label} className={`${baseClass} ${styleClass}`}>
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={item.onClick}
                      aria-label={item.label}
                      className={`${baseClass} ${styleClass}`}
                    >
                      {content}
                    </button>
                  )}
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>

        <div className="w-8 h-px bg-border/70 my-1" />

        <ThemeToggle />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onSignOut}
              aria-label="Sair"
              className="h-10 w-10"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Sair</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
