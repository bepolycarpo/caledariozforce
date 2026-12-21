// Equipe ZFORCE: quem é quem e quem faz o quê.
// Todos veem as funções de cada membro; só administradores veem as fichas
// cadastrais e mudam as funções.

import { useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, CircleDot, Search, Users } from "lucide-react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ResponsibilitiesPanel } from "@/components/member/ResponsibilitiesPanel";
import { useAuth } from "@/hooks/use-auth";
import { useResponsibilities, useTeamOverview, type TeamMember } from "@/hooks/use-member-area";
import { FIELD_LABELS, birthdayLabel, type MemberRegistration, type RegistrationField } from "@/lib/member-registration";
import { cn } from "@/lib/utils";

type Status = "complete" | "partial" | "missing";

function statusOf(reg: MemberRegistration | undefined): Status {
  if (!reg) return "missing";
  return reg.completed_at ? "complete" : "partial";
}

const STATUS_UI: Record<Status, { label: string; className: string; Icon: typeof CheckCircle2 }> = {
  complete: { label: "Ficha completa", className: "bg-success/15 text-success", Icon: CheckCircle2 },
  partial: { label: "Ficha pela metade", className: "bg-warning/15 text-warning", Icon: CircleDot },
  missing: { label: "Sem ficha", className: "bg-muted text-muted-foreground", Icon: CircleDashed },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export default function Team() {
  const { isAdmin, user } = useAuth();
  const { members, registrations, responsibilities, loading, reload } = useTeamOverview();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => {
      const reg = registrations.get(m.id);
      const hay = [m.display_name, m.email, reg?.full_name, reg?.preferred_name, reg?.nickname, ...(responsibilities.get(m.id) ?? []).map((r) => r.title)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [members, registrations, responsibilities, query]);

  const counts = useMemo(() => {
    const c = { complete: 0, partial: 0, missing: 0 };
    for (const m of members) c[statusOf(registrations.get(m.id))]++;
    return c;
  }, [members, registrations]);

  const open = members.find((m) => m.id === openId) ?? null;

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <BackHomeButtons />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Equipe
            </h1>
            <p className="hidden sm:block text-xs text-muted-foreground">Quem é quem na ZFORCE e o que cada um faz.</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou função"
              className="pl-9"
              aria-label="Buscar na equipe"
            />
          </div>
          {isAdmin && !loading && (
            <p className="text-xs text-muted-foreground">
              Fichas — completas: <b className="text-success">{counts.complete}</b> · pela metade: {counts.partial} · sem ficha: {counts.missing}
            </p>
          )}
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((m) => {
              const reg = registrations.get(m.id);
              const name = reg?.preferred_name || m.display_name || m.email || "Membro";
              const list = responsibilities.get(m.id) ?? [];
              const st = STATUS_UI[statusOf(reg)];
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(m.id)}
                    className="group flex h-full w-full flex-col items-stretch justify-start text-left rounded-2xl border border-border/80 bg-card p-4 transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-primary/60 hover:shadow-[0_8px_24px_-12px_hsl(var(--primary)/0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-sm font-bold text-primary">
                        {initials(name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {name}
                          {m.id === user?.id && <span className="ml-1.5 text-xs font-medium text-muted-foreground">(você)</span>}
                        </p>
                        {reg?.nickname && reg.nickname.trim().toLowerCase() !== name.trim().toLowerCase() && (
                          <p className="text-xs text-muted-foreground truncate">“{reg.nickname}”</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 mb-3 space-y-1">
                      {list.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Funções ainda não definidas</p>
                      ) : (
                        <>
                          {list.slice(0, 3).map((r) => (
                            <p key={r.id} className="text-sm truncate">
                              <span className="text-primary">•</span> {r.title}
                            </p>
                          ))}
                          {list.length > 3 && (
                            <p className="text-xs text-muted-foreground">
                              +{list.length - 3} {list.length - 3 === 1 ? "função" : "funções"}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    {isAdmin && (
                      <span className={cn("mt-auto self-start inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold", st.className)}>
                        <st.Icon className="h-3.5 w-3.5" aria-hidden /> {st.label}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="sm:col-span-2 lg:col-span-3 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                Ninguém encontrado com “{query}”.
              </li>
            )}
          </ul>
        )}
      </main>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          {open && (
            <MemberDetail
              member={open}
              registration={registrations.get(open.id)}
              isAdmin={isAdmin}
              adminId={user?.id}
              onChanged={reload}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const DETAIL_FIELDS: RegistrationField[] = [
  "full_name",
  "preferred_name",
  "nickname",
  "birth_date",
  "phone",
  "email",
  "instagram",
  "address_zip",
  "address_street",
  "address_number",
  "address_complement",
  "address_district",
  "address_city",
  "address_state",
  "emergency_name",
  "emergency_phone",
];

function MemberDetail({
  member,
  registration,
  isAdmin,
  adminId,
  onChanged,
}: {
  member: TeamMember;
  registration: MemberRegistration | undefined;
  isAdmin: boolean;
  adminId: string | undefined;
  onChanged: () => void;
}) {
  const resp = useResponsibilities(member.id);
  const name = registration?.preferred_name || member.display_name || member.email || "Membro";
  const after = <T,>(p: Promise<T>) =>
    p.then((v) => {
      onChanged();
      return v;
    });

  const value = (k: RegistrationField) => {
    const v = registration?.[k];
    if (!v) return null;
    if (k === "birth_date") return `${String(v).split("-").reverse().join("/")} (${birthdayLabel(String(v))})`;
    return String(v);
  };

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>{name}</DialogTitle>
        <DialogDescription>{member.email}</DialogDescription>
      </DialogHeader>

      <ResponsibilitiesPanel
        heading={`Funções de ${name}`}
        items={resp.items}
        loading={resp.loading}
        canEdit={isAdmin}
        onAdd={(t, d, sc) => after(resp.add(t, d, adminId, sc))}
        onUpdate={(id, t, d) => after(resp.update(id, t, d))}
        onRemove={(id) => after(resp.remove(id))}
        onToggle={isAdmin ? (id, c) => after(resp.toggle(id, c)) : undefined}
      />

      {isAdmin && (
        <section className="rounded-2xl border p-5 space-y-3">
          <h3 className="font-semibold">Ficha cadastral</h3>
          {!registration ? (
            <p className="text-sm text-muted-foreground">{name} ainda não preencheu a ficha.</p>
          ) : (
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {DETAIL_FIELDS.map((k) => {
                const v = value(k);
                return (
                  <div key={k} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{FIELD_LABELS[k]}</dt>
                    <dd className={cn("text-sm break-words", !v && "text-muted-foreground/60")}>{v ?? "—"}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </section>
      )}
    </div>
  );
}
