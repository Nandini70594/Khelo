import { useMemo, useState } from 'react';
import { CalendarPlus, Pencil } from 'lucide-react';
import { Badge, Button, Card, Field, Modal, PageHeader, Select } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { navigate } from '../lib/router';
import type { Match } from '../data/types';

interface ScheduleForm {
  home: string;
  away: string;
  date: string;
  time: string;
  venue: string;
  competition: string;
}

const toneFor = (status: string): 'success' | 'warning' | 'neutral' =>
  status === 'Live' ? 'success' : status === 'Scheduled' ? 'warning' : 'neutral';

export default function Matches() {
  const { matches, teams, competitions, addMatch, updateMatch } = useLeague();
  const liveGame = useLiveGameSession();
  const [statusFilter, setStatusFilter] = useState('All matches');
  const [teamFilter, setTeamFilter] = useState('all');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; match?: Match } | null>(null);
  const [form, setForm] = useState<ScheduleForm>({ home: '', away: '', date: '', time: '', venue: '', competition: '' });
  const [error, setError] = useState('');

  const teamNames = teams.map((t) => t.name);
  const competitionNames = competitions.map((c) => c.name);

  const filtered = useMemo(
    () =>
      matches
        .filter((m) => statusFilter === 'All matches' || (statusFilter === 'Upcoming' ? m.status === 'Scheduled' : statusFilter === 'Completed' ? m.status === 'Final' : m.status === 'Live'))
        .filter((m) => teamFilter === 'all' || m.home === teamFilter || m.away === teamFilter),
    [matches, statusFilter, teamFilter]
  );

  const openCreate = () => {
    setForm({
      home: teamNames[0] ?? '',
      away: teamNames[1] ?? '',
      date: '2026-12-27',
      time: '19:30',
      venue: '',
      competition: competitionNames[0] ?? '',
    });
    setError('');
    setModal({ mode: 'create' });
  };

  const openEdit = (m: Match) => {
    setForm({ home: m.home, away: m.away, date: m.date, time: m.time, venue: m.venue, competition: m.competition });
    setError('');
    setModal({ mode: 'edit', match: m });
  };

  const submit = () => {
    if (!modal) return;
    if (form.home === form.away) {
      setError('A team cannot play itself. Pick two different teams.');
      return;
    }
    if (!form.date || !form.time || !form.venue.trim()) {
      setError('Date, time and venue are required.');
      return;
    }
    if (modal.mode === 'edit' && modal.match) {
      updateMatch(modal.match.id, { ...form, venue: form.venue.trim() });
    } else {
      addMatch({ ...form, venue: form.venue.trim() });
      setStatusFilter('Upcoming');
      setTeamFilter('all');
    }
    setModal(null);
  };

  const live = filtered.filter((m) => m.status === 'Live');
  const upcoming = filtered.filter((m) => m.status === 'Scheduled');
  const final = filtered.filter((m) => m.status === 'Final');
  const groups: [string, Match[]][] = [
    ['Live & recent', [...live, ...final].slice(0, 6)],
    ['Upcoming', upcoming],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Matches"
        subtitle="Fixtures, results and live games"
        actions={<Button onClick={openCreate}><CalendarPlus size={16} /> Schedule match</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-44">
          <Select label="" options={['All matches', 'Live', 'Upcoming', 'Completed']} value={statusFilter} onChange={setStatusFilter} />
        </div>
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal focus:border-coral focus:outline-none"
        >
          <option value="all">All teams</option>
          {teamNames.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>

      {groups.map(([label, matchesInGroup]) => (
        matchesInGroup.length > 0 && (
          <div key={label}>
            <h2 className="mb-3 font-display text-base font-bold text-charcoal">{label}</h2>
            <div className="space-y-3">
              {matchesInGroup.map((m) => {
                const displayMatch = m.id === liveGame.match.id
                  ? {
                      ...m,
                      homeScore: liveGame.state.teams.a.score,
                      awayScore: liveGame.state.teams.b.score,
                      quarter: liveGame.state.quarter,
                    }
                  : m;
                return (
                <Card
                  key={m.id}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-4 p-5 transition-shadow hover:shadow-lift"
                  onClick={() => navigate(`match/${m.id}`)}
                >
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-charcoal hover:text-coral">{displayMatch.home}</span>
                    <span className="rounded-lg bg-ivory px-3 py-1.5 font-display font-bold text-charcoal">
                      {m.status === 'Scheduled' ? 'vs' : `${displayMatch.homeScore} – ${displayMatch.awayScore}`}
                    </span>
                    <span className="font-semibold text-charcoal hover:text-coral">{displayMatch.away}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-charcoal-muted">
                    <span>{m.venue}</span>
                    <span>{new Date(m.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {m.time}</span>
                    <Badge tone={toneFor(m.status)}>{m.status === 'Scheduled' ? 'Scheduled' : m.status}</Badge>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEdit(m); }}
                      className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
                      aria-label={`Edit ${m.home} vs ${m.away}`}
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                </Card>
                );
              })}
            </div>
          </div>
        )
      ))}
      {filtered.length === 0 && (
        <Card className="p-10 text-center text-sm text-charcoal-muted">No matches match your filters.</Card>
      )}

      {modal && (
        <Modal title={modal.mode === 'create' ? 'Schedule match' : 'Edit match'} onClose={() => setModal(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <Select label="Home team" options={teamNames} value={form.home} onChange={(v) => setForm((f) => ({ ...f, home: v }))} />
              <Select label="Away team" options={teamNames} value={form.away} onChange={(v) => setForm((f) => ({ ...f, away: v }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date" type="date" value={form.date} onChange={(v) => setForm((f) => ({ ...f, date: v }))} />
              <Field label="Tip-off time" type="time" value={form.time} onChange={(v) => setForm((f) => ({ ...f, time: v }))} />
            </div>
            <Field label="Venue" value={form.venue} onChange={(v) => setForm((f) => ({ ...f, venue: v }))} placeholder="Metro Arena" />
            <Select label="Competition" options={competitionNames} value={form.competition} onChange={(v) => setForm((f) => ({ ...f, competition: v }))} />
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit">{modal.mode === 'create' ? 'Schedule' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
