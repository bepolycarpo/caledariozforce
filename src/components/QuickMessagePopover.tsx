import { useMemo, useState } from "react";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { useAuth } from "@/hooks/use-auth";
import { useChat } from "@/hooks/use-chat";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface QuickMessagePopoverProps {
  name: string;
  onOpenFull: (name: string) => void;
  children: React.ReactNode;
}

export function QuickMessagePopover({ name, onOpenFull, children }: QuickMessagePopoverProps) {
  const { user, profile } = useAuth();
  const { profiles } = useApprovedProfiles();
  const { openOrCreateConversationWith } = useChat();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const target = useMemo(
    () =>
      profiles.find(
        (p) =>
          (p.display_name || "").toLowerCase() === name.toLowerCase() &&
          p.id !== user?.id,
      ),
    [profiles, name, user],
  );

  const handleSend = async () => {
    const content = text.trim();
    if (!content || !target || !user || sending) return;
    setSending(true);
    try {
      const convId = await openOrCreateConversationWith(target.id);
      if (!convId) throw new Error("Não foi possível abrir a conversa");
      const { error } = await supabase.from("messages").insert({
        conversation_id: convId,
        sender_id: user.id,
        content,
      });
      if (error) throw error;

      // Fire-and-forget push notification to recipient
      const senderName = profile?.display_name || profile?.email || "Alguém";
      supabase.functions
        .invoke("send-web-push", {
          body: {
            title: `💬 ${senderName}`,
            body: content.length > 120 ? content.slice(0, 117) + "…" : content,
            url: "/",
            tag: `chat-${convId}`,
            onlyUserId: target.id,
          },
        })
        .catch(() => {});

      setText("");
      setOpen(false);
      toast({ title: "Mensagem enviada", description: `Para ${target.display_name || target.email}` });
    } catch (e) {
      toast({
        title: "Erro ao enviar",
        description: (e as Error).message,
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-72 p-3">
        <div className="pb-2 mb-2 border-b">
          <div className="text-sm font-semibold truncate">{name}</div>
          <div className="text-[10px] text-success flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Online agora
          </div>
        </div>

        {!target ? (
          <div className="text-xs text-muted-foreground py-2">
            Perfil não encontrado.
          </div>
        ) : (
          <>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Escreva para ${target.display_name || target.email}…`}
              rows={3}
              className="resize-none text-sm"
              autoFocus
            />
            <div className="flex items-center gap-1.5 mt-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => {
                  setOpen(false);
                  onOpenFull(name);
                }}
              >
                <MessageSquare className="h-3.5 w-3.5 mr-1" /> Abrir conversa
              </Button>
              <Button
                size="sm"
                className="h-8 ml-auto"
                onClick={handleSend}
                disabled={!text.trim() || sending}
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 mr-1" /> Enviar
                  </>
                )}
              </Button>
            </div>
            <div className="text-[10px] text-muted-foreground mt-1.5">
              Enter envia · Shift+Enter quebra linha
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
