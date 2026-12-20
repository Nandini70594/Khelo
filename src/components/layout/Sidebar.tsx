import { useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Settings,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { navigate } from '../../lib/router';

export const navItems = [
  { path: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: 'competitions', label: 'Competitions', icon: Trophy },
  { path: 'teams', label: 'Teams', icon: Users },
  { path: 'players', label: 'Players', icon: Dumbbell },
  { path: 'matches', label: 'Matches', icon: ClipboardList },
  { path: 'main-match', label: 'Main Match', icon: BarChart3 },
  { path: 'history', label: 'History', icon: History },
  { path: 'scoresheet', label: 'FIBA Scoresheet', icon: FileText },
  { path: 'analytics', label: 'Analytics', icon: BarChart3 },
  { path: 'settings', label: 'Settings', icon: Settings },
];

function NavList({ active, onNavigate, collapsed = false }: { active: string; onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <nav className={`flex flex-col gap-1 ${collapsed ? 'px-2' : 'px-3'}`}>
      {navItems.map(({ path, label, icon: Icon }) => {
        const isActive = active === path;
        return (
          <button
            key={path}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            onClick={() => {
              navigate(path);
              onNavigate?.();
            }}
            className={`flex cursor-pointer items-center rounded-xl py-2.5 text-sm font-semibold transition-colors duration-150 ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            } ${
              isActive
                ? 'bg-coral-soft text-coral-dark'
                : 'text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal'
            }`}
          >
            <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
            {!collapsed && label}
          </button>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <button
      onClick={() => navigate('home')}
      aria-label="Khelo Basketball home"
      className={`flex cursor-pointer items-center py-5 ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-6'}`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral text-white shadow-sm">
        <Dumbbell size={18} strokeWidth={2.5} />
      </span>
      {!collapsed && (
        <span className="whitespace-nowrap font-display text-lg font-bold tracking-tight text-charcoal">Khelo<span className="text-coral">Basketball</span></span>
      )}
    </button>
  );
}

export function Sidebar({
  active,
  collapsed,
  onToggle,
}: {
  active: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-charcoal/8 bg-white transition-[width] duration-200 lg:flex ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className={`flex items-center ${collapsed ? 'flex-col' : 'justify-between pr-3'}`}>
        <Brand collapsed={collapsed} />
        <button
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="m-2 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
      </div>
      <NavList active={active} collapsed={collapsed} />
      {!collapsed && <div className="mt-auto p-4">
        <div className="rounded-2xl bg-charcoal p-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/60">Season 2026-27</p>
          <p className="mt-1 font-display text-sm font-semibold">Khelo Premier League</p>
          <p className="mt-2 text-xs text-white/70">Matchday 18 of 30 in progress</p>
        </div>
      </div>}
    </aside>
  );
}

export function MobileNav({ active }: { active: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between border-b border-charcoal/8 bg-white px-4 py-3">
        <Brand />
        <button
          onClick={() => setOpen(true)}
          className="cursor-pointer rounded-xl p-2 text-charcoal hover:bg-charcoal/5"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-charcoal/40" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-72 flex-col bg-white shadow-lift">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-xl p-2 text-charcoal hover:bg-charcoal/5"
                aria-label="Close navigation"
              >
                <X size={20} />
              </button>
            </div>
            <NavList active={active} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
