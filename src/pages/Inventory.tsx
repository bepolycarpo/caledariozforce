import { EquipmentView } from "@/components/EquipmentView";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { SidebarRail } from "@/components/SidebarRail";
import { LayoutSidebar as Sidebar } from "@/components/LayoutSidebar";
import { AppHeader } from "@/components/AppHeader";
import { useAuth } from "@/hooks/use-auth";
import { usePosts } from "@/hooks/use-posts";
import { useChat } from "@/hooks/use-chat";
import { usePresence } from "@/hooks/use-presence";
import { useNotifications } from "@/hooks/use-notifications";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useState, useEffect } from "react";
import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/app-keys";
import { ViewSkeleton } from "@/components/ViewSkeleton";

export default function Inventory() {
  const { profile, isAdmin, signOut } = useAuth();
  const { lastUpdate } = usePosts();
  const { totalUnread: chatUnread } = useChat();
  const presence = usePresence(profile?.display_name || "Visitante");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return safeStorage.get(STORAGE_KEYS.sidebarCollapsed) === "1";
  });

  useEffect(() => {
    safeStorage.set(STORAGE_KEYS.sidebarCollapsed, sidebarCollapsed ? "1" : "0");
  }, [sidebarCollapsed]);

  return (
    <div className="flex h-dvh bg-background overflow-hidden">
      {isDesktop && (
        <aside 
          className={`border-r bg-card transition-all duration-300 ease-in-out flex ${
            sidebarCollapsed ? "w-[60px]" : "w-[280px]"
          }`}
        >
          {sidebarCollapsed ? (
            <SidebarRail
              isAdmin={isAdmin}
              onExpand={() => setSidebarCollapsed(false)}
              onSignOut={signOut}
              onCreateNew={() => {}}
              onOpenChat={() => {}}
              onOpenInstagram={() => {}}
              onOpenCommandPalette={() => {}}
              chatUnread={chatUnread}
            />
          ) : (
            <div className="w-full overflow-y-auto px-4 py-6 space-y-6 scrollbar-none relative">
              <button
                onClick={() => setSidebarCollapsed(true)}
                className="absolute right-4 top-6 p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors"
              >
                <span className="sr-only">Recolher</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              
              <Sidebar
                isAdmin={isAdmin}
                onSignOut={signOut}
                onCreateNew={() => {}}
                onOpenInstagram={() => {}}
                onOpenInstall={() => {}}
                onOpenCommandPalette={() => {}}
                onOpenChat={() => {}}
                onOpenChatWith={() => {}}
                chatUnread={chatUnread}
                metrics={{ total: 0, ideia: 0, agendado: 0, concluidos: 0, concluidosPct: 0 }}
                presence={presence}
                filtersActive={false}
                onClearFilters={() => {}}
                search=""
                onSearchChange={() => {}}
                filterType="all"
                onFilterTypeChange={() => {}}
                filterStatus="all"
                onFilterStatusChange={() => {}}
                filterCompleted="all"
                onFilterCompletedChange={() => {}}
                colorBy="type"
                onColorByChange={() => {}}
                reminderHours={1}
                reminderMin={0}
                reminderMax={72}
                reminderStep={0.5}
                onReminderChange={() => {}}
                lastUpdate={lastUpdate}
              />
            </div>
          )}
        </aside>
      )}

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <AppHeader 
          title="Inventário" 
          subtitle="Gestão de Equipamentos"
          onOpenCommandPalette={() => {}}
        />
        
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <BackHomeButtons />
            <EquipmentView />
          </div>
        </div>
      </main>
    </div>
  );
}
