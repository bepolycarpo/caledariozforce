import { Link } from "react-router-dom";
import { forwardRef } from "react";
import { CheckCircle2, FilterX, Instagram, LogOut, MessageCircle, Mic, Plus, Search, Send, Shield, Smartphone, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProfileBadge } from "@/components/ProfileBadge";
import { POST_TYPES, POST_STATUSES } from "@/lib/posts";
import { PLATFORMS } from "@/lib/platforms";
import type { PresenceUser } from "@/hooks/use-presence";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import { AskGemini } from "@/components/AskGemini";

export type ColorBy = "type" | "status";

interface SidebarProps {
  isAdmin: boolean;
  onSignOut: () => void;
 onNewPost: () => void;
 onNewPodcast: () => void;
 onNewContact: () => void;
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

export const Sidebar = forwardRef<HTMLInputElement, SidebarProps>(function Sidebar(
  {
    isAdmin,
    onSignOut,
    onNewPost,
    onNewPodcast,
    onNewContact,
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
          <img src={zforceWordmark.url} alt="ZForce" className="h-9 w-auto mb-1.5" />
          <p className="sr-only">Calendários e ZForces — Calendário editorial colaborativo</p>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Calendário editorial</p>
        </div>
        <ThemeToggle />
      </div>

      <ProfileBadge />

      <div className="flex flex-wrap gap-2">
        {isAdmin && (
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link to="/usuarios"><Shield className="h-4 w-4 mr-1.5" /> Usuários</Link>
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onSignOut} className="flex-1">
          <LogOut className="h-4 w-4 mr-1.5" /> Sair
        </Button>
      </div>

      <Button onClick={onNewPost} className="w-full bg-gradient-primary hover:opacity-95 shadow-premium hover:shadow-glow transition-smooth border-0" size="lg">
        <Plus className="h-4 w-4 mr-2" /> Nova postagem
      </Button>

      <Button onClick={onNewPodcast} variant="outline" className="w-full border-primary/40 hover:bg-primary/5" size="lg">
        <Mic className="h-4 w-4 mr-2" /> Novo podcast
      </Button>


      <Button onClick={onNewContact} variant="outline" className="w-full" size="lg">
        <UserPlus className="h-4 w-4 mr-2" /> Novo contato
      </Button>

      <Button onClick={onOpenChat} variant="outline" className="w-full relative" size="lg">
        <MessageCircle className="h-4 w-4 mr-2" /> Mensagens
        {chatUnread > 0 && (
          <Badge className="ml-2 h-5 min-w-5 px-1.5 rounded-full text-[10px]">
            {chatUnread > 99 ? "99+" : chatUnread}
          </Badge>
        )}
      </Button>


      <Button
        onClick={onOpenInstagram}
        size="lg"
        className="w-full border-0 text-white bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 hover:opacity-95 shadow-premium"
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
        className="w-full flex items-center gap-2 text-xs text-muted-foreground border rounded-md px-3 py-2 hover:bg-accent/50 hover:text-foreground transition-colors"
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

      <div className="space-y-2">
        <h2 className="text-[10px] font-semibold uppercase text-muted-foreground tracking-[0.14em] flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> Online agora ({presence.length})
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {presence.slice(0, 12).map((u) => (
            <Popover key={u.key}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={u.name}
                  aria-label={`Abrir menu de ${u.name}`}
                  className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center ring-1 ring-background hover:ring-2 hover:ring-primary/60 transition-all cursor-pointer"
                >
                  {(u.name || "?").slice(0, 2).toUpperCase()}
                </button>
              </PopoverTrigger>
              <PopoverContent side="right" align="start" className="w-52 p-2">
                <div className="px-2 py-1.5 border-b mb-1">
                  <div className="text-sm font-medium truncate">{u.name}</div>
                  <div className="text-[10px] text-success flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" /> Online agora
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChatWith(u.name)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent transition-colors"
                >
                  <Send className="h-3.5 w-3.5" /> Enviar mensagem
                </button>
              </PopoverContent>
            </Popover>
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

      <div className="text-[11px] text-muted-foreground pt-2 border-t">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-publicado mr-1.5 align-middle animate-pulse" />
        Atualizado {formatDistanceToNow(lastUpdate, { locale: ptBR, addSuffix: true })}
      </div>
    </>
  );
});
