import { Printer } from 'lucide-react';
import { Badge, Button, PageHeader } from '../components/ui';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { getPeriodCount, getPeriodScores, getPlayerPeriodPoints, getRunningScore } from '../lib/matchStats';
import { periodLabel } from '../lib/useLiveGame';
import type { DisciplineEvent, FoulType, TeamId } from '../lib/useLiveGame';

const foulCode: Record<FoulType, string> = {
  Personal: 'P',
  Technical: 'T',
  Unsportsmanlike: 'U',
  Disqualifying: 'D',
  'Coach/Bench technical': 'C',
};

function playerFoulMarks(events: DisciplineEvent[], playerId: string): string {
  return events
    .filter((event) => event.kind === 'foul' && event.playerId === playerId)
    .map((event) => `${foulCode[event.type as FoulType]} ${periodLabel(event.quarter)}`)
    .join(' · ') || '—';
}

export default function Scoresheet() {
  const { state, match, teams, rosters } = useLiveGameSession();
  const periods = getPeriodCount(state.events, state.quarter);
  const periodScores = getPeriodScores(state.events, periods);
  const runningScore = getRunningScore(state.events);
  const periodColumns = Array.from({ length: periods }, (_, index) => index + 1);
  const date = new Date(`${match.date}T${match.time}`);
  const disciplineEvents = state.disciplineEvents;

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <div className="no-print">
        <PageHeader
          title="FIBA Scoresheet"
          subtitle={`${match.competition} · ${match.venue} · ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`}
          actions={
            <>
              <Badge tone={match.status === 'Live' ? 'success' : 'neutral'}>{match.status}</Badge>
              <Button variant="secondary" onClick={() => window.print()}><Printer size={16} /> Print scoresheet</Button>
            </>
          }
        />
        <p className="mt-2 text-sm text-charcoal-muted">
          FIBA-style match record · made shots only contribute to the running score.
        </p>
      </div>

      <section className="scoresheet-document space-y-4 rounded-2xl bg-white p-5 shadow-card border border-charcoal/10 sm:p-7">
        <header className="border-b-2 border-charcoal pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-charcoal-muted">Official basketball scoresheet</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-charcoal">{match.competition}</h1>
              <p className="mt-1 text-sm text-charcoal-muted">{match.venue} · {date.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                {match.status === 'Final' ? 'Final score' : 'Running score'}
              </p>
              <p className="mt-1 font-display text-4xl font-bold tabular-nums text-charcoal">
                {state.teams.a.score}<span className="mx-2 text-charcoal-muted/50">–</span>{state.teams.b.score}
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 text-xs sm:grid-cols-3">
            <p className="text-charcoal-muted">Home <span className="ml-1 font-bold text-charcoal">{teams.a.name}</span></p>
            <p className="text-charcoal-muted">Away <span className="ml-1 font-bold text-charcoal">{teams.b.name}</span></p>
            <p className="text-charcoal-muted">Period <span className="ml-1 font-bold text-charcoal">{periodLabel(state.quarter)}</span></p>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[570px] border-collapse text-sm">
            <caption className="mb-2 text-left font-display text-sm font-bold text-charcoal">Period scores and team fouls</caption>
            <thead>
              <tr className="bg-charcoal text-white">
                <th className="border border-charcoal/15 px-3 py-2 text-left">Team</th>
                {periodColumns.map((period) => <th key={period} className="border border-charcoal/15 px-3 py-2 text-center">{periodLabel(period)}</th>)}
                <th className="border border-charcoal/15 px-3 py-2 text-center">Total</th>
                <th className="border border-charcoal/15 px-3 py-2 text-center">Team fouls</th>
              </tr>
            </thead>
            <tbody>
              {(['a', 'b'] as const).map((teamId) => (
                <tr key={teamId} className="odd:bg-white even:bg-ivory/70">
                  <th className="border border-charcoal/15 px-3 py-2 text-left font-bold text-charcoal">{teams[teamId].name}</th>
                  {periodScores.map((period) => <td key={period.period} className="border border-charcoal/15 px-3 py-2 text-center tabular-nums">{period[teamId]}</td>)}
                  <td className="border border-charcoal/15 px-3 py-2 text-center font-bold tabular-nums">{state.teams[teamId].score}</td>
                  <td className="border border-charcoal/15 px-3 py-2 text-center tabular-nums">
                    {periodScores.map((period) => `${periodLabel(period.period)} ${state.teamFoulsByQuarter[period.period]?.[teamId] ?? 0}`).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(['a', 'b'] as const).map((teamId) => (
          <TeamSection
            key={teamId}
            teamId={teamId}
            stateEvents={state.events}
            periods={periodColumns}
            teamName={teams[teamId].name}
            teamShort={teams[teamId].short}
            roster={rosters[teamId]}
            stats={state.stats}
            disciplineEvents={disciplineEvents}
          />
        ))}

        <section className="print-flat overflow-hidden rounded-xl border border-charcoal/15">
          <div className="flex items-center justify-between bg-charcoal px-4 py-2.5 text-white">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider">Running score</h2>
            <span className="text-xs font-semibold">{teams.a.short} · {teams.b.short}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-charcoal/15 bg-ivory text-left text-xs uppercase tracking-wide text-charcoal-muted">
                  <th className="px-3 py-2">Period / time</th>
                  <th className="px-3 py-2">Team</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2">Score</th>
                  <th className="px-3 py-2 text-right">Running total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/8">
                {runningScore.map(({ event, a, b }) => (
                  <tr key={event.id}>
                    <td className="px-3 py-2 tabular-nums">{periodLabel(event.quarter)} · {event.clock}</td>
                    <td className="px-3 py-2 font-semibold">{teams[event.teamId].short}</td>
                    <td className="px-3 py-2">{event.playerName}</td>
                    <td className="px-3 py-2 font-bold">{event.points}PT</td>
                    <td className="px-3 py-2 text-right font-display font-bold tabular-nums">{a} – {b}</td>
                  </tr>
                ))}
                {runningScore.length === 0 && (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-charcoal-muted">No successful shots recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="grid gap-6 border-t border-charcoal/20 pt-5 text-xs sm:grid-cols-4">
          {['Referee', 'Umpire', 'Scorer', 'Assistant scorer'].map((role) => (
            <div key={role} className="border-b border-charcoal/40 pb-1 text-charcoal-muted">{role}</div>
          ))}
        </footer>
      </section>
    </div>
  );
}

function TeamSection({
  teamId,
  stateEvents,
  periods,
  teamName,
  teamShort,
  roster,
  stats,
  disciplineEvents,
}: {
  teamId: TeamId;
  stateEvents: ReturnType<typeof useLiveGameSession>['state']['events'];
  periods: number[];
  teamName: string;
  teamShort: string;
  roster: ReturnType<typeof useLiveGameSession>['rosters'][TeamId];
  stats: ReturnType<typeof useLiveGameSession>['state']['stats'];
  disciplineEvents: DisciplineEvent[];
}) {
  const tone = teamId === 'a' ? 'bg-coral text-white' : 'bg-steel text-white';
  const teamPoints = roster.reduce((total, player) => total + (stats[player.id]?.pts ?? 0), 0);
  const coachFouls = disciplineEvents
    .filter((event) => event.kind === 'foul' && event.teamId === teamId && event.attribution === 'coach')
    .map((event) => periodLabel(event.quarter))
    .join(' · ');
  const benchFouls = disciplineEvents
    .filter((event) => event.kind === 'foul' && event.teamId === teamId && event.attribution === 'bench')
    .map((event) => periodLabel(event.quarter))
    .join(' · ');

  return (
    <section className="print-flat overflow-hidden rounded-xl border border-charcoal/15">
      <div className={`flex items-center justify-between px-4 py-2.5 ${tone}`}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">{teamName}</h2>
        <span className="text-xs font-semibold opacity-85">{teamShort} · {teamPoints} points</span>
      </div>
      {(coachFouls || benchFouls) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-charcoal/10 bg-ivory/70 px-4 py-2 text-[10px] text-charcoal-soft">
          {coachFouls && <span>Coach technicals · {coachFouls}</span>}
          {benchFouls && <span>Bench technicals · {benchFouls}</span>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-charcoal/15 bg-ivory text-left text-xs uppercase tracking-wide text-charcoal-muted">
              <th className="px-3 py-2">No.</th>
              <th className="px-3 py-2">Player</th>
              {periods.map((period) => <th key={period} className="px-3 py-2 text-center">{periodLabel(period)}</th>)}
              <th className="px-3 py-2">Fouls</th>
              <th className="px-3 py-2 text-right">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal/8">
            {roster.map((player) => (
              <tr key={player.id}>
                <td className="px-3 py-2 font-bold tabular-nums">#{player.number}</td>
                <td className="px-3 py-2 font-semibold">{player.name}</td>
                {periods.map((period) => (
                  <td key={period} className="px-3 py-2 text-center tabular-nums">
                    {getPlayerPeriodPoints(stateEvents, player.id, period)}
                  </td>
                ))}
                <td className="px-3 py-2 text-xs text-charcoal-soft">{playerFoulMarks(disciplineEvents, player.id)}</td>
                <td className="px-3 py-2 text-right font-display font-bold tabular-nums">{stats[player.id]?.pts ?? 0}</td>
              </tr>
            ))}
            {roster.length === 0 && (
              <tr><td colSpan={periods.length + 4} className="px-3 py-5 text-center text-charcoal-muted">No registered players.</td></tr>
            )}
          </tbody>
          <tfoot>
            <tr className="bg-ivory font-bold">
              <td colSpan={2} className="px-3 py-2">Team total</td>
              {periods.map((period) => (
                <td key={period} className="px-3 py-2 text-center tabular-nums">
                  {stateEvents.reduce((total, event) =>
                    event.kind === 'shot' && event.made && event.teamId === teamId && event.quarter === period
                      ? total + event.points
                      : total, 0)}
                </td>
              ))}
              <td className="px-3 py-2" />
              <td className="px-3 py-2 text-right tabular-nums">{teamPoints}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
