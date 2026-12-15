import { Link, useNavigate } from '@tanstack/react-router';
import type { FileRouteTypes } from '@/routeTree.gen';
import {
  LayoutDashboard,
  Search,
  Users,
  KanbanSquare,
  History,
  BarChart3,
  CreditCard,
  UserCircle,
  Bell,
  Shield,
  X,
  Radar,
  LogOut,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

type NavItem = {
  to: FileRouteTypes['to'];
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pesquisar', label: 'Pesquisar empresas', icon: Search },
  { to: '/leads', label: 'Meus leads', icon: Users },
  { to: '/crm', label: 'CRM', icon: KanbanSquare },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/planos', label: 'Planos e assinatura', icon: CreditCard },
  { to: '/perfil', label: 'Meu perfil', icon: UserCircle },
  { to: '/notificacoes', label: 'Notificações', icon: Bell },
  { to: '/admin', label: 'Administração', icon: Shield, adminOnly: true },
];

// NUNCA libere o acesso por variável no navegador: o acesso real a
// "Administração" vem da permissão de admin gravada com segurança no servidor
// (app_metadata do usuário de autenticação). Este flag é só para demonstração.
const DEBUG_ADMIN = false;

function iniciais(nome?: string): string {
  if (!nome) return '?';
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ open, onClose }: SidebarProps) {
  const { perfil, isAdmin } = useAuth();
  const navigate = useNavigate();

  const exibirAdmin = isAdmin || DEBUG_ADMIN;

  const linkBase =
    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200';
  const linkAtivo = 'bg-neon-500/15 text-neon-300 border border-neon-500/30 shadow-glow-sm';
  const linkInativo = 'text-gray-400 border border-transparent hover:text-white hover:bg-white/5';

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-neon-500/15 bg-base-900',
          'transition-transform duration-300 ease-out lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-16 items-center justify-between border-b border-neon-500/15 px-5">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neon-500/15 border border-neon-500/40 text-neon-400 group-hover:shadow-glow transition-all duration-300">
              <Radar size={18} strokeWidth={1.8} />
            </div>
            <div className="leading-tight">
              <span className="font-display text-sm font-bold text-white tracking-wide block">
                Prospecta
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-neon-400">
                Ponto Pro
              </span>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:text-white hover:bg-white/5 lg:hidden"
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.filter((item) => !item.adminOnly || exibirAdmin).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === '/' }}
              onClick={onClose}
              className={linkBase}
              activeProps={{ className: linkAtivo }}
              inactiveProps={{ className: linkInativo }}
            >
              <item.icon size={17} strokeWidth={1.8} />
              {item.label}
              {item.adminOnly && (
                <span className="ml-auto font-mono text-[10px] uppercase text-neon-500/70">
                  root
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="border-t border-neon-500/15 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-base-800/80 border border-neon-500/15 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neon-500/20 border border-neon-500/40 font-display text-sm font-bold text-neon-300">
              {iniciais(perfil?.nome)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {perfil?.nome ?? 'Usuário'}
              </p>
              <p className="truncate font-mono text-xs text-gray-500">
                {perfil?.email ?? ''}
              </p>
            </div>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: '/login', replace: true });
              }}
              className="rounded-lg p-2 text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
              aria-label="Sair da conta"
              title="Sair"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

