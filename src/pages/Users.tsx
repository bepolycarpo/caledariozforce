import { useEffect, useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  MessageCircle,
  ShieldCheck,
  Trophy,
  X,
  Search,
  Mail,
  Calendar,
  User as UserIcon,
  Users as UsersIcon,
  Clock,
  Save,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type Row = {
  id: string;
  email: string | null;
  display_name: string;
  approved: boolean;
  created_at: string;
  google_calendar_email: string | null;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
};
type RoleRow = { user_id: string; role: string };
type FilterKey = "all" | "pending" | "approved";

export default function Users() {
  const { user, isAdmin } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, Set<string>>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const load = async () => {
    setLoading(true);
    const [profs, rolesRes] = await Promise.all([
      supabase.rpc("admin_list_profiles"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (profs.error) toast.error(profs.error.message);
    if (rolesRes.error) toast.error(rolesRes.error.message);
    setRows((profs.data ?? []) as Row[]);
    const map: Record<string, Set<string>> = {};
    for (const r of (rolesRes.data ?? []) as RoleRow[]) {
      (map[r.user_id] ??= new Set()).add(r.role);
    }
    setRolesByUser(map);
    setLoading(false);
  };

  useEffect(() => {
    document.title = "Usuários — Calendários e ZForces";
    load();
  }, []);

  const setApproved = async (id: string, approved: boolean) => {
    const { error } = await supabase.from("profiles").update({ approved }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(approved ? "Usuário aprovado" : "Acesso revogado");
      load();
    }
  };

  const setRole = async (userId: string, role: "guild_master" | "admin", grant: boolean) => {
    if (grant) {
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (error && error.code !== "23505") {
        toast.error(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    toast.success(grant ? "Papel concedido" : "Papel removido");
    load();
  };

  const saveGcalEmail = async (id: string, value: string) => {
    const v = value.trim();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      toast.error("E-mail inválido");
      return;
    }
    const { error } = await supabase.from("profiles").update({ google_calendar_email: v || null }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Google Agenda atualizado");
      load();
    }
  };

  const stats = useMemo(() => {
    const approved = rows.filter((r) => r.approved).length;
    const pending = rows.length - approved;
    const guildMasters = rows.filter(
      (r) => rolesByUser[r.id]?.has("guild_master") || rolesByUser[r.id]?.has("admin"),
    ).length;
    return { total: rows.length, approved, pending, guildMasters };
  }, [rows, rolesByUser]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (filter === "approved" && !r.approved) return false;
        if (filter === "pending" && r.approved) return false;
        return true;
      })
      .filter((r) => {
        if (!q) return true;
        return (
          r.display_name?.toLowerCase().includes(q) ||
          r.email?.toLowerCase().includes(q) ||
          r.phone?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.approved !== b.approved) return a.approved ? 1 : -1;
        return a.display_name.localeCompare(b.display_name);
      });
  }, [rows, filter, query]);

  return (
    <main className="min-h-dvh bg-background p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center text-sm text-primary hover:underline">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Voltar ao calendário
          </Link>
        </div>

        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-primary flex items-center gap-2">
            <UsersIcon className="h-6 w-6" /> Gerenciar usuários
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Aprove novos acessos, configure o Google Agenda de cada pessoa e defina quem pode concluir missões da guilda (papel <strong>Mestre da Guilda</strong>).
          </p>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Total" value={stats.total} icon={<UsersIcon className="h-4 w-4" />} />
          <StatCard label="Aprovados" value={stats.approved} icon={<Check className="h-4 w-4" />} tone="success" />
          <StatCard label="Pendentes" value={stats.pending} icon={<Clock className="h-4 w-4" />} tone="warning" />
          <StatCard label="Mestres" value={stats.guildMasters} icon={<Trophy className="h-4 w-4" />} tone="primary" />
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, e-mail ou telefone…"
              className="pl-9"
            />
          </div>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterKey)}>
            <TabsList>
              <TabsTrigger value="all">Todos ({stats.total})</TabsTrigger>
              <TabsTrigger value="pending">Pendentes ({stats.pending})</TabsTrigger>
              <TabsTrigger value="approved">Aprovados ({stats.approved})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* List */}
        {loading ? (
          <div className="rounded-lg border bg-card p-10 text-center text-muted-foreground">Carregando…</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border bg-card p-10 text-center text-muted-foreground">
            Nenhum usuário encontrado.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <UserCard
                key={r.id}
                row={r}
                isSelf={r.id === user?.id}
                isAdmin={isAdmin}
                roles={rolesByUser[r.id] ?? new Set()}
                onApprove={(v) => setApproved(r.id, v)}
                onRole={(role, v) => setRole(r.id, role, v)}
                onSaveGcal={(v) => saveGcalEmail(r.id, v)}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone = "muted",
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: "muted" | "success" | "warning" | "primary";
}) {
  const toneMap: Record<string, string> = {
    muted: "bg-muted/40 text-muted-foreground",
    success: "bg-success/15 text-success",
    warning: "bg-warning/15 text-warning-foreground dark:text-warning",
    primary: "bg-primary/15 text-primary",
  };
  return (
    <div className="rounded-lg border bg-card p-3 flex items-center gap-3">
      <div className={`h-9 w-9 rounded-md flex items-center justify-center ${toneMap[tone]}`}>{icon}</div>
      <div>
        <div className="text-xl font-bold leading-none">{value}</div>
        <div className="text-xs text-muted-foreground mt-1">{label}</div>
      </div>
    </div>
  );
}

function UserCard({
  row,
  isSelf,
  isAdmin,
  roles,
  onApprove,
  onRole,
  onSaveGcal,
}: {
  row: Row;
  isSelf: boolean;
  isAdmin: boolean;
  roles: Set<string>;
  onApprove: (v: boolean) => void;
  onRole: (role: "guild_master" | "admin", v: boolean) => void;
  onSaveGcal: (v: string) => void;
}) {
  const isUserAdmin = roles.has("admin");
  const isGuildMaster = roles.has("guild_master");
  const digits = row.phone?.replace(/\D/g, "") ?? "";

  return (
    <article className="rounded-xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Header: identity + status + primary action */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4">
        <UserAvatar url={row.avatar_url} name={row.display_name} />

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold truncate">
              {row.display_name}
              {isSelf && <span className="ml-2 text-xs font-normal text-muted-foreground">(você)</span>}
            </h3>
            {row.approved ? (
              <span className="inline-flex items-center gap-1 text-[11px] rounded-md bg-success/15 text-success px-2 py-0.5 font-medium">
                <Check className="h-3 w-3" /> Aprovado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] rounded-md bg-warning/15 text-warning-foreground dark:text-warning px-2 py-0.5 font-medium">
                <Clock className="h-3 w-3" /> Pendente
              </span>
            )}
            {isUserAdmin && (
              <span className="inline-flex items-center gap-1 text-[11px] rounded-md bg-primary/15 text-primary px-2 py-0.5 font-medium">
                <ShieldCheck className="h-3 w-3" /> Admin
              </span>
            )}
            {isGuildMaster && !isUserAdmin && (
              <span className="inline-flex items-center gap-1 text-[11px] rounded-md bg-primary/10 text-primary px-2 py-0.5 font-medium">
                <Trophy className="h-3 w-3" /> Mestre da Guilda
              </span>
            )}
          </div>

          {row.bio && <p className="text-sm text-muted-foreground line-clamp-2">{row.bio}</p>}
        </div>

        <div className="flex sm:flex-col gap-2 sm:items-end shrink-0">
          {isSelf ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : row.approved ? (
            <Button size="sm" variant="outline" onClick={() => onApprove(false)}>
              <X className="h-4 w-4 mr-1.5" /> Revogar acesso
            </Button>
          ) : (
            <Button size="sm" onClick={() => onApprove(true)}>
              <Check className="h-4 w-4 mr-1.5" /> Aprovar
            </Button>
          )}
        </div>
      </div>

      <Separator />

      {/* Info grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
        <InfoField icon={<Mail className="h-4 w-4" />} label="E-mail de login">
          {row.email ? (
            <a href={`mailto:${row.email}`} className="text-sm hover:underline break-all">
              {row.email}
            </a>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
        </InfoField>

        <InfoField icon={<MessageCircle className="h-4 w-4" />} label="Telefone / WhatsApp">
          {row.phone ? (
            <a
              href={`https://wa.me/${digits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-success hover:underline"
            >
              <MessageCircle className="h-3.5 w-3.5" /> {row.phone}
            </a>
          ) : (
            <span className="text-sm text-muted-foreground">Não informado</span>
          )}
        </InfoField>

        <InfoField icon={<Calendar className="h-4 w-4" />} label="Google Agenda">
          <GcalEditor initial={row.google_calendar_email ?? ""} onSave={onSaveGcal} />
        </InfoField>
      </div>

      {/* Permissions */}
      <div className="border-t bg-muted/30 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Trophy className="h-3.5 w-3.5" />
          <span>Pode concluir missões da guilda</span>
        </div>
        <div className="flex items-center gap-2">
          {isUserAdmin ? (
            <span className="text-[11px] text-muted-foreground">Admins já concluem missões automaticamente.</span>
          ) : (
            <label className="inline-flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Mestre da Guilda</span>
              <Switch
                checked={isGuildMaster}
                disabled={!isAdmin}
                onCheckedChange={(v) => onRole("guild_master", v)}
                aria-label="Mestre da Guilda"
              />
            </label>
          )}
        </div>
      </div>
    </article>
  );
}

function InfoField({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-4 sm:p-5 space-y-1.5 min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground font-medium">
        {icon}
        {label}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function GcalEditor({ initial, onSave }: { initial: string; onSave: (v: string) => void | Promise<void> }) {
  const [val, setVal] = useState(initial);
  useEffect(() => setVal(initial), [initial]);
  const dirty = val.trim() !== initial.trim();
  return (
    <div className="flex items-center gap-1.5">
      <Input
        type="email"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder="email@gmail.com"
        className="h-8 text-xs"
        aria-label="E-mail do Google Agenda"
      />
      <Button
        size="sm"
        variant={dirty ? "default" : "outline"}
        disabled={!dirty}
        onClick={() => onSave(val)}
        className="h-8 px-2"
      >
        <Save className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function UserAvatar({ url, name }: { url: string | null; name: string }) {
  const [signed, setSigned] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!url) {
        setSigned(null);
        return;
      }
      const { data } = await supabase.storage.from("avatars").createSignedUrl(url, 3600);
      if (alive) setSigned(data?.signedUrl ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [url]);
  const initials = (name || "?")
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <Avatar className="h-14 w-14 border-2 border-primary/20 shrink-0">
      {signed && <AvatarImage src={signed} alt={name} />}
      <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
        {initials || <UserIcon className="h-5 w-5" />}
      </AvatarFallback>
    </Avatar>
  );
}
