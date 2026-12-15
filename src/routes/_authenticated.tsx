import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/AppLayout';
import { RotaProtegida } from '@/components/RouteGuards';

// Área privada: a sessão do Supabase vive no navegador, então a proteção é feita no cliente.
export const Route = createFileRoute('/_authenticated')({
  component: AreaPrivada,
});

function AreaPrivada() {
  return (
    <RotaProtegida>
      <AppLayout />
    </RotaProtegida>
  );
}
