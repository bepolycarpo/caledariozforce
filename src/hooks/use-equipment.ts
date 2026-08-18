import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Equipment, EventTeam, EventTeamEquipment } from "@/lib/equipment";
import { toast } from "sonner";

export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const readyRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase
        .from("equipment" as any)
        .select("*")
        .order("number", { ascending: true });
      if (!mounted) return;
      if (data) setEquipment(data as unknown as Equipment[]);
      setLoading(false);
      setTimeout(() => { readyRef.current = true; }, 800);
    })();

    const channel = supabase
      .channel(`equipment-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "equipment" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const e = payload.new as Equipment;
          setEquipment((prev) => prev.some((p) => p.id === e.id) ? prev : [...prev, e]);
          if (readyRef.current) toast.success(`Novo equipamento: ${e.name}`);
        } else if (payload.eventType === "UPDATE") {
          setEquipment((prev) => prev.map((p) => p.id === (payload.new as Equipment).id ? (payload.new as Equipment) : p));
        } else if (payload.eventType === "DELETE") {
          setEquipment((prev) => prev.filter((p) => p.id !== (payload.old as Equipment).id));
        }
      })
      .subscribe();
    return () => { mounted = false; supabase.removeChannel(channel); };
  }, []);

  async function createEquipment(input: Omit<Equipment, "id" | "created_at" | "updated_at">) {
    const { data, error } = await supabase.from("equipment" as any).insert(input as any).select().single();
    if (error) throw error;
    return data as unknown as Equipment;
  }
  async function updateEquipment(id: string, patch: Partial<Equipment>) {
    const { error } = await supabase.from("equipment" as any).update(patch as any).eq("id", id);
    if (error) throw error;
  }
  async function deleteEquipment(id: string) {
    const { error } = await supabase.from("equipment" as any).delete().eq("id", id);
    if (error) throw error;
  }

  return { equipment, loading, createEquipment, updateEquipment, deleteEquipment };
}

export function useEventTeams() {
  const [teams, setTeams] = useState<EventTeam[]>([]);
  const [assignments, setAssignments] = useState<EventTeamEquipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [t, a] = await Promise.all([
        supabase.from("event_teams" as any).select("*").order("created_at", { ascending: false }),
        supabase.from("event_team_equipment" as any).select("*"),
      ]);
      if (!mounted) return;
      if (t.data) setTeams(t.data as unknown as EventTeam[]);
      if (a.data) setAssignments(a.data as unknown as EventTeamEquipment[]);
      setLoading(false);
    })();

    const sfx = Math.random().toString(36).slice(2);
    const ch1 = supabase
      .channel(`event-teams-rt-${sfx}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_teams" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const t = payload.new as EventTeam;
          setTeams((prev) => prev.some((p) => p.id === t.id) ? prev : [t, ...prev]);
        } else if (payload.eventType === "UPDATE") {
          setTeams((prev) => prev.map((p) => p.id === (payload.new as EventTeam).id ? (payload.new as EventTeam) : p));
        } else if (payload.eventType === "DELETE") {
          setTeams((prev) => prev.filter((p) => p.id !== (payload.old as EventTeam).id));
        }
      })
      .subscribe();

    const ch2 = supabase
      .channel(`event-team-equipment-rt-${sfx}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_team_equipment" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const a = payload.new as EventTeamEquipment;
          setAssignments((prev) => prev.some((p) => p.id === a.id) ? prev : [...prev, a]);
        } else if (payload.eventType === "UPDATE") {
          setAssignments((prev) => prev.map((p) => p.id === (payload.new as EventTeamEquipment).id ? (payload.new as EventTeamEquipment) : p));
        } else if (payload.eventType === "DELETE") {
          setAssignments((prev) => prev.filter((p) => p.id !== (payload.old as EventTeamEquipment).id));
        }
      })
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(ch1); supabase.removeChannel(ch2); };
  }, []);

  async function createTeam(input: Omit<EventTeam, "id" | "created_at" | "updated_at">) {
    const { data, error } = await supabase.from("event_teams" as any).insert(input as any).select().single();
    if (error) throw error;
    return data as unknown as EventTeam;
  }
  async function updateTeam(id: string, patch: Partial<EventTeam>) {
    const { error } = await supabase.from("event_teams" as any).update(patch as any).eq("id", id);
    if (error) throw error;
  }
  async function deleteTeam(id: string) {
    const { error } = await supabase.from("event_teams" as any).delete().eq("id", id);
    if (error) throw error;
  }
  async function assignEquipment(team_id: string, equipment_id: string) {
    const { error } = await supabase.from("event_team_equipment" as any).insert({ team_id, equipment_id } as any);
    if (error) throw error;
  }
  async function unassignEquipment(id: string) {
    const { error } = await supabase.from("event_team_equipment" as any).delete().eq("id", id);
    if (error) throw error;
  }
  async function setReturned(id: string, returned: boolean) {
    const { error } = await supabase.from("event_team_equipment" as any).update({ returned } as any).eq("id", id);
    if (error) throw error;
  }

  return { teams, assignments, loading, createTeam, updateTeam, deleteTeam, assignEquipment, unassignEquipment, setReturned };
}
