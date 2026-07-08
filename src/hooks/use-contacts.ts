import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Contact } from "@/lib/contacts";
import { toast } from "sonner";

export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const readyRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .order("is_favorite", { ascending: false })
        .order("name", { ascending: true });
      if (!mounted) return;
      if (error) {
        toast.error("Não foi possível carregar contatos");
      } else if (data) {
        setContacts(data as unknown as Contact[]);
      }
      setLoading(false);
      setTimeout(() => { readyRef.current = true; }, 800);
    })();

    const channel = supabase
      .channel(`contacts-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "contacts" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const c = payload.new as Contact;
          setContacts((prev) => prev.some((p) => p.id === c.id) ? prev : [c, ...prev]);
          if (readyRef.current) toast.success(`Novo contato: ${c.name}`);
        } else if (payload.eventType === "UPDATE") {
          const c = payload.new as Contact;
          setContacts((prev) => prev.map((p) => p.id === c.id ? c : p));
        } else if (payload.eventType === "DELETE") {
          const c = payload.old as Contact;
          setContacts((prev) => prev.filter((p) => p.id !== c.id));
        }
      })
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(channel); };
  }, []);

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

  return { contacts, loading, createContact, updateContact, deleteContact, toggleFavorite, uploadPhoto };
}
