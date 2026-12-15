import { ReactNode } from 'react';
import { Navigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function RotaProtegida({ children }: { children: ReactNode }) {
  const { session, carregando } = useAuth();

  if (carregando) {
    return (
      <div className="min-h-screen bg-base-950 grid-bg flex items-center justify-center">
        <Loader2 size={28} className="text-neon-400 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export function RotaPublica({ children }: { children: ReactNode }) {
  const { session, carregando } = useAuth();

  if (carregando) {
    return (
      <div className="min-h-screen bg-base-950 grid-bg flex items-center justify-center">
        <Loader2 size={28} className="text-neon-400 animate-spin" />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
