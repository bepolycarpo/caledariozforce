import type { ReactNode } from "react";
import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/ConfirmHost";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { MissionsProvider } from "@/hooks/use-missions";
import { EventsProvider } from "@/hooks/use-events";
import { DailyItemsProvider } from "@/hooks/use-daily-items";
import { ChatProvider } from "@/hooks/use-chat";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ViewSkeleton } from "@/components/ViewSkeleton";
import { CookieConsent } from "@/components/CookieConsent";

// Página inicial e Auth entram no bundle inicial — são a porta de entrada.
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";

// Rotas secundárias e administrativas são carregadas sob demanda,
// mantendo o bundle inicial do usuário comum enxuto.
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Users = lazy(() => import("./pages/Users.tsx"));
const Profile = lazy(() => import("./pages/Profile.tsx"));
const Alerts = lazy(() => import("./pages/Alerts.tsx"));
const EmailsDashboard = lazy(() => import("./pages/EmailsDashboard.tsx"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent.tsx"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy.tsx"));
const Operations = lazy(() => import("./pages/Operations.tsx"));
const OperationsPanel = lazy(() => import("./pages/OperationsPanel.tsx"));
const Help = lazy(() => import("./pages/Help.tsx"));
const PendingItems = lazy(() => import("./pages/PendingItems.tsx"));
const EquipmentDetail = lazy(() => import("./pages/EquipmentDetail.tsx"));
const Inventory = lazy(() => import("./pages/Inventory.tsx"));
const TeamChecklists = lazy(() => import("./pages/TeamChecklists.tsx"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-dvh bg-background p-6">
    <ViewSkeleton variant="dashboard" />
  </div>
);

/**
 * Dados compartilhados (eventos, Dia a Dia, chat): carregados UMA vez depois
 * do login e lidos por todos os componentes. A `key` recomeça tudo se outra
 * pessoa entrar no mesmo navegador.
 */
function SharedData({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <>{children}</>;
  return (
    <EventsProvider key={`ev-${user.id}`}>
      <DailyItemsProvider key={`di-${user.id}`}>
        <ChatProvider key={`ch-${user.id}`}>{children}</ChatProvider>
      </DailyItemsProvider>
    </EventsProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <ConfirmHost />
      <BrowserRouter>
        <AuthProvider>
          <MissionsProvider>
           <SharedData>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
                <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                <Route path="/usuarios" element={<ProtectedRoute requireAdmin><Users /></ProtectedRoute>} />
                <Route path="/perfil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/alertas" element={<ProtectedRoute requireAdmin><Alerts /></ProtectedRoute>} />
                <Route path="/emails" element={<ProtectedRoute requireAdmin><EmailsDashboard /></ProtectedRoute>} />
                <Route path="/privacidade" element={<PrivacyPolicy />} />
                <Route path="/operacoes" element={<ProtectedRoute><Operations /></ProtectedRoute>} />
                <Route path="/painel" element={<ProtectedRoute><OperationsPanel /></ProtectedRoute>} />
                <Route path="/pendencias" element={<ProtectedRoute><PendingItems /></ProtectedRoute>} />
                <Route path="/ajuda" element={<ProtectedRoute><Help /></ProtectedRoute>} />
                <Route path="/inventario" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
                <Route path="/equipamento/:id" element={<ProtectedRoute><EquipmentDetail /></ProtectedRoute>} />
                <Route path="/checklists" element={<ProtectedRoute><TeamChecklists /></ProtectedRoute>} />
                <Route path="/checklists/meu" element={<ProtectedRoute><TeamChecklists /></ProtectedRoute>} />
                <Route path="/checklists/area/:areaId" element={<ProtectedRoute><TeamChecklists /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            <CookieConsent />
           </SharedData>
          </MissionsProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
