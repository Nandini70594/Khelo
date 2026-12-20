import { useState } from 'react';
import { Button, Select } from '../components/ui';
import { PublicShell } from '../components/layout/PublicShell';
import { navigate } from '../lib/router';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', role: '', password: '' });
  const [error, setError] = useState('');

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    if (!form.name.trim() || !form.email.includes('@') || form.password.length < 6) {
      setError('Please fill in your name, a valid email and a password of at least 6 characters.');
      return;
    }
    navigate('dashboard');
  };

  return (
    <PublicShell>
      <div className="py-12">
        <h1 className="font-display text-3xl font-bold tracking-tight text-charcoal">Create your account</h1>
        <p className="mt-2 text-sm text-charcoal-muted">Set up your league office in under a minute.</p>
        <form
          className="mt-8 space-y-5 rounded-2xl bg-white p-7 shadow-card border border-charcoal/5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Full name</span>
            <input
              value={form.name}
              onChange={(e) => set('name')(e.target.value)}
              placeholder="Ava Kim"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email')(e.target.value)}
              placeholder="you@league.com"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          <Select label="League role" options={['Commissioner', 'Scorekeeper', 'Coach', 'Statistician']} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => set('password')(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
          <Button type="submit" className="w-full py-3">Create account</Button>
          <p className="text-center text-sm text-charcoal-muted">
            Already registered?{' '}
            <button onClick={() => navigate('login')} className="cursor-pointer font-semibold text-coral hover:underline">
              Sign in
            </button>
          </p>
        </form>
      </div>
    </PublicShell>
  );
}
