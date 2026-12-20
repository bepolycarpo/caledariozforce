import { Link } from "react-router-dom";
import { forwardRef } from "react";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  FilterX,
  HelpCircle,
  Lock,
  Instagram,
  LogOut,
  CalendarRange,
  Trash2,
  MessageCircle,
  Package,
  Plus,
  Search,
  Shield,
  Smartphone,
  Target,
  AlertCircle,
  Swords,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SoundToggle } from "@/components/SoundToggle";
import { ProfileBadge } from "@/components/ProfileBadge";
import { POST_TYPES, POST_STATUSES } from "@/lib/posts";
import { PLATFORMS } from "@/lib/platforms";
import type { PresenceUser } from "@/hooks/use-presence";
import { BrandLogo } from "@/components/BrandLogo";
import { AskGemini } from "@/components/AskGemini";
import { QuickMessagePopover } from "@/components/QuickMessagePopover";
import { CreateNewMenu, type CreateNewKind } from "@/components/CreateNewMenu";

export type ColorBy = "type" | "status";

export interface LayoutSidebarProps {
  isAdmin: boolean;
  onSignOut: () => void;
  onCreateNew: (kind: CreateNewKind) => void;
  onOpenInstagram: () => void;
  onOpenInstall: () => void;
  onOpenCommandPalette: () => void;
  onOpenChat: () => void;
  onOpenChatWith: (name: string) => void;
  chatUnread: number;
  metrics: { total: number; ideia: number; agendado: number; concluidos: number; concluidosPct: number };
  presence: PresenceUser[];
  filtersActive: boolean;
  onClearFilters: () => void;
  search: string;
  onSearchChange: (v: string) => void;
  filterType: string;
  onFilterTypeChange: (v: string) => void;
  filterStatus: string;
  onFilterStatusChange: (v: string) => void;
  filterCompleted: string;
  onFilterCompletedChange: (v: string) => void;
  colorBy: ColorBy;
  onColorByChange: (v: ColorBy) => void;
  reminderHours: number;
  reminderMin: number;
  reminderMax: number;
  reminderStep: number;
  onReminderChange: (v: number) => void;
  lastUpdate: Date;
}

export const LayoutSidebar = forwardRef<HTMLInputElement, LayoutSidebarProps>(function LayoutSidebar(
  {
    isAdmin,
    onSignOut,
    onCreateNew,
    onOpenInstagram,
    onOpenInstall,
    onOpenCommandPalette,
    onOpenChat,
    onOpenChatWith,
    chatUnread,
    metrics,
    presence,
    filtersActive,
    onClearFilters,
    search,
    onSearchChange,
    filterType,
    onFilterTypeChange,
    filterStatus,
    onFilterStatusChange,
    filterCompleted,
    onFilterCompletedChange,
    colorBy,
    onColorByChange,
    reminderHours,
    reminderMin,
    reminderMax,
    reminderStep,
    onReminderChange,
    lastUpdate,
  },
  searchInputRef,
) {
  const concluidosPct = metrics.concluidosPct;
  const clampReminder = (v: number) =>
    Math.min(reminderMax, Math.max(reminderMin, Number.isFinite(v) ? v : 0));

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <BrandLogo className="h-9 w-auto mb-1" />
          <p className="sr-only">Agenda ZFORCE — Central de Comando Nerd editorial colaborativo</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-primary/80 font-bold flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full bg-primary animate-pulse" /> Central de Comando Nerd
          </p>
        </div>
        <ThemeToggle />
      </div>

      <ProfileBadge />

      <SectionLabel>Central</SectionLabel>


      <CreateNewMenu onSelect={onCreateNew}>
        <Button
          className="w-full bg-gradient-primary hover:opacity-95 shadow-premium hover:shadow-glow transition-smooth border-0 justify-between group"
          size="lg"
          aria-label="Criar novo"
        >
          <span className="inline-flex items-center">
            <Plus className="h-4 w-4 mr-2" /> Criar novo
          </span>
          <ChevronDown className="h-4 w-4 opacity-80 group-data-[state=open]:rotate-180 transition-transform" />
        </Button>
      </CreateNewMenu>

      <Button onClick={onOpenChat} variant="outline" className="w-full justify-start relative" size="lg">
        <MessageCircle className="h-4 w-4 mr-2" /> Mensagens
        {chatUnread > 0 && (
          <Badge className="ml-2 h-5 min-w-5 px-1.5 rounded-full text-[10px]">
            {chatUnread > 99 ? "99+" : chatUnread}
          </Badge>
        )}
      </Button>

      <Button asChild variant="outline" className="w-full justify-start" size="lg">
        <Link to="/painel"><Target className="h-4 w-4 mr-2" /> Painel de Operações</Link>
      </Button>

      <Button asChild variant="ghost" className="w-full justify-start" size="sm">
        <Link to="/pendencias"><AlertCircle className="h-4 w-4 mr-2" /> Pendências</Link>
      </Button>

      <Button asChild variant="ghost" className="w-full justify-start" size="sm">
        <Link to="/lixeira"><Trash2 className="h-4 w-4 mr-2" /> Lixeira</Link>
      </Button>

      <Button asChild variant="ghost" className="w-full justify-start" size="sm">
        <Link to="/inventario"><Package className="h-4 w-4 mr-2" /> Inventário</Link>
      </Button>

      <Button asChild variant="ghost" className="w-full justify-start" size="sm">
        <Link to="/operacoes"><CalendarRange className="h-4 w-4 mr-2" /> Missões da semana</Link>
      </Button>

      <Button asChild variant="ghost" className="w-full justify-start" size="sm">
        <Link to="/ajuda"><HelpCircle className="h-4 w-4 mr-2" /> Central de Ajuda</Link>
      </Button>


      <Button
        onClick={onOpenInstagram}
        size="lg"
        className="w-full justify-start border-0 text-white bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 hover:opacity-95 shadow-premium"
      >
        <Instagram className="h-4 w-4 mr-2" /> Instagram
      </Button>

      <button
        type="button"
        onClick={onOpenInstall}
        className="w-full flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        <Smartphone className="h-3 w-3" /> Instalar no celular
      </button>


      <button
        type="button"
        onClick={onOpenCommandPalette}
        className="md:hidden w-full flex items-center gap-2 text-xs text-muted-foreground border rounded-md px-3 py-2 hover:bg-accent/50 hover:text-foreground transition-colors"
        aria-label="Abrir paleta de comandos (Ctrl+K)"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Buscar ou pular para…</span>
        <kbd className="ml-auto text-[10px] font-mono bg-muted border rounded px-1.5 py-0.5">Ctrl K</kbd>
      </button>

      <div className="space-y-2.5">
        <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em]">Resumo do mês</h2>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-card rounded-xl p-3 text-center border border-border/60 shadow-xs transition-smooth hover:shadow-premium-sm hover:border-primary/30">
            <div className="font-display text-2xl font-bold text-primary tabular-nums">{metrics.total}</div>
            <div className="text-[10px] text-muted-foreground leading-tight mt-1 uppercase tracking-wider">Total</div>
          </div>
          <div className="bg-card rounded-xl p-3 text-center border border-border/60 shadow-xs transition-smooth hover:shadow-premium-sm hover:border-primary/30">
            <div className="font-display text-2xl font-bold text-primary tabular-nums">{metrics.ideia}</div>
            <div className="text-[10px] text-muted-foreground leading-tight mt-1 uppercase tracking-wider">Em planejamento/Roteiro</div>
          </div>
          <div className="bg-card rounded-xl p-3 text-center border border-border/60 shadow-xs transition-smooth hover:shadow-premium-sm hover:border-primary/30">
            <div className="font-display text-2xl font-bold text-primary tabular-nums">{metrics.agendado}</div>
            <div className="text-[10px] text-muted-foreground leading-tight mt-1 uppercase tracking-wider">Agendado</div>
          </div>
          <div className="bg-success/10 rounded-xl p-3 text-center border border-success/25 shadow-xs transition-smooth hover:shadow-premium-sm">
            <div className="font-display text-2xl font-bold text-success flex items-center justify-center gap-1 tabular-nums">
              <CheckCircle2 className="h-4 w-4" /> {metrics.concluidos}
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight mt-1 uppercase tracking-wider">Concluídos ({concluidosPct}%)</div>
          </div>
        </div>
        {metrics.total > 0 && (
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={concluidosPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${concluidosPct}% concluídos`}>
            <div className="h-full bg-gradient-to-r from-success to-success/70 transition-all" style={{ width: `${concluidosPct}%` }} />
          </div>
        )}
      </div>

      <div className="py-1">
        <AskGemini />
      </div>

      <SectionLabel>Equipe</SectionLabel>
      <div className="space-y-2">

        <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em] flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> Online agora ({presence.length})
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {presence.slice(0, 12).map((u) => (
            <QuickMessagePopover key={u.key} name={u.name} onOpenFull={onOpenChatWith}>
              <button
                type="button"
                title={u.name}
                aria-label={`Enviar mensagem para ${u.name}`}
                className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center ring-1 ring-background hover:ring-2 hover:ring-primary/60 transition-all cursor-pointer"
              >
                {(u.name || "?").slice(0, 2).toUpperCase()}
              </button>
            </QuickMessagePopover>
          ))}
          {presence.length === 0 && <span className="text-xs text-muted-foreground">Apenas você.</span>}
        </div>

        <Button
          onClick={onOpenChat}
          variant="secondary"
          size="sm"
          className="w-full relative bg-gradient-to-r from-primary/15 to-primary/5 hover:from-primary/20 hover:to-primary/10 border border-primary/20"
        >
          <MessageCircle className="h-3.5 w-3.5 mr-1.5 text-primary" />
          Chat
          {chatUnread > 0 && (
            <Badge className="ml-2 h-4 min-w-4 px-1 rounded-full text-[9px]">
              {chatUnread > 99 ? "99+" : chatUnread}
            </Badge>
          )}
        </Button>
      </div>


      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em]">Filtros</h2>
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-6 px-1.5 text-[11px]" aria-label="Limpar filtros">
              <FilterX className="h-3 w-3 mr-1" /> Limpar
            </Button>
          )}
        </div>
        <div className="relative">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input ref={searchInputRef} value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="Buscar (atalho: /)" className="pl-8" aria-label="Buscar postagens" />
        </div>
        <Select value={filterType} onValueChange={onFilterTypeChange}>
          <SelectTrigger aria-label="Filtrar por tipo"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {POST_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.value}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={onFilterStatusChange}>
          <SelectTrigger aria-label="Filtrar por status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterCompleted} onValueChange={onFilterCompletedChange}>
          <SelectTrigger aria-label="Filtrar por conclusão"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Concluídos e pendentes</SelectItem>
            <SelectItem value="open">Apenas pendentes</SelectItem>
            <SelectItem value="done">Apenas concluídos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em]">Aparência</h2>
        <Select value={colorBy} onValueChange={(v) => onColorByChange(v as ColorBy)}>
          <SelectTrigger aria-label="Colorir por"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="type">Colorir por tipo</SelectItem>
            <SelectItem value="status">Colorir por status</SelectItem>
          </SelectContent>
        </Select>

        {colorBy === "type" && (
          <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por tipo">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Tipo</div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {POST_TYPES.map((t) => (
                <div key={t.value} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: `hsl(var(--${t.color}))` }}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-foreground truncate">{t.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por status">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Status (bolinha no calendário)</div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            {POST_STATUSES.map((s) => (
              <div key={s.value} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-background"
                  style={{ backgroundColor: `hsl(var(--${s.color}))` }}
                  aria-hidden="true"
                />
                <span className="text-xs text-foreground truncate">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por plataforma">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Onde vai ser postado</div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            {PLATFORMS.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.value} className="flex items-center gap-1.5">
                  <span
                    className="h-4 w-4 rounded-sm shrink-0 flex items-center justify-center text-white"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <span className="text-xs text-foreground truncate">{p.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <SectionLabel>Sistema</SectionLabel>
      <div className="space-y-2">
        <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em]">Lembretes</h2>

        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={reminderMin}
            max={reminderMax}
            step={reminderStep}
            value={reminderHours}
            onChange={(e) => onReminderChange(clampReminder(Number(e.target.value)))}
            aria-label={`Horas antes do lembrete (entre ${reminderMin} e ${reminderMax})`}
            aria-invalid={reminderHours < reminderMin || reminderHours > reminderMax}
            className="w-20"
          />
          <span className="text-xs text-muted-foreground">horas antes (status Agendado) · máx {reminderMax}h</span>
        </div>
      </div>

      {/* Conta e administração ficam no rodapé: o topo é para criar e navegar. */}
      <SectionLabel>Conta</SectionLabel>
      <div className="flex flex-wrap gap-2">
        {isAdmin && (
          <Button asChild variant="ghost" size="sm" className="flex-1 justify-start">
            <Link to="/usuarios"><Shield className="h-4 w-4 mr-1.5" /> Usuários</Link>
          </Button>
        )}
        {isAdmin && (
          <Button asChild variant="ghost" size="sm" className="flex-1 justify-start">
            <Link to="/alertas"><BellRing className="h-4 w-4 mr-1.5" /> Alertas</Link>
          </Button>
        )}
        <SoundToggle className="flex-1" />
        <Button variant="ghost" size="sm" onClick={onSignOut} className="flex-1 justify-start text-muted-foreground hover:text-destructive">
          <LogOut className="h-4 w-4 mr-1.5" /> Sair
        </Button>
      </div>

      <div className="text-[11px] text-muted-foreground pt-2 border-t">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-publicado mr-1.5 align-middle animate-pulse" />
        Atualizado {formatDistanceToNow(lastUpdate, { locale: ptBR, addSuffix: true })}
      </div>
    </>
  );
});

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pt-1 -mb-1">
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-primary/30 to-transparent" />
      <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary/70">{children}</span>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-l from-primary/10 to-transparent" />
    </div>
  );
}
