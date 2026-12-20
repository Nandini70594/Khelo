import { useMemo, useState } from 'react';
import { MapPin, Pencil, Plus, Search, Users } from 'lucide-react';
import { Badge, Button, Card, Field, Modal, PageHeader, Select } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import type { Competition } from '../data/types';

interface CompetitionForm {
  name: string;
  season: string;
  teams: string;
  location: string;
  status: string;
}

const toneFor = (status: string): 'success' | 'warning' | 'neutral' =>
  status === 'Live' ? 'success' : status === 'Upcoming' ? 'warning' : 'neutral';

export default function Competitions() {
  const { competitions, addCompetition, updateCompetition } = useLeague();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; competition?: Competition } | null>(null);
  const [form, setForm] = useState<CompetitionForm>({ name: '', season: '2026-27', teams: '6', location: '', status: 'Upcoming' });
  const [error, setError] = useState('');

  const filtered = useMemo(
    () =>
      competitions
        .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
        .filter((c) => statusFilter === 'All statuses' || c.status === statusFilter),
    [competitions, query, statusFilter]
  );

  const openCreate = () => {
    setForm({ name: '', season: '2026-27', teams: '6', location: '', status: 'Upcoming' });
    setError('');
    setModal({ mode: 'create' });
  };

  const openEdit = (c: Competition) => {
    setForm({ name: c.name, season: c.season, teams: String(c.teams), location: c.location, status: c.status });
    setError('');
    setModal({ mode: 'edit', competition: c });
  };

  const submit = () => {
    if (!modal) return;
    if (!form.name.trim() || !form.location.trim()) {
      setError('Competition name and location are required.');
      return;
    }
    const teamCount = Math.max(2, parseInt(form.teams, 10) || 2);
    const status = form.status as Competition['status'];
    if (modal.mode === 'edit' && modal.competition) {
      updateCompetition(modal.competition.id, { name: form.name.trim(), season: form.season.trim(), teams: teamCount, location: form.location.trim(), status });
    } else {
      addCompetition({ name: form.name.trim(), season: form.season.trim(), teams: teamCount, location: form.location.trim(), status });
    }
    setModal(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Competitions"
        subtitle="Leagues, cups and showcases across every season"
        actions={<Button onClick={openCreate}><Plus size={16} /> New competition</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search competitions"
            className="w-full rounded-xl border border-charcoal/15 bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
          />
        </div>
        <div className="w-48">
          <Select label="" options={['All statuses', 'Live', 'Upcoming', 'Completed']} value={statusFilter} onChange={setStatusFilter} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {filtered.map((c) => (
          <Card key={c.id} className="p-6 transition-shadow duration-200 hover:shadow-lift">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-charcoal">{c.name}</h2>
                <p className="mt-1 text-sm text-charcoal-muted">Season {c.season}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(c)} className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal" aria-label={`Edit ${c.name}`}>
                  <Pencil size={15} />
                </button>
                <Badge tone={toneFor(c.status)}>{c.status}</Badge>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-6 text-sm text-charcoal-soft">
              <span className="flex items-center gap-1.5"><Users size={15} className="text-charcoal-muted" /> {c.teams} teams</span>
              <span className="flex items-center gap-1.5"><MapPin size={15} className="text-charcoal-muted" /> {c.location}</span>
            </div>
          </Card>
        ))}
      </div>
      {filtered.length === 0 && (
        <Card className="p-10 text-center text-sm text-charcoal-muted">No competitions match your search.</Card>
      )}

      {modal && (
        <Modal title={modal.mode === 'create' ? 'New competition' : `Edit ${modal.competition?.name}`} onClose={() => setModal(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Field label="Competition name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="National Cup" />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Season" value={form.season} onChange={(v) => setForm((f) => ({ ...f, season: v }))} placeholder="2026-27" />
              <Field label="Number of teams" type="number" value={form.teams} onChange={(v) => setForm((f) => ({ ...f, teams: v }))} />
            </div>
            <Field label="Location" value={form.location} onChange={(v) => setForm((f) => ({ ...f, location: v }))} placeholder="Central Complex" />
            <Select label="Status" options={['Upcoming', 'Live', 'Completed']} value={form.status} onChange={(v) => setForm((f) => ({ ...f, status: v }))} />
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit">{modal.mode === 'create' ? 'Create competition' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
