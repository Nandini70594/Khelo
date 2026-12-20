import type { ReactNode } from 'react';
import { Dumbbell } from 'lucide-react';
import { navigate } from '../../lib/router';
import { Button } from '../ui';

export function PublicShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen">
      <header className="app-header flex items-center justify-between px-6 py-5 sm:px-10">
        <button onClick={() => navigate('home')} className="flex cursor-pointer items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral text-white shadow-sm">
            <Dumbbell size={18} strokeWidth={2.5} />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-charcoal">
            Khelo<span className="text-coral">Basketball</span>
          </span>
        </button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => navigate('login')}>Sign in</Button>
          <Button onClick={() => navigate('register')}>Register</Button>
        </div>
      </header>
      <main className={`mx-auto w-full px-6 pb-16 ${wide ? 'max-w-6xl' : 'max-w-md'}`}>{children}</main>
    </div>
  );
}
