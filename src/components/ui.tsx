import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  trend?: string;
};

export function StatCard({ icon: Icon, label, value, trend }: StatCardProps) {
  return (
    <div className="rounded-xl border border-neon-500/15 bg-base-800/70 p-5 transition-all duration-300 hover:border-neon-500/40 hover:shadow-glow-sm group">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neon-500/10 border border-neon-500/25 text-neon-400 transition-all duration-300 group-hover:shadow-glow-sm">
          <Icon size={18} strokeWidth={1.8} />
        </div>
        {trend && (
          <span className="font-mono text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded-full px-2.5 py-1">
            {trend}
          </span>
        )}
      </div>
      <p className="mt-4 text-xs uppercase tracking-wider text-gray-500 font-medium">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

type PanelProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

export function Panel({ title, action, children }: PanelProps) {
  return (
    <section className="rounded-xl border border-neon-500/15 bg-base-800/70 overflow-hidden animate-fade-in">
      <header className="flex items-center justify-between px-5 py-4 border-b border-neon-500/10">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-gray-300">
          {title}
        </h2>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
