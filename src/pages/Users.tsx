import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { ArrowLeft, Check, MessageCircle, ShieldCheck, Trophy, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type Row = { id: string; email: string | null; display_name: string; approved: boolean; created_at: string; google_calendar_email: string | null; phone: string | null; avatar_url: string | null; bio: string | null };
type RoleRow = { user_id: string; role: string };

export default function Users() {
  const { user, isAdmin } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, Set<string>>>({});
  const [loading, setLoading] = useState(true);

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
      if (error && error.code !== "23505") { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (error) { toast.error(error.message); return; }
    }
    toast.success(grant ? "Papel concedido" : "Papel removido");
    load();
  };

  const saveGcalEmail = async (id: string, value: string) => {
    const v = value.trim();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { toast.error("E-mail inválido"); return; }
    const { error } = await supabase.from("profiles").update({ google_calendar_email: v || null }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Google Agenda atualizado"); load(); }
  };


  return (
    <main className="min-h-dvh bg-background p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center text-sm text-primary hover:underline">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Voltar ao calendário
          </Link>
        </div>

        <header>
          <h1 className="text-2xl font-bold text-primary">Gerenciar usuários</h1>
          <p className="text-sm text-muted-foreground">
            Aprove ou revogue o acesso, configure o Google Agenda e defina quem pode concluir missões da guilda (papel <strong>Mestre da Guilda</strong>).
          </p>
        </header>

        <div className="bg-card border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th className="px-4 py-2.5 font-medium">Nome</th>
                <th className="px-4 py-2.5 font-medium">E-mail</th>
                <th className="px-4 py-2.5 font-medium">Google Agenda</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Papéis</th>
                <th className="px-4 py-2.5 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Carregando...</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Nenhum usuário.</td></tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="px-4 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <UserAvatar url={r.avatar_url} name={r.display_name} />
                      <div className="min-w-0">
                        <div className="font-medium truncate">{r.display_name}{r.id === user?.id && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}</div>
                        {r.phone && (
                          <a
                            href={`https://wa.me/${r.phone.replace(/\D/g, "")}`}
                            target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-success hover:underline"
                          >
                            <MessageCircle className="h-3 w-3" /> {r.phone}
                          </a>
                        )}
                        {r.bio && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.bio}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.email}</td>
                  <td className="px-4 py-2.5">
                    <GcalCell
                      initial={r.google_calendar_email ?? ""}
                      onSave={(v) => saveGcalEmail(r.id, v)}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    {r.approved ? (
                      <span className="inline-flex items-center text-xs rounded-md bg-success/15 text-success px-2 py-0.5">Aprovado</span>
                    ) : (
                      <span className="inline-flex items-center text-xs rounded-md bg-warning/15 text-warning-foreground dark:text-warning px-2 py-0.5">Pendente</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {(() => {
                      const uroles = rolesByUser[r.id] ?? new Set<string>();
                      const isUserAdmin = uroles.has("admin");
                      const isGuildMaster = uroles.has("guild_master");
                      return (
                        <div className="flex flex-col gap-1.5">
                          {isUserAdmin && (
                            <span className="inline-flex items-center gap-1 text-[11px] rounded-md bg-primary/15 text-primary px-2 py-0.5 w-fit">
                              <ShieldCheck className="h-3 w-3" /> Admin
                            </span>
                          )}
                          <label className="inline-flex items-center gap-2 text-xs">
                            <Switch
                              checked={isGuildMaster || isUserAdmin}
                              disabled={!isAdmin || isUserAdmin}
                              onCheckedChange={(v) => setRole(r.id, "guild_master", v)}
                              aria-label="Mestre da Guilda"
                            />
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <Trophy className="h-3 w-3" /> Mestre da Guilda
                            </span>
                          </label>
                          {isUserAdmin && (
                            <span className="text-[10px] text-muted-foreground">Admins já concluem missões.</span>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {r.id === user?.id ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : r.approved ? (
                      <Button size="sm" variant="outline" onClick={() => setApproved(r.id, false)}>
                        <X className="h-4 w-4 mr-1.5" /> Revogar
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => setApproved(r.id, true)}>
                        <Check className="h-4 w-4 mr-1.5" /> Aprovar
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

function GcalCell({ initial, onSave }: { initial: string; onSave: (v: string) => void | Promise<void> }) {
  const [val, setVal] = useState(initial);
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
      <Button size="sm" variant={dirty ? "default" : "outline"} disabled={!dirty} onClick={() => onSave(val)}>
        Salvar
      </Button>
    </div>
  );
}

function UserAvatar({ url, name }: { url: string | null; name: string }) {
  const [signed, setSigned] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!url) { setSigned(null); return; }
      const { data } = await supabase.storage.from("avatars").createSignedUrl(url, 3600);
      if (alive) setSigned(data?.signedUrl ?? null);
    })();
    return () => { alive = false; };
  }, [url]);
  const initials = (name || "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Avatar className="h-9 w-9 border border-primary/20 shrink-0">
      {signed && <AvatarImage src={signed} alt={name} />}
      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
    </Avatar>
  );
}
