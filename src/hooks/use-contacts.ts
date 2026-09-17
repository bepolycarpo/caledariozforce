import { useRealtimeCollection } from "@/hooks/use-realtime-collection";
import { supabase } from "@/integrations/supabase/client";
import type { Contact } from "@/lib/contacts";
import { toast } from "sonner";

export function useContacts() {
  const { rows, loading } = useRealtimeCollection<Contact & Record<string, unknown>>({
    table: "contacts",
    order: [
      { column: "is_favorite", ascending: false },
      { column: "name", ascending: true },
    ],
    insertAt: "start",
    onInsert: (contact, ready) => {
      if (ready) toast.success(`Novo contato: ${contact.name}`);
    },
    onError: () => toast.error("Não foi possível carregar contatos"),
  });

  async function createContact(input: Omit<Contact, "id" | "created_at" | "updated_at" | "created_by" | "updated_by">) {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) throw new Error("Não autenticado");
    const payload = { ...input, created_by: uid, updated_by: uid };
    const { data, error } = await supabase.from("contacts").insert(payload as any).select().single();
    if (error) throw error;
    return data as unknown as Contact;
  }

  async function updateContact(id: string, patch: Partial<Contact>) {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id ?? null;
    const { error } = await supabase.from("contacts").update({ ...patch, updated_by: uid } as any).eq("id", id);
    if (error) throw error;
  }

  async function deleteContact(id: string) {
    const { error } = await supabase.from("contacts").delete().eq("id", id);
    if (error) throw error;
  }

  async function toggleFavorite(c: Contact) {
    await updateContact(c.id, { is_favorite: !c.is_favorite });
  }

  async function uploadPhoto(file: File): Promise<string> {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id ?? "anon";
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${uid}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("contact-photos").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });
    if (error) throw error;
    // Signed URL, valid for 1 year — bucket is private
    const { data: signed, error: sErr } = await supabase.storage
      .from("contact-photos")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    if (sErr) throw sErr;
    return signed.signedUrl;
  }

  return {
    contacts: rows as Contact[],
    loading,
    createContact,
    updateContact,
    deleteContact,
    toggleFavorite,
    uploadPhoto,
  };
}
