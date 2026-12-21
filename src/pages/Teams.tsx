import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Field, Modal, PageHeader, Progress, Select } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { navigate } from '../lib/router';
import type { Team } from '../data/types';

interface TeamFormState {
  name: string;
  short: string;
  collegeOrAcademy: string;
  coach: string;
  coachContact: string;
  contactEmail: string;
  contactPhone: string;
  color: 'coral' | 'steel';
  wins: string;
  losses: string;
}

const emptyForm: TeamFormState = {
  name: '',
  short: '',
  collegeOrAcademy: '',
  coach: '',
  coachContact: '',
  contactEmail: '',
  contactPhone: '',
  color: 'coral',
  wins: '0',
  losses: '0',
};

export default function Teams() {
  const { teams, players, addTeam, updateTeam, deleteTeam } = useLeague();
  const [query, setQuery] = useState('');
  const [colorFilter, setColorFilter] = useState('All colors');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; team?: Team } | null>(null);
  const [form, setForm] = useState<TeamFormState>(emptyForm);
  const [error, setError] = useState('');

  const filtered = useMemo(
    () =>
      teams.filter(
        (t) =>
          (t.name.toLowerCase().includes(query.toLowerCase()) || t.short.toLowerCase().includes(query.toLowerCase())) &&
          (colorFilter === 'All colors' ||
            (colorFilter === 'Team A colors' && t.color === 'coral') ||
            (colorFilter === 'Team B colors' && t.color === 'steel'))
      ),
    [teams, query, colorFilter]
  );

  const openCreate = () => {
    setForm(emptyForm);
    setError('');
    setModal({ mode: 'create' });
  };

  const openEdit = (team: Team) => {
    setForm({
      name: team.name,
      short: team.short,
      collegeOrAcademy: team.collegeOrAcademy ?? '',
      coach: team.coach,
      coachContact: team.coachContact ?? '',
      contactEmail: team.contactEmail ?? '',
      contactPhone: team.contactPhone ?? '',
      color: team.color,
      wins: String(team.wins),
      losses: String(team.losses),
    });
    setError('');
    setModal({ mode: 'edit', team });
  };

  const submit = () => {
    if (!form.name.trim() || !form.short.trim() || !form.coach.trim()) {
      setError('Name, abbreviation and coach are required.');
      return;
    }
    const numeric = (v: string) => Math.max(0, parseInt(v, 10) || 0);
    const payload = {
      name: form.name.trim(),
      short: form.short.trim().toUpperCase().slice(0, 4),
      collegeOrAcademy: form.collegeOrAcademy.trim(),
      coach: form.coach.trim(),
      coachContact: form.coachContact.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      color: form.color,
      wins: numeric(form.wins),
      losses: numeric(form.losses),
    };
    if (modal?.mode === 'edit' && modal.team) updateTeam(modal.team.id, payload);
    else addTeam({ ...payload, pointsFor: 0, pointsAgainst: 0, founded: new Date().getFullYear() });
    setModal(null);
  };

  const confirmDelete = (team: Team) => {
    if (window.confirm(`Delete ${team.name}? Their roster will also be removed.`)) deleteTeam(team.id);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Teams"
        subtitle={`${teams.length} franchises competing in the 2026-27 season`}
        actions={<Button onClick={openCreate}><Plus size={16} /> Add team</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teams"
            className="w-full rounded-xl border border-charcoal/15 bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
          />
        </div>
        <div className="w-48">
          <Select
            label=""
            options={['All colors', 'Team A colors', 'Team B colors']}
            value={colorFilter}
            onChange={setColorFilter}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t) => {
          const games = t.wins + t.losses;
          const winPct = games > 0 ? Math.round((t.wins / games) * 100) : 0;
          const tone = t.color === 'coral' ? 'coral' : 'steel';
          const rosterSize = players.filter((p) => p.teamId === t.id).length;
          return (
            <Card key={t.id} className="p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-start justify-between">
                <button onClick={() => navigate(`team/${t.id}`)} className="cursor-pointer">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl font-display text-sm font-bold ${tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
                    {t.short}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(t)} className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal" aria-label={`Edit ${t.name}`}>
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => confirmDelete(t)} className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${t.name}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <button onClick={() => navigate(`team/${t.id}`)} className="mt-4 cursor-pointer text-left">
                <h2 className="font-display text-lg font-bold text-charcoal hover:text-coral">{t.name}</h2>
              </button>
              <p className="mt-0.5 text-sm text-charcoal-muted">Coach {t.coach} · {rosterSize} players</p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[[t.wins, 'Wins'], [t.losses, 'Losses'], [games > 0 ? Math.round((t.pointsFor - t.pointsAgainst) / games) : 0, 'Diff']].map(([v, l]) => (
                  <div key={l as string} className="rounded-xl bg-ivory py-2.5">
                    <p className="font-display text-lg font-bold text-charcoal">{v}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-muted">{l}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <Progress value={winPct} tone={tone} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Badge tone={tone}>{winPct}% win rate</Badge>
                <button onClick={() => navigate(`team/${t.id}`)} className="cursor-pointer text-sm font-semibold text-coral hover:underline">
                  View roster
                </button>
              </div>
            </Card>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <Card className="p-10 text-center text-sm text-charcoal-muted">No teams match your search.</Card>
      )}

      {modal && (
        <Modal title={modal.mode === 'create' ? 'Add team' : `Edit ${modal.team?.name}`} onClose={() => setModal(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Field label="Team name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Metro Titans" />
            <Field label="College / Academy" value={form.collegeOrAcademy} onChange={(v) => setForm((f) => ({ ...f, collegeOrAcademy: v }))} placeholder="Metro Institute of Technology" />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Abbreviation" value={form.short} onChange={(v) => setForm((f) => ({ ...f, short: v }))} placeholder="MET" />
              <Field label="Coach" value={form.coach} onChange={(v) => setForm((f) => ({ ...f, coach: v }))} placeholder="Daniel Okafor" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Coach contact" value={form.coachContact} onChange={(v) => setForm((f) => ({ ...f, coachContact: v }))} placeholder="+91 98201 11201" />
              <Field label="Team email" value={form.contactEmail} onChange={(v) => setForm((f) => ({ ...f, contactEmail: v }))} placeholder="team@college.edu" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Wins" type="number" value={form.wins} onChange={(v) => setForm((f) => ({ ...f, wins: v }))} />
              <Field label="Losses" type="number" value={form.losses} onChange={(v) => setForm((f) => ({ ...f, losses: v }))} />
            </div>
            <Select
              label="Team color"
              options={['Team A colors', 'Team B colors']}
              value={form.color === 'coral' ? 'Team A colors' : 'Team B colors'}
              onChange={(v) => setForm((f) => ({ ...f, color: v === 'Team A colors' ? 'coral' : 'steel' }))}
            />
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit">{modal.mode === 'create' ? 'Create team' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
