import { ArrowLeft, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Badge, Button, Card, Field, Modal, StatCard } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { navigate } from '../lib/router';

export default function PlayerDetail({ playerId }: { playerId: string }) {
  const { players, teams, updatePlayer } = useLeague();
  const player = players.find((p) => p.id === playerId);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', number: '', height: '', age: '', ppg: '', rpg: '', apg: '' });
  const [error, setError] = useState('');

  if (!player) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button variant="secondary" onClick={() => navigate('players')}><ArrowLeft size={16} /> Back to players</Button>
        <Card className="p-10 text-center text-sm text-charcoal-muted">This player no longer exists.</Card>
      </div>
    );
  }

  const team = teams.find((t) => t.id === player.teamId);
  const tone = team?.color === 'steel' ? 'steel' : 'coral';

  const openEdit = () => {
    setForm({
      name: player.name,
      number: String(player.number),
      height: player.height,
      age: String(player.age),
      ppg: String(player.ppg),
      rpg: String(player.rpg),
      apg: String(player.apg),
    });
    setError('');
    setModal(true);
  };

  const submit = () => {
    const number = parseInt(form.number, 10);
    if (!form.name.trim() || Number.isNaN(number) || number < 0 || number > 99) {
      setError('Enter a name and a jersey number between 0 and 99.');
      return;
    }
    const numeric = (v: string) => parseFloat(v) || 0;
    updatePlayer(player.id, {
      name: form.name.trim(),
      number,
      height: form.height.trim() || '—',
      age: parseInt(form.age, 10) || 0,
      ppg: numeric(form.ppg),
      rpg: numeric(form.rpg),
      apg: numeric(form.apg),
    });
    setModal(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" onClick={() => (team ? navigate(`team/${team.id}`) : navigate('players'))} className="px-2">
        <ArrowLeft size={16} /> {team ? team.name : 'All players'}
      </Button>

      <Card className="p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl font-display text-2xl font-bold ${tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
              {player.number}
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-charcoal">{player.name}</h1>
              <p className="mt-0.5 text-sm text-charcoal-muted">
                #{player.number} · {player.position} · {team?.name ?? 'Free agent'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone={tone}>{player.height} · {player.age} yrs</Badge>
            <Button variant="secondary" onClick={openEdit}><Pencil size={15} /> Edit</Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Points per game" value={player.ppg.toFixed(1)} />
        <StatCard label="Rebounds per game" value={player.rpg.toFixed(1)} />
        <StatCard label="Assists per game" value={player.apg.toFixed(1)} />
      </div>

      <Card className="p-6">
        <h2 className="font-display text-base font-bold text-charcoal">About</h2>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <p className="text-charcoal-muted">Team <span className="font-semibold text-charcoal">{team?.name ?? '—'}</span></p>
          <p className="text-charcoal-muted">Jersey number <span className="font-semibold text-charcoal">#{player.number}</span></p>
          <p className="text-charcoal-muted">Position <span className="font-semibold text-charcoal">{player.position}</span></p>
          <p className="text-charcoal-muted">Height <span className="font-semibold text-charcoal">{player.height}</span></p>
          <p className="text-charcoal-muted">Age <span className="font-semibold text-charcoal">{player.age}</span></p>
          <p className="text-charcoal-muted">Season <span className="font-semibold text-charcoal">2026-27</span></p>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <Avatar name={player.name} tone={tone} />
          <p className="text-xs text-charcoal-muted">Profile and season averages are maintained by the league office.</p>
        </div>
      </Card>

      {modal && (
        <Modal title={`Edit ${player.name}`} onClose={() => setModal(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid grid-cols-[80px_1fr] gap-4">
              <Field label="Number" type="number" value={form.number} onChange={(v) => setForm((f) => ({ ...f, number: v }))} />
              <Field label="Full name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Height" value={form.height} onChange={(v) => setForm((f) => ({ ...f, height: v }))} />
              <Field label="Age" type="number" value={form.age} onChange={(v) => setForm((f) => ({ ...f, age: v }))} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="PPG" type="number" value={form.ppg} onChange={(v) => setForm((f) => ({ ...f, ppg: v }))} />
              <Field label="RPG" type="number" value={form.rpg} onChange={(v) => setForm((f) => ({ ...f, rpg: v }))} />
              <Field label="APG" type="number" value={form.apg} onChange={(v) => setForm((f) => ({ ...f, apg: v }))} />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
