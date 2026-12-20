import { useState } from 'react';
import {
  BarChart3,
  ClipboardList,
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

function NavList({ active, onNavigate }: { active: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 px-3">
      {navItems.map(({ path, label, icon: Icon }) => {
        const isActive = active === path;
        return (
          <button
            key={path}
            onClick={() => {
              navigate(path);
              onNavigate?.();
            }}
            className={`flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 ${
              isActive
                ? 'bg-coral-soft text-coral-dark'
                : 'text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal'
            }`}
          >
            <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
            {label}
          </button>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <button onClick={() => navigate('home')} className="flex cursor-pointer items-center gap-2.5 px-6 py-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral text-white shadow-sm">
        <Dumbbell size={18} strokeWidth={2.5} />
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-charcoal">Khelo<span className="text-coral">Basketball</span></span>
    </button>
  );
}

export function Sidebar({ active }: { active: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-charcoal/8 bg-white lg:flex">
      <Brand />
      <NavList active={active} />
      <div className="mt-auto p-4">
        <div className="rounded-2xl bg-charcoal p-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/60">Season 2026-27</p>
          <p className="mt-1 font-display text-sm font-semibold">Khelo Premier League</p>
          <p className="mt-2 text-xs text-white/70">Matchday 18 of 30 in progress</p>
        </div>
      </div>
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
