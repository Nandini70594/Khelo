import { useMemo, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { computeMatchState } from '../lib/eventEngine';
import { useLeague } from '../lib/leagueStore';
import { navigate } from '../lib/router';

export default function History() {
  const { matches, events, setActiveMatchId } = useLeague();
  const [selectedMatchId, setSelectedMatchId] = useState<string>(matches[0]?.id ?? '');

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => b.date.localeCompare(a.date)),
    [matches]
  );

  const selectedMatch = sortedMatches.find((m) => m.id === selectedMatchId) ?? sortedMatches[0];
  const computed = useMemo(
    () => (selectedMatch ? computeMatchState(selectedMatch, events) : null),
    [selectedMatch, events]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Match History"
        subtitle="All recorded matches, quarter-wise results, player box scores, substitutions, and event timelines"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Match List */}
        <div className="space-y-3">
          {sortedMatches.map((m) => (
            <Card
              key={m.id}
              onClick={() => setSelectedMatchId(m.id)}
              className={`cursor-pointer p-4 transition-all ${
                selectedMatch?.id === m.id ? 'ring-2 ring-coral' : 'hover:shadow-lift'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-charcoal-muted">
                <span>{m.competition}</span>
                <Badge tone={m.status === 'Live' ? 'success' : 'neutral'}>{m.status}</Badge>
              </div>
              <div className="mt-2 flex items-center justify-between font-display font-bold text-charcoal">
                <span>{m.home}</span>
                <span>{m.homeScore} – {m.awayScore}</span>
                <span>{m.away}</span>
              </div>
              <p className="mt-1 text-xs text-charcoal-muted">{m.date} · {m.venue}</p>
            </Card>
          ))}
        </div>

        {/* Selected Match Details */}
        {selectedMatch && computed && (
          <div className="space-y-6 lg:col-span-2">
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                    {selectedMatch.competition} · {selectedMatch.date} · {selectedMatch.venue}
                  </p>
                  <h2 className="font-display text-xl font-bold text-charcoal">
                    {selectedMatch.teamSnapshots.a.name} {computed.scores.a} – {computed.scores.b} {selectedMatch.teamSnapshots.b.name}
                  </h2>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setActiveMatchId(selectedMatch.id);
                    navigate('scoresheet');
                  }}
                >
                  <FileSpreadsheet size={15} /> Open Scoresheet
                </Button>
              </div>

              {/* Quarter-wise results */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-charcoal/10 text-charcoal-muted">
                      <th className="py-2 font-semibold">Team</th>
                      {computed.quarterScores.a.map((_, idx) => (
                        <th key={idx} className="px-3 py-2 text-center font-semibold">
                          {idx < selectedMatch.rules.quartersCount ? `Q${idx + 1}` : `OT${idx - selectedMatch.rules.quartersCount + 1}`}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-right font-bold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal/6">
                    {(['a', 'b'] as const).map((side) => (
                      <tr key={side}>
                        <td className="py-2 font-semibold text-charcoal">{selectedMatch.teamSnapshots[side].name}</td>
                        {computed.quarterScores[side].map((qPts, idx) => (
                          <td key={idx} className="px-3 py-2 text-center text-charcoal-muted">{qPts}</td>
                        ))}
                        <td className="px-3 py-2 text-right font-bold text-charcoal">{computed.scores[side]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Player Statistics */}
            <Card className="p-5">
              <h3 className="mb-3 font-display text-base font-bold text-charcoal">Player Statistics</h3>
              {(['a', 'b'] as const).map((side) => (
                <div key={side} className="mb-4 last:mb-0">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                    {selectedMatch.teamSnapshots[side].name}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-charcoal/10 text-charcoal-muted">
                          <th className="py-1.5">Player</th>
                          <th className="px-2 py-1.5 text-right">PTS</th>
                          <th className="px-2 py-1.5 text-right">FG</th>
                          <th className="px-2 py-1.5 text-right">3PT</th>
                          <th className="px-2 py-1.5 text-right">FT</th>
                          <th className="px-2 py-1.5 text-right">REB</th>
                          <th className="px-2 py-1.5 text-right">AST</th>
                          <th className="px-2 py-1.5 text-right">PF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-charcoal/6">
                        {Object.values(computed.playerStats[side]).map((ps) => (
                          <tr key={ps.playerId}>
                            <td className="py-1.5 font-semibold text-charcoal">#{ps.number} {ps.name}</td>
                            <td className="px-2 py-1.5 text-right font-bold">{ps.pts}</td>
                            <td className="px-2 py-1.5 text-right">{ps.fgm}/{ps.fga}</td>
                            <td className="px-2 py-1.5 text-right">{ps.tpm}/{ps.tpa}</td>
                            <td className="px-2 py-1.5 text-right">{ps.ftm}/{ps.fta}</td>
                            <td className="px-2 py-1.5 text-right">{ps.reb}</td>
                            <td className="px-2 py-1.5 text-right">{ps.ast}</td>
                            <td className="px-2 py-1.5 text-right">{ps.fouls}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </Card>

            {/* Complete Event Timeline */}
            <Card className="p-5">
              <h3 className="mb-3 font-display text-base font-bold text-charcoal">
                Complete Event Timeline ({computed.activeEvents.length} events)
              </h3>
              <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
                {computed.activeEvents.map((evt) => (
                  <div key={evt.id} className="flex items-center justify-between rounded-lg bg-ivory/60 px-3 py-2">
                    <span>
                      <span className="font-mono font-bold">Q{evt.period} {evt.clock}</span> ·{' '}
                      <span className="font-semibold">{selectedMatch.teamSnapshots[evt.teamId].short}</span> ·{' '}
                      {evt.playerName ?? 'Team'} ({evt.kind}
                      {evt.kind === 'shot' ? ` ${evt.details.points}PT ${evt.details.made ? 'Made' : 'Miss'}` : ''})
                    </span>
                  </div>
                ))}
                {computed.activeEvents.length === 0 && (
                  <p className="text-charcoal-muted">No events recorded for this match.</p>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
