import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { MissionsProvider } from "@/hooks/use-missions";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Auth from "./pages/Auth.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import Users from "./pages/Users.tsx";
import Unsubscribe from "./pages/Unsubscribe.tsx";
import Profile from "./pages/Profile.tsx";
import Alerts from "./pages/Alerts.tsx";
import EmailsDashboard from "./pages/EmailsDashboard.tsx";
import OAuthConsent from "./pages/OAuthConsent.tsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.tsx";
import Operations from "./pages/Operations.tsx";
import { CookieConsent } from "@/components/CookieConsent";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <MissionsProvider>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
              <Route path="/usuarios" element={<ProtectedRoute requireAdmin><Users /></ProtectedRoute>} />
              <Route path="/perfil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/alertas" element={<ProtectedRoute requireAdmin><Alerts /></ProtectedRoute>} />
              <Route path="/emails" element={<ProtectedRoute requireAdmin><EmailsDashboard /></ProtectedRoute>} />
              <Route path="/unsubscribe" element={<Unsubscribe />} />
              <Route path="/privacidade" element={<PrivacyPolicy />} />
              <Route path="/operacoes" element={<ProtectedRoute><Operations /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <CookieConsent />
          </MissionsProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
