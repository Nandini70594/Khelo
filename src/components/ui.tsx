import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`rounded-2xl bg-white shadow-card border border-charcoal/5 ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-charcoal">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-charcoal-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

type BadgeTone = 'neutral' | 'coral' | 'steel' | 'success' | 'warning';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-charcoal/5 text-charcoal-soft',
  coral: 'bg-coral-soft text-coral-dark',
  steel: 'bg-steel-soft text-steel-dark',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'steel';

export function Button({
  variant = 'primary',
  className = '',
  onClick,
  type = 'button',
  children,
}: {
  variant?: ButtonVariant;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  children: ReactNode;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-coral text-white hover:bg-coral-dark shadow-sm',
    steel: 'bg-steel text-white hover:bg-steel-dark shadow-sm',
    secondary: 'bg-white text-charcoal border border-charcoal/15 hover:border-charcoal/30 hover:bg-charcoal/[0.03]',
    ghost: 'text-charcoal-soft hover:bg-charcoal/5',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function StatCard({ label, value, delta, icon }: { label: string; value: string; delta?: string; icon?: ReactNode }) {
  return (
    <Card className="p-5 transition-shadow duration-200 hover:shadow-lift">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">{label}</p>
        {icon && <span className="text-charcoal-muted/60">{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p className="font-display text-3xl font-bold text-charcoal">{value}</p>
        {delta && <span className="text-xs font-semibold text-emerald-600">{delta}</span>}
      </div>
    </Card>
  );
}

export function Progress({ value, tone = 'coral' }: { value: number; tone?: 'coral' | 'steel' }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-charcoal/8">
      <div
        className={`h-full rounded-full transition-all duration-500 ${tone === 'coral' ? 'bg-coral' : 'bg-steel'}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Avatar({ name, tone = 'coral' }: { name: string; tone?: 'coral' | 'steel' }) {
  const initials = name.split(' ').map((n) => n[0]).slice(0, 2).join('');
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'
      }`}
    >
      {initials}
    </span>
  );
}

export function Field({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  value?: string | number;
  onChange?: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
      />
    </label>
  );
}

export function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">{label}</span>
      <select
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="w-full cursor-pointer rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm" onClick={onClose} />
      <div className="scrollbar-slim relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-charcoal/5 bg-white p-6 shadow-lift">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">{title}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 text-charcoal-muted transition-colors hover:bg-charcoal/5 hover:text-charcoal"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
