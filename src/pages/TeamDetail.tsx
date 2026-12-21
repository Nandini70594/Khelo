import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Avatar, Badge, Button, Card, Field, Modal, Progress } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { navigate } from '../lib/router';
import type { Player } from '../data/types';

interface PlayerFormState {
  name: string;
  number: string;
  position: string;
  height: string;
  age: string;
  ppg: string;
  rpg: string;
  apg: string;
}

const emptyForm: PlayerFormState = { name: '', number: '', position: 'PG', height: '', age: '', ppg: '0', rpg: '0', apg: '0' };

export default function TeamDetail({ teamId }: { teamId: string }) {
  const { teams, players, addPlayer, updatePlayer, deletePlayer } = useLeague();
  const team = teams.find((t) => t.id === teamId);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; player?: Player } | null>(null);
  const [form, setForm] = useState<PlayerFormState>(emptyForm);
  const [error, setError] = useState('');

  const roster = useMemo(
    () =>
      players
        .filter((p) => p.teamId === teamId)
        .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || String(p.number).includes(query))
        .sort((a, b) => a.number - b.number),
    [players, teamId, query]
  );

  if (!team) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button variant="secondary" onClick={() => navigate('teams')}><ArrowLeft size={16} /> Back to teams</Button>
        <Card className="p-10 text-center text-sm text-charcoal-muted">This team no longer exists.</Card>
      </div>
    );
  }

  const tone = team.color === 'coral' ? 'coral' : 'steel';
  const games = team.wins + team.losses;
  const winPct = games > 0 ? Math.round((team.wins / games) * 100) : 0;
  const usedNumbers = new Set(players.filter((p) => p.teamId === teamId).map((p) => p.number));

  const openCreate = () => {
    setForm(emptyForm);
    setError('');
    setModal({ mode: 'create' });
  };

  const openEdit = (player: Player) => {
    setForm({
      name: player.name,
      number: String(player.number),
      position: player.position,
      height: player.height,
      age: String(player.age),
      ppg: String(player.ppg),
      rpg: String(player.rpg),
      apg: String(player.apg),
    });
    setError('');
    setModal({ mode: 'edit', player });
  };

  const submit = () => {
    if (!modal) return;
    const number = parseInt(form.number, 10);
    if (!form.name.trim() || Number.isNaN(number) || number < 0 || number > 99) {
      setError('Enter a name and a jersey number between 0 and 99.');
      return;
    }
    if (modal.mode === 'create' && usedNumbers.has(number)) {
      setError(`Number ${number} is already taken on this roster.`);
      return;
    }
    const numeric = (v: string) => parseFloat(v) || 0;
    const payload = {
      name: form.name.trim(),
      number,
      position: form.position as Player['position'],
      height: form.height.trim() || '—',
      age: parseInt(form.age, 10) || 0,
      ppg: numeric(form.ppg),
      rpg: numeric(form.rpg),
      apg: numeric(form.apg),
    };
    if (modal.mode === 'edit' && modal.player) updatePlayer(modal.player.id, payload);
    else addPlayer({ ...payload, teamId, dob: '2002-01-01', gender: 'Male', collegeIdNumber: `${team.short}-${payload.number}`, contact: '', weight: '85 kg' });
    setModal(null);
  };
  const confirmDelete = (player: Player) => {
    if (window.confirm(`Remove ${player.name} from the roster?`)) deletePlayer(player.id);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Button variant="ghost" onClick={() => navigate('teams')} className="px-2"><ArrowLeft size={16} /> All teams</Button>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-5">
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-bold ${tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
              {team.short}
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-charcoal">{team.name}</h1>
              <p className="mt-0.5 text-sm text-charcoal-muted">Coach {team.coach} · Est. {team.founded}</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-charcoal">{team.wins}–{team.losses}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-muted">Record</p>
            </div>
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-charcoal">{winPct}%</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-muted">Win rate</p>
            </div>
            <Badge tone={tone}>{tone === 'coral' ? 'Team A colors' : 'Team B colors'}</Badge>
          </div>
        </div>
        <div className="mt-5">
          <Progress value={winPct} tone={tone} />
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-charcoal">Roster · {roster.length} players</h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roster"
              className="w-56 rounded-xl border border-charcoal/15 bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
            />
          </div>
          <Button onClick={openCreate}><Plus size={16} /> Add player</Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="scrollbar-slim overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/8 text-xs uppercase tracking-wider text-charcoal-muted">
                <th className="px-6 py-4 font-semibold">No.</th>
                <th className="px-4 py-4 font-semibold">Player</th>
                <th className="px-4 py-4 font-semibold">Position</th>
                <th className="px-4 py-4 font-semibold">Height</th>
                <th className="px-4 py-4 font-semibold">PPG</th>
                <th className="px-4 py-4 font-semibold">RPG</th>
                <th className="px-4 py-4 font-semibold">APG</th>
                <th className="px-4 py-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/6">
              {roster.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => navigate(`player/${p.id}`)}
                  className="cursor-pointer transition-colors hover:bg-ivory/70"
                >
                  <td className="px-6 py-3.5">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg font-display text-xs font-bold ${tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
                      {p.number}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={p.name} tone={tone} />
                      <span className="font-semibold text-charcoal">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-charcoal-soft">{p.position}</td>
                  <td className="px-4 py-3.5 text-charcoal-soft">{p.height}</td>
                  <td className="px-4 py-3.5 font-display font-bold text-charcoal">{p.ppg.toFixed(1)}</td>
                  <td className="px-4 py-3.5 text-charcoal-soft">{p.rpg.toFixed(1)}</td>
                  <td className="px-4 py-3.5 text-charcoal-soft">{p.apg.toFixed(1)}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                        className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); confirmDelete(p); }}
                        className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${p.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {roster.length === 0 && <p className="p-10 text-center text-sm text-charcoal-muted">No players match your search.</p>}
      </Card>

      {modal && (
        <Modal title={modal.mode === 'create' ? 'Add player' : `Edit ${modal.player?.name}`} onClose={() => setModal(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid grid-cols-[80px_1fr] gap-4">
              <Field label="Number" type="number" value={form.number} onChange={(v) => setForm((f) => ({ ...f, number: v }))} placeholder="7" />
              <Field label="Full name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Jordan Reyes" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Position" value={form.position} onChange={(v) => setForm((f) => ({ ...f, position: v.toUpperCase().slice(0, 2) }))} />
              <Field label="Height" value={form.height} onChange={(v) => setForm((f) => ({ ...f, height: v }))} placeholder="1.95 m" />
              <Field label="Age" type="number" value={form.age} onChange={(v) => setForm((f) => ({ ...f, age: v }))} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="PPG" type="number" value={form.ppg} onChange={(v) => setForm((f) => ({ ...f, ppg: v }))} />
              <Field label="RPG" type="number" value={form.rpg} onChange={(v) => setForm((f) => ({ ...f, rpg: v }))} />
              <Field label="APG" type="number" value={form.apg} onChange={(v) => setForm((f) => ({ ...f, apg: v }))} />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit">{modal.mode === 'create' ? 'Add to roster' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
