import { useState } from 'react';
import { Pencil, RotateCcw } from 'lucide-react';
import { Avatar, Badge, Button, Card, Modal, PageHeader } from '../components/ui';
import { historySeasons } from '../data/mockData';
import { useLeague } from '../lib/leagueStore';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { navigate } from '../lib/router';
import { foulTypes, periodLabel, violationTypes } from '../lib/useLiveGame';
import type { DisciplineEvent, FoulAttribution, FoulType, MatchEvent, ShotEvent, TeamId, ViolationType } from '../lib/useLiveGame';

interface EditDraft {
  teamId: TeamId;
  playerId: string;
  assistById: string;
  type: string;
  points: string;
  made: string;
  quarter: string;
  clock: string;
  possessionAfter: TeamId;
  attribution: FoulAttribution | '';
}

function eventLabel(event: MatchEvent): string {
  if (event.kind === 'shot') return `${event.made ? 'Made' : 'Missed'} ${event.points}PT`;
  if (event.kind === 'foul' || event.kind === 'violation') {
    const attribution = event.attribution ? ` (${event.attribution === 'coach' ? 'Coach' : 'Bench'})` : '';
    return `${event.type} ${event.kind}${attribution}`;
  }
  if (event.kind === 'stat') return event.statKind === 'reb' ? 'Rebound' : event.statKind === 'stl' ? 'Steal' : event.statKind === 'blk' ? 'Block' : 'Turnover';
  if (event.kind === 'timeout') return 'Timeout';
  if (event.kind === 'substitution') return 'Substitution';
  return 'Possession change';
}

export default function History() {
  const { players } = useLeague();
  const game = useLiveGameSession();
  const { state, match, teams, rosters } = game;
  const [editing, setEditing] = useState<MatchEvent | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [error, setError] = useState('');

  const beginEdit = (event: MatchEvent) => {
    setEditing(event);
    setDraft({
      teamId: event.teamId,
      playerId: 'playerId' in event ? event.playerId ?? '' : '',
      assistById: event.kind === 'shot' ? event.assistById ?? '' : '',
      type: event.kind === 'foul' || event.kind === 'violation' ? event.type : '',
      points: event.kind === 'shot' ? String(event.points) : '2',
      made: event.kind === 'shot' ? String(event.made) : 'true',
      quarter: String(event.quarter),
      clock: event.clock,
      possessionAfter: event.possessionAfter,
      attribution: event.kind === 'foul' ? event.attribution ?? '' : '',
    });
    setError('');
  };

  const saveEdit = () => {
    if (!editing || !draft) return;
    const player = rosters[draft.teamId].find((item) => item.id === draft.playerId);
    const period = Number(draft.quarter);
    if (!period || period < 1 || !draft.clock.trim()) {
      setError('Enter a valid period and game clock.');
      return;
    }

    if (editing.kind === 'shot') {
      if (!player) {
        setError('Select the player who took the shot.');
        return;
      }
      const assist = rosters[draft.teamId].find((item) => item.id === draft.assistById);
      const updated: ShotEvent = {
        ...editing,
        teamId: draft.teamId,
        playerId: player.id,
        playerName: player.name,
        assistById: assist?.id,
        assistName: assist?.name,
        points: Number(draft.points) as ShotEvent['points'],
        made: draft.made === 'true',
        quarter: period,
        clock: draft.clock.trim(),
        possessionAfter: draft.possessionAfter,
      };
      game.editEvent(updated);
    } else if (editing.kind === 'foul' || editing.kind === 'violation') {
      const coachBenchTechnical = editing.kind === 'foul' && draft.type === 'Coach/Bench technical';
      if (editing.kind === 'foul' && !coachBenchTechnical && !player) {
        setError('Select the player charged with the foul.');
        return;
      }
      if (coachBenchTechnical && !draft.attribution) {
        setError('Select whether the technical is charged to the coach or bench.');
        return;
      }
      const updated: DisciplineEvent = {
        ...editing,
        teamId: draft.teamId,
        playerId: coachBenchTechnical ? undefined : player?.id,
        playerName: coachBenchTechnical ? undefined : player?.name,
        attribution: coachBenchTechnical ? draft.attribution || undefined : undefined,
        type: draft.type as FoulType | ViolationType,
        quarter: period,
        clock: draft.clock.trim(),
        possessionAfter: draft.possessionAfter,
      };
      game.editEvent(updated);
    }
    setEditing(null);
    setDraft(null);
    setError('');
  };

  const cancelEdit = () => {
    setEditing(null);
    setDraft(null);
    setError('');
  };

  const editable = editing?.kind === 'shot' || editing?.kind === 'foul' || editing?.kind === 'violation';
  const periods = Array.from({ length: Math.max(4, state.quarter, ...state.events.map((event) => event.quarter)) }, (_, index) => index + 1);
  const inputClass = 'w-full rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm text-charcoal focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="History" subtitle="Live match record, player box score and past champions" />

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">{match.competition} · {match.venue}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-charcoal">{teams.a.name} vs {teams.b.name}</h2>
            <p className="mt-1 text-sm text-charcoal-muted">
              {new Date(`${match.date}T${match.time}`).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              {' · '}{periodLabel(state.quarter)} · {match.status}
            </p>
          </div>
          <div className="text-right">
            <Badge tone={match.status === 'Live' ? 'success' : 'neutral'}>{match.status}</Badge>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-charcoal">{state.teams.a.score} – {state.teams.b.score}</p>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-charcoal/8 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-charcoal">Match events</h2>
          <p className="mt-1 text-sm text-charcoal-muted">Chronological record · edits and undo recalculate the scoresheet and analytics.</p>
        </div>
        {state.events.length === 0 ? (
          <p className="p-8 text-center text-sm text-charcoal-muted">No match events recorded yet.</p>
        ) : (
          <ol className="divide-y divide-charcoal/8">
            {[...state.events].reverse().map((event) => {
              const canEdit = event.kind === 'shot' || event.kind === 'foul' || event.kind === 'violation';
              const playerId = 'playerId' in event ? event.playerId : undefined;
              const playerName = 'playerName' in event ? event.playerName : undefined;
              return (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${event.teamId === 'a' ? 'bg-coral' : 'bg-steel'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-charcoal">
                        {eventLabel(event)}
                        {playerId && playerName ? (
                          <button onClick={() => navigate(`player/${playerId}`)} className="ml-1 cursor-pointer font-semibold text-coral-dark hover:underline">
                            {playerName}
                          </button>
                        ) : playerName ? <span className="ml-1 font-medium text-charcoal-soft">{playerName}</span> : null}
                      </p>
                      <p className="mt-0.5 text-xs text-charcoal-muted">
                        {teams[event.teamId].name} · {periodLabel(event.quarter)} {event.clock}
                        {event.kind === 'shot' && event.made ? ` · +${event.points}` : ''}
                        {' · possession: '}{teams[event.possessionAfter].short}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {canEdit && (
                      <button
                        onClick={() => beginEdit(event)}
                        className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
                        aria-label={`Edit ${eventLabel(event)}`}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    <button
                      onClick={() => game.undoEvent(event.id)}
                      className="cursor-pointer rounded-lg p-2 text-charcoal-muted hover:bg-red-50 hover:text-red-600"
                      aria-label={`Undo ${eventLabel(event)}`}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-charcoal/8 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-charcoal">Player match details</h2>
          <p className="mt-1 text-sm text-charcoal-muted">Box score for this match · select a player for their profile.</p>
        </div>
        <div className="scrollbar-slim overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/8 text-xs uppercase tracking-wider text-charcoal-muted">
                <th className="px-6 py-3">Player</th><th className="px-4 py-3">Team</th><th className="px-3 py-3">PTS</th>
                <th className="px-3 py-3">FG</th><th className="px-3 py-3">3PT</th><th className="px-3 py-3">FT</th>
                <th className="px-3 py-3">REB</th><th className="px-3 py-3">AST</th><th className="px-3 py-3">PF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/6">
              {(['a', 'b'] as const).flatMap((teamId) =>
                rosters[teamId].map((player) => {
                  const stat = state.stats[player.id];
                  const tone = teams[teamId].color === 'steel' ? 'steel' : 'coral';
                  return (
                    <tr key={player.id} className="hover:bg-ivory/60">
                      <td className="px-6 py-3">
                        <button onClick={() => navigate(`player/${player.id}`)} className="flex cursor-pointer items-center gap-2 text-left font-semibold text-charcoal hover:text-coral">
                          <Avatar name={player.name} tone={tone} /> #{player.number} {player.name}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-charcoal-soft">{teams[teamId].short}</td>
                      <td className="px-3 py-3 font-bold tabular-nums">{stat?.pts ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.fgm ?? 0}/{stat?.fga ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.tpm ?? 0}/{stat?.tpa ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.ftm ?? 0}/{stat?.fta ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.reb ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.ast ?? 0}</td>
                      <td className="px-3 py-3 tabular-nums">{stat?.fouls ?? 0}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {players.length === 0 && <p className="p-6 text-sm text-charcoal-muted">No players are registered.</p>}
      </Card>

      <section>
        <h2 className="mb-4 font-display text-lg font-bold text-charcoal">Past seasons</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {historySeasons.map((season, index) => (
            <Card key={season.id} className={`p-6 ${index === 0 ? 'ring-2 ring-coral/30' : ''}`}>
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-bold text-charcoal">{season.season}</p>
                {index === 0 && <Badge tone="coral">Reigning</Badge>}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Champion</p>
              <p className="mt-1 font-display text-xl font-bold text-coral-dark">{season.champion}</p>
              <div className="mt-4 space-y-1.5 text-sm">
                <p className="text-charcoal-muted">Runner-up <span className="font-semibold text-steel-dark">{season.runnerUp}</span></p>
                <p className="text-charcoal-muted">Final <span className="font-semibold text-charcoal">{season.finalScore}</span></p>
                <p className="text-charcoal-muted">MVP <span className="font-semibold text-charcoal">{season.mvp}</span></p>
                <p className="text-charcoal-muted">Games played <span className="font-semibold text-charcoal">{season.gamesPlayed}</span></p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {editing && draft && editable && (
        <Modal title={`Edit ${eventLabel(editing)}`} onClose={cancelEdit}>
          <form
            className="space-y-4"
            onSubmit={(event) => { event.preventDefault(); saveEdit(); }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Team</span>
                <select className={inputClass} value={draft.teamId} onChange={(event) => setDraft((current) => current ? { ...current, teamId: event.target.value as TeamId, playerId: '', assistById: '' } : current)}>
                  {(['a', 'b'] as const).map((teamId) => <option key={teamId} value={teamId}>{teams[teamId].name}</option>)}
                </select>
              </label>
              {editing.kind === 'shot' && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Shot value</span>
                  <select className={inputClass} value={draft.points} onChange={(event) => setDraft((current) => current ? { ...current, points: event.target.value } : current)}>
                    <option value="1">1PT · Free throw</option><option value="2">2PT</option><option value="3">3PT</option>
                  </select>
                </label>
              )}
              {editing.kind !== 'foul' || draft.type !== 'Coach/Bench technical' ? (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Player{editing.kind === 'violation' ? ' (optional)' : ''}</span>
                  <select className={inputClass} value={draft.playerId} onChange={(event) => setDraft((current) => current ? { ...current, playerId: event.target.value } : current)}>
                    {editing.kind === 'violation' && <option value="">Team violation</option>}
                    {rosters[draft.teamId].map((player) => <option key={player.id} value={player.id}>#{player.number} {player.name}</option>)}
                  </select>
                </label>
              ) : null}
              {editing.kind === 'shot' && (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Result</span>
                    <select className={inputClass} value={draft.made} onChange={(event) => setDraft((current) => current ? { ...current, made: event.target.value } : current)}>
                      <option value="true">Made</option><option value="false">Missed</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Assist (optional)</span>
                    <select className={inputClass} value={draft.assistById} onChange={(event) => setDraft((current) => current ? { ...current, assistById: event.target.value } : current)}>
                      <option value="">No assist</option>
                      {rosters[draft.teamId].map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
                    </select>
                  </label>
                </>
              )}
              {(editing.kind === 'foul' || editing.kind === 'violation') && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Type</span>
                  <select className={inputClass} value={draft.type} onChange={(event) => setDraft((current) => current ? {
                    ...current,
                    type: event.target.value,
                    playerId: event.target.value === 'Coach/Bench technical' ? '' : current.playerId,
                    attribution: event.target.value === 'Coach/Bench technical' ? current.attribution : '',
                  } : current)}>
                    {(editing.kind === 'foul' ? foulTypes : violationTypes).map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
              )}
              {editing.kind === 'foul' && draft.type === 'Coach/Bench technical' && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Charged to</span>
                  <select
                    className={inputClass}
                    value={draft.attribution}
                    onChange={(event) => setDraft((current) => current ? { ...current, attribution: event.target.value as FoulAttribution | '' } : current)}
                  >
                    <option value="">Select coach or bench</option>
                    <option value="coach">Coach</option>
                    <option value="bench">Bench</option>
                  </select>
                </label>
              )}
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Period</span>
                <select className={inputClass} value={draft.quarter} onChange={(event) => setDraft((current) => current ? { ...current, quarter: event.target.value } : current)}>
                  {periods.map((period) => <option key={period} value={period}>{periodLabel(period)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Game clock</span>
                <input className={inputClass} value={draft.clock} onChange={(event) => setDraft((current) => current ? { ...current, clock: event.target.value } : current)} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-charcoal-soft">Possession after event</span>
                <select className={inputClass} value={draft.possessionAfter} onChange={(event) => setDraft((current) => current ? { ...current, possessionAfter: event.target.value as TeamId } : current)}>
                  {(['a', 'b'] as const).map((teamId) => <option key={teamId} value={teamId}>{teams[teamId].name}</option>)}
                </select>
              </label>
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={cancelEdit}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
