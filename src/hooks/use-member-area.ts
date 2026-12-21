import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import { isComplete, toRow, type MemberRegistration, type RegistrationForm } from "@/lib/member-registration";

const log = createLogger("member-area");

export interface Responsibility {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  checked_at: string | null;
  /** Onde a função vale: na rotina da semana ou nos eventos. */
  scope: ResponsibilityScope;
}

export type ResponsibilityScope = "dia_a_dia" | "eventos";

/** A ficha cadastral de uma pessoa (a própria, ou qualquer uma para admin). */
export function useMemberRegistration(userId: string | null | undefined) {
  const [registration, setRegistration] = useState<MemberRegistration | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("member_registrations")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) log.warn("load registration failed", error.message);
    setRegistration((data as MemberRegistration | null) ?? null);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    async (form: RegistrationForm): Promise<{ ok: boolean; complete: boolean }> => {
      if (!userId) return { ok: false, complete: false };
      const complete = isComplete(form);
      const row = {
        user_id: userId,
        ...toRow(form),
        completed_at: complete ? (registration?.completed_at ?? new Date().toISOString()) : null,
      };
      const { data, error } = await supabase
        .from("member_registrations")
        .upsert(row, { onConflict: "user_id" })
        .select("*")
        .maybeSingle();
      if (error) {
        log.error("save registration failed", error.message);
        return { ok: false, complete };
      }
      setRegistration((data as MemberRegistration | null) ?? null);
      return { ok: true, complete };
    },
    [userId, registration?.completed_at],
  );

  return { registration, loading, save, reload: load };
}

/** As funções que uma pessoa executa na equipe. */
export function useResponsibilities(userId: string | null | undefined) {
  const [items, setItems] = useState<Responsibility[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("member_responsibilities")
      .select("id, user_id, title, description, sort_order, checked_at, scope")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) log.warn("load responsibilities failed", error.message);
    setItems((data as Responsibility[] | null) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = useCallback(
    async (title: string, description: string, createdBy: string | undefined, scope: ResponsibilityScope = "dia_a_dia") => {
      if (!userId) return false;
      const { error } = await supabase.from("member_responsibilities").insert({
        user_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        sort_order: items.length,
        created_by: createdBy ?? null,
        scope,
      });
      if (error) {
        log.error("add responsibility failed", error.message);
        return false;
      }
      await load();
      return true;
    },
    [userId, items.length, load],
  );

  const update = useCallback(
    async (id: string, title: string, description: string) => {
      const { error } = await supabase
        .from("member_responsibilities")
        .update({ title: title.trim(), description: description.trim() || null })
        .eq("id", id);
      if (error) {
        log.error("update responsibility failed", error.message);
        return false;
      }
      await load();
      return true;
    },
    [load],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("member_responsibilities").delete().eq("id", id);
      if (error) {
        log.error("remove responsibility failed", error.message);
        return false;
      }
      setItems((list) => list.filter((r) => r.id !== id));
      return true;
    },
    [],
  );

  /** Marca ou desmarca uma função como feita (a própria pessoa ou um admin). */
  const toggle = useCallback(async (id: string, checked: boolean) => {
    const prev = items;
    setItems((list) => list.map((r) => (r.id === id ? { ...r, checked_at: checked ? new Date().toISOString() : null } : r)));
    const { error } = await supabase.rpc("toggle_member_responsibility", { _id: id, _checked: checked });
    if (error) {
      log.error("toggle responsibility failed", error.message);
      setItems(prev);
      return false;
    }
    return true;
  }, [items]);

  return { items, loading, add, update, remove, toggle, reload: load };
}

export interface TeamMember {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

export interface TeamOverview {
  members: TeamMember[];
  /** user_id → ficha (só chega para admin; para os outros fica vazio). */
  registrations: Map<string, MemberRegistration>;
  /** user_id → funções */
  responsibilities: Map<string, Responsibility[]>;
}

/** Visão da equipe inteira: quem é quem e quem faz o quê. */
export function useTeamOverview() {
  const [data, setData] = useState<TeamOverview>({ members: [], registrations: new Map(), responsibilities: new Map() });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [profiles, regs, resps] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, display_name, email, avatar_url")
        .eq("approved", true)
        .order("display_name", { ascending: true }),
      supabase.from("member_registrations").select("*"),
      supabase
        .from("member_responsibilities")
        .select("id, user_id, title, description, sort_order, checked_at, scope")
        .order("sort_order", { ascending: true }),
    ]);
    if (profiles.error) log.warn("load team failed", profiles.error.message);
    const registrations = new Map<string, MemberRegistration>();
    for (const r of (regs.data as MemberRegistration[] | null) ?? []) registrations.set(r.user_id, r);
    const responsibilities = new Map<string, Responsibility[]>();
    for (const r of (resps.data as Responsibility[] | null) ?? []) {
      const list = responsibilities.get(r.user_id) ?? [];
      list.push(r);
      responsibilities.set(r.user_id, list);
    }
    setData({
      members: ((profiles.data as TeamMember[] | null) ?? []).filter((m) => (m.display_name ?? "").trim().toLowerCase() !== "admin"),
      registrations,
      responsibilities,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...data, loading, reload: load };
}
