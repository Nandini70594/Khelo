import { useMemo, useState } from 'react';
import { CalendarPlus, Pencil, Play } from 'lucide-react';
import { Badge, Button, Card, Field, Modal, PageHeader, Select } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { resolveCompetitionRules } from '../lib/rules';
import { navigate } from '../lib/router';
import {
  NBA_DEFAULT_RULES,
  type Match,
  type MatchOfficials,
  type MatchPlayerSnapshot,
  type MatchStatus,
  type RuleSet,
  type TeamId,
} from '../data/types';

interface ScheduleForm {
  competitionId: string;
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  venue: string;
  status: MatchStatus;
  useCustomRules: boolean;
  quarterMinutes: number;
  breakMinutes: number;
  shotClockSeconds: number;
  playerFoulLimit: number;
  teamFoulBonusLimit: number;
  officials: MatchOfficials;
  startersA: string[];
  startersB: string[];
}

const toneFor = (status: MatchStatus): 'success' | 'warning' | 'neutral' => {
  if (status === 'Live') return 'success';
  if (status === 'Scheduled' || status === 'Ready' || status === 'Break') return 'warning';
  return 'neutral';
};

export default function Matches() {
  const { matches, teams, players, competitions, addMatch, updateMatch, setActiveMatchId } = useLeague();
  const [statusFilter, setStatusFilter] = useState('All matches');
  const [teamFilter, setTeamFilter] = useState('all');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; match?: Match } | null>(null);
  const [setupTab, setSetupTab] = useState<'basic' | 'rosters' | 'rules' | 'officials'>('basic');
  const [form, setForm] = useState<ScheduleForm | null>(null);
  const [error, setError] = useState('');

  const filtered = useMemo(
    () =>
      matches
        .filter((m) => {
          if (statusFilter === 'All matches') return true;
          if (statusFilter === 'Upcoming') return m.status === 'Scheduled' || m.status === 'Ready';
          if (statusFilter === 'Completed') return m.status === 'Completed' || m.status === 'Abandoned';
          return m.status === statusFilter;
        })
        .filter((m) => teamFilter === 'all' || m.home === teamFilter || m.away === teamFilter),
    [matches, statusFilter, teamFilter]
  );

  const openCreate = () => {
    const comp = competitions[0];
    const home = teams[0];
    const away = teams[1] ?? teams[0];
    const rules = resolveCompetitionRules(comp);
    const startersA = players.filter((p) => p.teamId === home?.id).slice(0, 5).map((p) => p.id);
    const startersB = players.filter((p) => p.teamId === away?.id).slice(0, 5).map((p) => p.id);

    setForm({
      competitionId: comp?.id ?? '',
      homeTeamId: home?.id ?? '',
      awayTeamId: away?.id ?? '',
      date: new Date().toISOString().slice(0, 10),
      time: '19:30',
      venue: comp?.location ?? '',
      status: 'Ready',
      useCustomRules: rules.standard === 'CUSTOM',
      quarterMinutes: Math.round(rules.quarterDurationSeconds / 60),
      breakMinutes: Math.round(rules.breakDurationSeconds / 60),
      shotClockSeconds: rules.shotClockSeconds,
      playerFoulLimit: rules.playerFoulLimit,
      teamFoulBonusLimit: rules.teamFoulBonusLimit,
      officials: { crewChief: '', umpire1: '', umpire2: '', scorer: '', timer: '', shotClockOperator: '' },
      startersA,
      startersB,
    });
    setSetupTab('basic');
    setError('');
    setModal({ mode: 'create' });
  };

  const openEdit = (m: Match) => {
    setForm({
      competitionId: m.competitionId,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      date: m.date,
      time: m.time,
      venue: m.venue,
      status: m.status,
      useCustomRules: m.rules.standard === 'CUSTOM',
      quarterMinutes: Math.round(m.rules.quarterDurationSeconds / 60),
      breakMinutes: Math.round(m.rules.breakDurationSeconds / 60),
      shotClockSeconds: m.rules.shotClockSeconds,
      playerFoulLimit: m.rules.playerFoulLimit,
      teamFoulBonusLimit: m.rules.teamFoulBonusLimit,
      officials: { ...m.officials },
      startersA: [...m.startingFive.a],
      startersB: [...m.startingFive.b],
    });
    setSetupTab('basic');
    setError('');
    setModal({ mode: 'edit', match: m });
  };

  const toggleStarter = (side: TeamId, playerId: string) => {
    if (!form) return;
    const key = side === 'a' ? 'startersA' : 'startersB';
    const current = form[key];
    if (current.includes(playerId)) {
      setForm({ ...form, [key]: current.filter((id) => id !== playerId) });
    } else if (current.length < 5) {
      setForm({ ...form, [key]: [...current, playerId] });
    }
  };

  const submit = () => {
    if (!modal || !form) return;
    if (form.homeTeamId === form.awayTeamId) {
      setError('A team cannot play itself. Pick two different teams.');
      return;
    }
    if (!form.date || !form.time || !form.venue.trim()) {
      setError('Date, time and venue are required.');
      return;
    }

    const comp = competitions.find((c) => c.id === form.competitionId);
    const home = teams.find((t) => t.id === form.homeTeamId);
    const away = teams.find((t) => t.id === form.awayTeamId);
    if (!home || !away) return;

    const rules: RuleSet = form.useCustomRules
      ? {
          ...NBA_DEFAULT_RULES,
          id: `custom-${Date.now()}`,
          name: `${comp?.name ?? 'Custom'} Rules`,
          standard: 'CUSTOM',
          isOfficialFibaDefault: false,
          quarterDurationSeconds: Math.max(1, form.quarterMinutes) * 60,
          breakDurationSeconds: Math.max(1, form.breakMinutes) * 60,
          shotClockSeconds: Math.max(10, form.shotClockSeconds),
          playerFoulLimit: Math.max(1, form.playerFoulLimit),
          teamFoulBonusLimit: Math.max(1, form.teamFoulBonusLimit),
        }
      : { ...NBA_DEFAULT_RULES };

    const buildRoster = (teamId: string, starters: string[]): MatchPlayerSnapshot[] =>
      players
        .filter((p) => p.teamId === teamId)
        .map((p) => ({
          playerId: p.id,
          name: p.name,
          number: p.number,
          position: p.position,
          collegeIdNumber: p.collegeIdNumber,
          isStarter: starters.includes(p.id),
        }));

    if (modal.mode === 'edit' && modal.match) {
      updateMatch(modal.match.id, {
        competitionId: form.competitionId,
        competition: comp?.name ?? modal.match.competition,
        homeTeamId: home.id,
        awayTeamId: away.id,
        home: home.name,
        away: away.name,
        date: form.date,
        time: form.time,
        venue: form.venue.trim(),
        status: form.status,
        rules,
        officials: form.officials,
        rosters: {
          a: buildRoster(home.id, form.startersA),
          b: buildRoster(away.id, form.startersB),
        },
        startingFive: {
          a: form.startersA,
          b: form.startersB,
        },
      });
    } else {
      addMatch({
        competitionId: form.competitionId,
        homeTeamId: home.id,
        awayTeamId: away.id,
        date: form.date,
        time: form.time,
        venue: form.venue.trim(),
        status: form.status,
        rules,
        officials: form.officials,
        rosters: {
          a: buildRoster(home.id, form.startersA),
          b: buildRoster(away.id, form.startersB),
        },
        startingFive: {
          a: form.startersA,
          b: form.startersB,
        },
      });
    }
    setModal(null);
  };

  const live = filtered.filter((m) => m.status === 'Live' || m.status === 'Break');
  const upcoming = filtered.filter((m) => m.status === 'Scheduled' || m.status === 'Ready');
  const completed = filtered.filter((m) => m.status === 'Completed' || m.status === 'Abandoned');
  const groups: [string, Match[]][] = [
    ['Live & in progress', live],
    ['Ready & scheduled', upcoming],
    ['Completed & archived', completed],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Matches"
        subtitle="Fixtures, match setup, live games and results"
        actions={<Button onClick={openCreate}><CalendarPlus size={16} /> Setup match</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-48">
          <Select
            label=""
            options={['All matches', 'Live', 'Break', 'Ready', 'Scheduled', 'Completed', 'Abandoned']}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal focus:border-coral focus:outline-none"
        >
          <option value="all">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.name}>{t.name}</option>
          ))}
        </select>
      </div>

      {groups.map(([label, matchesInGroup]) =>
        matchesInGroup.length > 0 && (
          <div key={label}>
            <h2 className="mb-3 font-display text-base font-bold text-charcoal">{label}</h2>
            <div className="space-y-3">
              {matchesInGroup.map((m) => (
                <Card
                  key={m.id}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-4 p-5 transition-shadow hover:shadow-lift"
                  onClick={() => navigate(`match/${m.id}`)}
                >
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-charcoal hover:text-coral">{m.home}</span>
                    <span className="rounded-lg bg-ivory px-3 py-1.5 font-display font-bold text-charcoal">
                      {m.status === 'Scheduled' ? 'vs' : `${m.homeScore} – ${m.awayScore}`}
                    </span>
                    <span className="font-semibold text-charcoal hover:text-coral">{m.away}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-charcoal-muted">
                    <span className="hidden sm:inline">{m.competition}</span>
                    <span>{m.venue}</span>
                    <span>{new Date(m.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {m.time}</span>
                    <Badge tone={toneFor(m.status)}>{m.status}</Badge>
                    {(m.status === 'Ready' || m.status === 'Live' || m.status === 'Break' || m.status === 'Scheduled') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMatchId(m.id);
                          navigate('main-match');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-coral/10 px-2.5 py-1.5 text-xs font-bold text-coral hover:bg-coral/20"
                        title="Open in Live Match"
                      >
                        <Play size={13} /> Score
                      </button>
                    )}
                    {m.status !== 'Completed' && m.status !== 'Abandoned' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); openEdit(m); }}
                        className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
                        aria-label={`Edit ${m.home} vs ${m.away}`}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )
      )}

      {filtered.length === 0 && (
        <Card className="p-10 text-center text-sm text-charcoal-muted">No matches match your filters.</Card>
      )}

      {modal && form && (
        <Modal title={modal.mode === 'create' ? 'Match Setup' : 'Edit Match Setup'} onClose={() => setModal(null)}>
          <div className="mb-4 flex gap-2 border-b border-charcoal/10 pb-2">
            {(['basic', 'rosters', 'rules', 'officials'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSetupTab(tab)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                  setupTab === tab ? 'bg-charcoal text-white' : 'text-charcoal-muted hover:bg-charcoal/5'
                }`}
              >
                {tab === 'basic' ? 'Teams & Venue' : tab === 'rosters' ? 'Starting Five' : tab === 'rules' ? 'Rules (NBA)' : 'Officials'}
              </button>
            ))}
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {setupTab === 'basic' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Competition</label>
                  <select
                    value={form.competitionId}
                    onChange={(e) => setForm({ ...form, competitionId: e.target.value })}
                    className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal"
                  >
                    {competitions.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.season})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Home Team</label>
                    <select
                      value={form.homeTeamId}
                      onChange={(e) => {
                        const tid = e.target.value;
                        setForm({
                          ...form,
                          homeTeamId: tid,
                          startersA: players.filter((p) => p.teamId === tid).slice(0, 5).map((p) => p.id),
                        });
                      }}
                      className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal"
                    >
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Away Team</label>
                    <select
                      value={form.awayTeamId}
                      onChange={(e) => {
                        const tid = e.target.value;
                        setForm({
                          ...form,
                          awayTeamId: tid,
                          startersB: players.filter((p) => p.teamId === tid).slice(0, 5).map((p) => p.id),
                        });
                      }}
                      className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal"
                    >
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Date" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} />
                  <Field label="Tip-off time" type="time" value={form.time} onChange={(v) => setForm({ ...form, time: v })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Venue" value={form.venue} onChange={(v) => setForm({ ...form, venue: v })} placeholder="Metro Arena" />
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Match State</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as MatchStatus })}
                      className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal"
                    >
                      {(['Scheduled', 'Ready', 'Live', 'Break', 'Completed', 'Abandoned'] as MatchStatus[]).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {setupTab === 'rosters' && (
              <div className="grid grid-cols-2 gap-4">
                {(['a', 'b'] as const).map((side) => {
                  const tid = side === 'a' ? form.homeTeamId : form.awayTeamId;
                  const team = teams.find((t) => t.id === tid);
                  const starters = side === 'a' ? form.startersA : form.startersB;
                  const roster = players.filter((p) => p.teamId === tid);
                  return (
                    <div key={side} className="rounded-xl border border-charcoal/10 p-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal">
                        {team?.name ?? 'Team'} ({starters.length}/5 starters)
                      </p>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto">
                        {roster.map((p) => {
                          const checked = starters.includes(p.id);
                          return (
                            <label key={p.id} className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-ivory">
                              <span>#{p.number} {p.name} ({p.position})</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleStarter(side, p.id)}
                                className="accent-coral"
                              />
                            </label>
                          );
                        })}
                        {roster.length === 0 && <p className="text-xs text-charcoal-muted">No players on roster.</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {setupTab === 'rules' && (
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.useCustomRules}
                    onChange={(e) => setForm({ ...form, useCustomRules: e.target.checked })}
                    className="accent-coral"
                  />
                  Override Official NBA Rules for this match
                </label>
                {!form.useCustomRules ? (
                  <div className="rounded-xl bg-ivory p-4 text-xs text-charcoal-muted">
                    <p className="font-bold text-charcoal">Official NBA Default Active</p>
                    <p className="mt-1">4 × 10 min quarters · 2 min break · 24s shot clock · 5 player foul limit · 4 team foul bonus</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Quarter (min)" type="number" value={String(form.quarterMinutes)} onChange={(v) => setForm({ ...form, quarterMinutes: Number(v) || 10 })} />
                    <Field label="Break (min)" type="number" value={String(form.breakMinutes)} onChange={(v) => setForm({ ...form, breakMinutes: Number(v) || 2 })} />
                    <Field label="Shot clock (sec)" type="number" value={String(form.shotClockSeconds)} onChange={(v) => setForm({ ...form, shotClockSeconds: Number(v) || 24 })} />
                    <Field label="Player foul limit" type="number" value={String(form.playerFoulLimit)} onChange={(v) => setForm({ ...form, playerFoulLimit: Number(v) || 5 })} />
                    <Field label="Team foul bonus" type="number" value={String(form.teamFoulBonusLimit)} onChange={(v) => setForm({ ...form, teamFoulBonusLimit: Number(v) || 4 })} />
                  </div>
                )}
              </div>
            )}

            {setupTab === 'officials' && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Crew Chief" value={form.officials.crewChief} onChange={(v) => setForm({ ...form, officials: { ...form.officials, crewChief: v } })} />
                <Field label="Umpire 1" value={form.officials.umpire1} onChange={(v) => setForm({ ...form, officials: { ...form.officials, umpire1: v } })} />
                <Field label="Umpire 2" value={form.officials.umpire2} onChange={(v) => setForm({ ...form, officials: { ...form.officials, umpire2: v } })} />
                <Field label="Scorer" value={form.officials.scorer} onChange={(v) => setForm({ ...form, officials: { ...form.officials, scorer: v } })} />
                <Field label="Timer" value={form.officials.timer} onChange={(v) => setForm({ ...form, officials: { ...form.officials, timer: v } })} />
                <Field label="Shot Clock Op." value={form.officials.shotClockOperator} onChange={(v) => setForm({ ...form, officials: { ...form.officials, shotClockOperator: v } })} />
              </div>
            )}

            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit">{modal.mode === 'create' ? 'Create match' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
