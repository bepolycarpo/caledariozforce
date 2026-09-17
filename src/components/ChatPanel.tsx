import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Search, Send } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useApprovedProfiles, type ProfileLite } from "@/hooks/use-profiles";
import { usePresence, type PresenceUser } from "@/hooks/use-presence";
import { useChat, useConversationMessages, type ChatConversation } from "@/hooks/use-chat";
import { playSoftSend } from "@/lib/dragon-roar";

interface ChatPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  presence: PresenceUser[];
  initialUserName?: string | null;
  onInitialConsumed?: () => void;
}

export function ChatPanel({ open, onOpenChange, presence, initialUserName, onInitialConsumed }: ChatPanelProps) {
  const { user, profile } = useAuth();
  const { profiles } = useApprovedProfiles();
  const { conversations, openOrCreateConversationWith, markRead } = useChat();
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const profileById = useMemo(() => {
    const map = new Map<string, ProfileLite>();
    profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [profiles]);

  const onlineIds = useMemo(() => {
    // presence uses random keys per session with `name`. Best effort: match by display_name
    const names = new Set(presence.map((p) => p.name?.toLowerCase()));
    return new Set(
      profiles
        .filter((p) => names.has((p.display_name || "").toLowerCase()))
        .map((p) => p.id),
    );
  }, [presence, profiles]);

  const otherProfiles = useMemo(
    () => profiles.filter((p) => p.id !== user?.id),
    [profiles, user],
  );

  const filteredProfiles = useMemo(() => {
    if (!search.trim()) return otherProfiles;
    const q = search.toLowerCase();
    return otherProfiles.filter(
      (p) => (p.display_name || "").toLowerCase().includes(q) || p.email.toLowerCase().includes(q),
    );
  }, [otherProfiles, search]);

  const activeConv = activeConvId ? conversations.find((c) => c.id === activeConvId) : null;
  const activeOther = activeConv ? profileById.get(activeConv.other_user_id) : null;

  useEffect(() => {
    if (activeConvId) markRead(activeConvId);
  }, [activeConvId, markRead]);

  const handleStartChat = async (otherUserId: string) => {
    const id = await openOrCreateConversationWith(otherUserId);
    if (id) setActiveConvId(id);
  };

  // Auto-start chat when opened with a target user (e.g. clicking online avatar)
  useEffect(() => {
    if (!open || !initialUserName) return;
    const target = profiles.find(
      (p) => (p.display_name || "").toLowerCase() === initialUserName.toLowerCase() && p.id !== user?.id,
    );
    if (target) {
      handleStartChat(target.id);
      onInitialConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialUserName, profiles]);


  const initials = (name?: string | null) =>
    (name || "?").slice(0, 2).toUpperCase();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            {activeConvId && (
              <Button aria-label="Voltar"
                variant="ghost"
                size="icon"
                className="h-7 w-7 -ml-1"
                onClick={() => setActiveConvId(null)}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <MessageCircle className="h-5 w-5 text-primary" />
            {activeOther ? activeOther.display_name || activeOther.email : "Mensagens"}
          </SheetTitle>
        </SheetHeader>

        {!activeConvId ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar pessoa..."
                  className="pl-8"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              {conversations.length > 0 && (
                <div className="px-3 pt-3">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider mb-2">
                    Conversas recentes
                  </div>
                  <div className="space-y-1">
                    {conversations.map((conv) => {
                      const other = profileById.get(conv.other_user_id);
                      const isOnline = onlineIds.has(conv.other_user_id);
                      return (
                        <button
                          key={conv.id}
                          onClick={() => setActiveConvId(conv.id)}
                          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors text-left"
                        >
                          <div className="relative shrink-0">
                            <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center">
                              {initials(other?.display_name || other?.email)}
                            </div>
                            {isOnline && (
                              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-background" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium truncate">
                                {other?.display_name || other?.email || "Usuário"}
                              </span>
                              <span className="text-[10px] text-muted-foreground shrink-0">
                                {formatDistanceToNow(new Date(conv.last_message_at), {
                                  locale: ptBR,
                                  addSuffix: false,
                                })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-muted-foreground truncate">
                                {conv.last_message_preview || "Comece a conversar…"}
                              </span>
                              {conv.unread_count > 0 && (
                                <Badge className="h-5 min-w-5 px-1.5 rounded-full text-[10px]">
                                  {conv.unread_count}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="px-3 py-3">
                <div className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider mb-2">
                  Pessoas ({filteredProfiles.length})
                </div>
                <div className="space-y-1">
                  {filteredProfiles.map((p) => {
                    const isOnline = onlineIds.has(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleStartChat(p.id)}
                        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors text-left"
                      >
                        <div className="relative shrink-0">
                          <div className="h-9 w-9 rounded-full bg-muted text-foreground text-xs font-semibold flex items-center justify-center">
                            {initials(p.display_name || p.email)}
                          </div>
                          {isOnline && (
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-background" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">
                            {p.display_name || p.email}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {isOnline ? "Online agora" : "Offline"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredProfiles.length === 0 && (
                    <div className="text-xs text-muted-foreground text-center py-6">
                      Nenhuma pessoa encontrada.
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          </div>
        ) : (
          <ChatConversationView
            conversation={activeConv!}
            otherName={activeOther?.display_name || activeOther?.email || "Usuário"}
            isOnline={onlineIds.has(activeConv!.other_user_id)}
            currentUserId={user?.id ?? ""}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ChatConversationView({
  conversation,
  otherName,
  isOnline,
  currentUserId,
}: {
  conversation: ChatConversation;
  otherName: string;
  isOnline: boolean;
  currentUserId: string;
}) {
  const { messages, sendMessage } = useConversationMessages(conversation.id);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const content = text;
    setText("");
    try {
      await sendMessage(content, currentUserId);
      playSoftSend();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-4 py-2 border-b bg-muted/30 text-xs text-muted-foreground flex items-center gap-2">
        <span className={cn("h-2 w-2 rounded-full", isOnline ? "bg-success" : "bg-muted-foreground/40")} />
        {isOnline ? "Online agora" : "Offline"}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-sm text-muted-foreground py-8">
            Envie a primeira mensagem para {otherName} 👋
          </div>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === currentUserId;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm break-words",
                  mine
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm",
                )}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                <div
                  className={cn(
                    "text-[10px] mt-1 opacity-70",
                    mine ? "text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  {format(new Date(m.created_at), "HH:mm")}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t flex items-end gap-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Escreva uma mensagem…"
          rows={1}
          className="min-h-[40px] max-h-32 resize-none"
        />
        <Button aria-label="Enviar"
          onClick={handleSend}
          disabled={!text.trim() || sending}
          size="icon"
          className="shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
