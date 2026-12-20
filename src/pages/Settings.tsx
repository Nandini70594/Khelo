import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button, Card, PageHeader, Select } from '../components/ui';

function Toggle({ label, description, defaultOn = false }: { label: string; description: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-center justify-between py-4">
      <div>
        <p className="text-sm font-semibold text-charcoal">{label}</p>
        <p className="mt-0.5 text-sm text-charcoal-muted">{description}</p>
      </div>
      <button
        onClick={() => setOn(!on)}
        className={`relative h-6 w-11 cursor-pointer shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-coral' : 'bg-charcoal/20'}`}
        aria-label={label}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

export default function Settings() {
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" subtitle="League profile and scoring preferences" />

      <Card className="p-6">
        <h2 className="font-display text-base font-bold text-charcoal">League profile</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">League name</span>
            <input
              defaultValue="Khelo Basketball League"
              className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </label>
          <Select label="Season format" options={['30 matchdays', 'Double round robin', 'Split season']} />
        </div>
      </Card>

      <Card className="px-6 py-2">
        <h2 className="font-display text-base font-bold text-charcoal pt-4">Scoring preferences</h2>
        <div className="divide-y divide-charcoal/6">
          <Toggle label="Live scoreboard" description="Show live scores on the public home page." defaultOn />
          <Toggle label="Foul tracking" description="Record personal fouls per player on the scoresheet." defaultOn />
          <Toggle label="Auto quarter clock" description="Advance quarter markers automatically at buzzer." />
        </div>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={save} className="px-6">Save changes</Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
            <Check size={16} /> Settings saved
          </span>
        )}
      </div>
    </div>
  );
}
