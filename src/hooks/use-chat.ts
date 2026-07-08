import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export interface ChatConversation {
  id: string;
  last_message_at: string;
  last_message_preview: string | null;
  other_user_id: string;
  last_read_at: string;
  unread_count: number;
}

interface ParticipantRow {
  conversation_id: string;
  user_id: string;
  last_read_at: string;
  conversations: {
    id: string;
    last_message_at: string;
    last_message_preview: string | null;
  } | null;
}

export function useChat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    // Load my participation rows joined with conversation
    const { data: mine } = await supabase
      .from("conversation_participants")
      .select("conversation_id, user_id, last_read_at, conversations(id, last_message_at, last_message_preview)")
      .eq("user_id", user.id);

    const rows = (mine ?? []) as unknown as ParticipantRow[];
    const convIds = rows.map((r) => r.conversation_id);
    if (convIds.length === 0) {
      setConversations([]);
      setLoading(false);
      return;
    }

    // Load the OTHER participant of each conversation
    const { data: others } = await supabase
      .from("conversation_participants")
      .select("conversation_id, user_id")
      .in("conversation_id", convIds)
      .neq("user_id", user.id);

    const otherByConv = new Map<string, string>();
    (others ?? []).forEach((o) => otherByConv.set(o.conversation_id, o.user_id));

    // Count unread per conversation
    const unreadPromises = rows.map(async (r) => {
      const { count } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", r.conversation_id)
        .neq("sender_id", user.id)
        .gt("created_at", r.last_read_at);
      return [r.conversation_id, count ?? 0] as const;
    });
    const unreadEntries = await Promise.all(unreadPromises);
    const unreadMap = new Map(unreadEntries);

    const list: ChatConversation[] = rows
      .map((r) => ({
        id: r.conversation_id,
        last_message_at: r.conversations?.last_message_at ?? new Date().toISOString(),
        last_message_preview: r.conversations?.last_message_preview ?? null,
        other_user_id: otherByConv.get(r.conversation_id) ?? "",
        last_read_at: r.last_read_at,
        unread_count: unreadMap.get(r.conversation_id) ?? 0,
      }))
      .filter((c) => c.other_user_id)
      .sort((a, b) => (a.last_message_at < b.last_message_at ? 1 : -1));

    setConversations(list);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    loadConversations();

    const channel = supabase
      .channel(`chat-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        loadConversations();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_participants" }, () => {
        loadConversations();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, loadConversations]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unread_count, 0),
    [conversations],
  );

  const openOrCreateConversationWith = useCallback(
    async (otherUserId: string): Promise<string | null> => {
      if (!user || otherUserId === user.id) return null;

      // Try to find an existing 1-1 conversation
      const { data: mine } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", user.id);
      const myConvIds = (mine ?? []).map((r) => r.conversation_id);

      if (myConvIds.length > 0) {
        const { data: shared } = await supabase
          .from("conversation_participants")
          .select("conversation_id")
          .eq("user_id", otherUserId)
          .in("conversation_id", myConvIds);
        if (shared && shared.length > 0) {
          await loadConversations();
          return shared[0].conversation_id;
        }
      }

      // Create new conversation
      const { data: newConv, error } = await supabase
        .from("conversations")
        .insert({})
        .select("id")
        .single();
      if (error || !newConv) return null;

      const { error: partErr } = await supabase.from("conversation_participants").insert([
        { conversation_id: newConv.id, user_id: user.id },
        { conversation_id: newConv.id, user_id: otherUserId },
      ]);
      if (partErr) return null;

      await loadConversations();
      return newConv.id;
    },
    [user, loadConversations],
  );

  const markRead = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      await supabase
        .from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .eq("user_id", user.id);
      loadConversations();
    },
    [user, loadConversations],
  );

  return {
    conversations,
    loading,
    totalUnread,
    openOrCreateConversationWith,
    markRead,
    reload: loadConversations,
  };
}

export function useConversationMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, content, created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(500);
      if (!cancelled) {
        setMessages((data ?? []) as ChatMessage[]);
        setLoading(false);
      }
    })();

    const channel = supabase
      .channel(`msgs-${conversationId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const m = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const m = payload.old as ChatMessage;
          setMessages((prev) => prev.filter((x) => x.id !== m.id));
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  const sendMessage = useCallback(
    async (content: string, senderId: string) => {
      if (!conversationId || !content.trim()) return;
      await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: content.trim(),
      });
    },
    [conversationId],
  );

  return { messages, loading, sendMessage };
}
