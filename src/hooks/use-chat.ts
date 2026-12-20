import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { playMessageReceived } from "@/lib/dragon-roar";
import { fetchAllRows } from "@/lib/fetch-all";
import { createSharedHook } from "@/hooks/create-shared-hook";
import { createLogger } from "@/lib/logger";

const log = createLogger("chat");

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

function useChatSource(enabled: boolean) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const firstLoadRef = useRef(true);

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

    // Não lidas: UMA consulta para todas as conversas (antes era uma por conversa).
    // Busca só mensagens de outras pessoas depois da leitura mais antiga e conta
    // aqui, comparando com o last_read_at de cada conversa.
    const lastReadByConv = new Map(rows.map((r) => [r.conversation_id, r.last_read_at]));
    const oldestRead = rows.reduce(
      (min, r) => (r.last_read_at < min ? r.last_read_at : min),
      rows[0].last_read_at,
    );
    const { data: unreadRows } = await fetchAllRows<{ conversation_id: string; created_at: string }>(() =>
      supabase
        .from("messages")
        .select("conversation_id, created_at")
        .in("conversation_id", convIds)
        .neq("sender_id", user.id)
        .gt("created_at", oldestRead)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
    );
    const unreadMap = new Map<string, number>();
    for (const m of unreadRows) {
      const readAt = lastReadByConv.get(m.conversation_id);
      if (readAt && m.created_at > readAt) {
        unreadMap.set(m.conversation_id, (unreadMap.get(m.conversation_id) ?? 0) + 1);
      }
    }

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
    if (!user || !enabled) return;
    firstLoadRef.current = true;
    loadConversations().then(() => {
      firstLoadRef.current = false;
    });

    // Junta rajadas de eventos (várias mensagens/leituras seguidas) numa recarga só.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleReload = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void loadConversations();
      }, 250);
    };

    const channel = supabase
      .channel(`chat-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as { sender_id?: string } | null;
        if (m && m.sender_id && m.sender_id !== user.id && !firstLoadRef.current) {
          playMessageReceived(0.4);
        }
        scheduleReload();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, () => {
        scheduleReload();
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, () => {
        scheduleReload();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_participants" }, () => {
        scheduleReload();
      })
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [user, enabled, loadConversations]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unread_count, 0),
    [conversations],
  );

  const openOrCreateConversationWith = useCallback(
    async (otherUserId: string): Promise<string | null> => {
      if (!user || otherUserId === user.id) return null;

      const { data, error } = await supabase.rpc("get_or_create_direct_conversation", {
        _other_user_id: otherUserId,
      });
      if (error || !data) {
        log.error("get_or_create_direct_conversation failed", error);
        return null;
      }
      await loadConversations();
      return data as string;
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

const sharedChat = createSharedHook(useChatSource, "ChatData");
/** Provider no topo do app: o chat carrega e escuta mensagens uma vez só. */
export const ChatProvider = sharedChat.Provider;
export const useChat = sharedChat.useShared;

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
