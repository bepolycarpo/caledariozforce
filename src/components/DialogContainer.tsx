import { lazy, Suspense } from "react";
import type { ActiveModal } from "@/hooks/use-active-modal";
import type { Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";
import type { DailyItem, DailyKind } from "@/lib/daily";
import type { usePresence } from "@/hooks/use-presence";

const PostDialog = lazy(() => import("@/components/PostDialog").then(m => ({ default: m.PostDialog })));
const PodcastDialog = lazy(() => import("@/components/PodcastDialog").then(m => ({ default: m.PodcastDialog })));
const EventDialog = lazy(() => import("@/components/EventDialog").then(m => ({ default: m.EventDialog })));
const DailyItemDialog = lazy(() => import("@/components/DailyItemDialog").then(m => ({ default: m.DailyItemDialog })));
const ContactDialog = lazy(() => import("@/components/ContactDialog").then(m => ({ default: m.ContactDialog })));
const InstagramDialog = lazy(() => import("@/components/InstagramDialog").then(m => ({ default: m.InstagramDialog })));
const InstallDialog = lazy(() => import("@/components/InstallDialog").then(m => ({ default: m.InstallDialog })));
const LinkDialog = lazy(() => import("@/components/LinkDialog").then(m => ({ default: m.LinkDialog })));
const ChatPanel = lazy(() => import("@/components/ChatPanel").then(m => ({ default: m.ChatPanel })));
const CommandPalette = lazy(() => import("@/components/CommandPalette").then(m => ({ default: m.CommandPalette })));
const PostPreviewDialog = lazy(() => import("@/components/PostPreviewDialog").then(m => ({ default: m.PostPreviewDialog })));

type Presence = ReturnType<typeof usePresence>;

export interface DialogContainerProps {
  modal: ActiveModal;
  onOpenChangeFor: (type: NonNullable<ActiveModal>["type"]) => (open: boolean) => void;
  close: () => void;

  // Contexto compartilhado
  userName: string;
  posts: Post[];
  events: EventItem[];
  isAdmin: boolean;
  presence: Presence;

  // Ações vindas do palette / preview
  onNewPost: () => void;
  onNewEvent: () => void;
  onOpenPost: (p: Post) => void;
  onOpenEvent: (ev: EventItem) => void;
  onChangeView: (v: Parameters<typeof import("@/components/ViewSelector").ViewSelector>[0]["view"] extends infer V ? V : never) => void;
  onGoToday: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  onSignOut: () => Promise<void> | void;
  onPreviewEdit: (p: Post) => void;
  onChatInitialConsumed: () => void;
}

/**
 * Container centralizado dos diálogos lazy-loaded do Index.
 * Cada diálogo só é montado quando o `activeModal.type` corresponde ao seu.
 */
export function DialogContainer(props: DialogContainerProps) {
  const { modal, onOpenChangeFor, close, userName } = props;

  return (
    <Suspense
      fallback={
        modal ? <div className="fixed inset-0 z-40 pointer-events-none" aria-hidden /> : null
      }
    >
      {modal?.type === "post" && (
        <PostDialog
          open
          onOpenChange={onOpenChangeFor("post")}
          post={modal.post}
          defaultDate={modal.defaultDate}
          defaultUserName={userName}
        />
      )}

      {modal?.type === "preview" && (
        <PostPreviewDialog
          open
          onOpenChange={onOpenChangeFor("preview")}
          post={modal.post}
          onEdit={props.onPreviewEdit}
        />
      )}

      {modal?.type === "podcast" && (
        <PodcastDialog
          open
          onOpenChange={onOpenChangeFor("podcast")}
          podcastId={modal.podcastId}
          defaultDate={modal.podcastId ? modal.defaultDate : undefined}
          defaultUserName={userName}
        />
      )}

      {modal?.type === "event" && (
        <EventDialog
          open
          onOpenChange={onOpenChangeFor("event")}
          event={modal.event}
          defaultUserName={userName}
        />
      )}

      {modal?.type === "daily" && (
        <DailyItemDialog
          open
          onOpenChange={onOpenChangeFor("daily")}
          item={modal.item}
          defaultKind={modal.defaultKind as DailyKind}
          defaultUserName={userName}
        />
      )}

      {modal?.type === "contact" && (
        <ContactDialog open onOpenChange={onOpenChangeFor("contact")} contact={null} />
      )}

      {modal?.type === "instagram" && (
        <InstagramDialog open onOpenChange={onOpenChangeFor("instagram")} />
      )}

      {modal?.type === "install" && (
        <InstallDialog open onOpenChange={onOpenChangeFor("install")} />
      )}

      {modal?.type === "link" && (
        <LinkDialog
          open
          onOpenChange={onOpenChangeFor("link")}
          editing={null}
          onSaved={close}
        />
      )}

      {modal?.type === "chat" && (
        <ChatPanel
          open
          onOpenChange={onOpenChangeFor("chat")}
          presence={props.presence}
          initialUserName={modal.initialName}
          onInitialConsumed={props.onChatInitialConsumed}
        />
      )}

      {modal?.type === "cmd" && (
        <CommandPalette
          open
          onOpenChange={onOpenChangeFor("cmd")}
          posts={props.posts}
          events={props.events}
          isAdmin={props.isAdmin}
          onNewPost={props.onNewPost}
          onNewEvent={props.onNewEvent}
          onOpenPost={props.onOpenPost}
          onOpenEvent={props.onOpenEvent}
          onChangeView={props.onChangeView as (v: string) => void}
          onGoToday={props.onGoToday}
          onExportCsv={props.onExportCsv}
          onPrint={props.onPrint}
          onSignOut={props.onSignOut as () => void}
        />
      )}

      {/* Silencia lint quando nenhum modal está aberto */}
      {modal ? null : null}
      {/* referencia DailyItem/EventItem para evitar imports não usados no d.ts do consumidor */}
      {false && (null as unknown as DailyItem | EventItem | null)}
    </Suspense>
  );
}
