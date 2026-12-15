import { useEffect, useState } from 'react';
import { useLocation, Outlet } from '@tanstack/react-router';
import { Bell, Menu, Search as SearchIcon } from 'lucide-react';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  // Fecha o menu ao trocar de página
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-base-950 grid-bg">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-72 flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-neon-500/15 bg-base-900/85 backdrop-blur-md px-4 sm:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-gray-300 hover:text-white hover:bg-white/5 lg:hidden"
            aria-label="Abrir menu"
          >
            <Menu size={20} />
          </button>

          <div className="relative hidden md:block max-w-md flex-1">
            <SearchIcon
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              placeholder="Busca rápida..."
              className="w-full rounded-lg border border-neon-500/20 bg-base-800/80 py-2 pl-9 pr-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              className="relative rounded-lg p-2 text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              aria-label="Notificações"
            >
              <Bell size={19} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-neon-500 animate-pulse-soft" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-neon-500/10 px-6 py-5 text-center">
          <p className="font-mono text-xs text-gray-600">
            Prospecta Ponto Pro — prospecção inteligente de empresas
          </p>
        </footer>
      </div>
    </div>
  );
}
