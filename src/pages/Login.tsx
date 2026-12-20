import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { Button } from '../components/ui';
import { PublicShell } from '../components/layout/PublicShell';
import { navigate } from '../lib/router';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }
    navigate('dashboard');
  };

  return (
    <PublicShell>
      <div className="py-14">
        <h1 className="font-display text-3xl font-bold tracking-tight text-charcoal">Welcome back</h1>
        <p className="mt-2 text-sm text-charcoal-muted">Sign in to your Khelo Basketball league office.</p>
        <form
          className="mt-8 space-y-5 rounded-2xl bg-white p-7 shadow-card border border-charcoal/5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-charcoal-soft">
              <Mail size={14} /> Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@league.com"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-charcoal-soft">
              <Lock size={14} /> Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
          <Button type="submit" className="w-full py-3">Sign in</Button>
          <p className="text-center text-sm text-charcoal-muted">
            New to Khelo?{' '}
            <button onClick={() => navigate('register')} className="cursor-pointer font-semibold text-coral hover:underline">
              Create an account
            </button>
          </p>
        </form>
      </div>
    </PublicShell>
  );
}
