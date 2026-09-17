import { useRealtimeCollection } from "@/hooks/use-realtime-collection";
import { supabase } from "@/integrations/supabase/client";
import type { Equipment, EventTeam, EventTeamEquipment } from "@/lib/equipment";
import { toast } from "sonner";

export function useEquipment() {
  const { rows, loading } = useRealtimeCollection<Equipment & Record<string, unknown>>({
    table: "equipment",
    order: [{ column: "number", ascending: true }],
    insertAt: "end",
    onInsert: (item, ready) => {
      if (ready) toast.success(`Novo equipamento: ${item.name}`);
    },
  });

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

  return { equipment: rows as Equipment[], loading, createEquipment, updateEquipment, deleteEquipment };
}

export function useEventTeams() {
  const teamsState = useRealtimeCollection<EventTeam & Record<string, unknown>>({
    table: "event_teams",
    order: [{ column: "created_at", ascending: false }],
    insertAt: "start",
  });
  const assignmentsState = useRealtimeCollection<EventTeamEquipment & Record<string, unknown>>({
    table: "event_team_equipment",
    insertAt: "end",
  });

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

  return {
    teams: teamsState.rows as EventTeam[],
    assignments: assignmentsState.rows as EventTeamEquipment[],
    loading: teamsState.loading || assignmentsState.loading,
    createTeam,
    updateTeam,
    deleteTeam,
    assignEquipment,
    unassignEquipment,
    setReturned,
  };
}
