import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode; requireAdmin?: boolean }) {
  const { session, profile, isAdmin, loading, signOut } = useAuth();

  if (loading) {
    return <div className="min-h-dvh flex items-center justify-center text-muted-foreground">Carregando...</div>;
  }
  if (!session) return <Navigate to="/auth" replace />;

  if (!profile?.approved) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="max-w-md w-full bg-card border rounded-lg p-6 space-y-4 text-center">
          <h1 className="text-xl font-bold text-primary">Aguardando aprovação</h1>
          <p className="text-sm text-muted-foreground">
            Sua conta foi criada com sucesso. Um administrador precisa aprovar o acesso antes que você possa usar o calendário.
          </p>
          <Button variant="outline" onClick={signOut} className="w-full">Sair</Button>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) return <Navigate to="/" replace />;

  return <>{children}</>;
}
