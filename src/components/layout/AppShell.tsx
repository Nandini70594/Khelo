import { useState, type ReactNode } from 'react';
import { Bell, Search } from 'lucide-react';
import { navigate } from '../../lib/router';
import { MobileNav, Sidebar } from './Sidebar';

export function AppShell({ active, children }: { active: string; children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen">
      <Sidebar
        active={active}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />
      <div className={sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'}>
        <MobileNav active={active} />
        <header className="app-header sticky top-0 z-20 hidden items-center justify-end gap-4 border-b border-charcoal/8 bg-ivory/90 px-8 py-4 backdrop-blur lg:flex">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-muted" />
            <input
              placeholder="Search teams, players, matches"
              className="w-72 rounded-xl border border-charcoal/10 bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </div>
          <button className="cursor-pointer rounded-xl border border-charcoal/10 bg-white p-2.5 text-charcoal-soft transition-colors hover:text-charcoal" aria-label="Notifications">
            <Bell size={18} />
          </button>
          <button
            onClick={() => navigate('settings')}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-charcoal/10 bg-white py-1.5 pl-1.5 pr-4 transition-colors hover:border-charcoal/25"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-steel-soft text-xs font-bold text-steel-dark">AK</span>
            <span className="text-left">
              <span className="block text-xs font-bold text-charcoal">Ava Kim</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-charcoal-muted">Commissioner</span>
            </span>
          </button>
        </header>
        <main className={active === 'main-match' ? 'px-2 pb-6 pt-3 sm:px-3 lg:px-3' : 'px-4 pb-8 pt-5 sm:px-6 lg:px-6'}>
          {children}
        </main>
      </div>
    </div>
  );
}
