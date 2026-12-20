import { useMemo, useState } from 'react';
import { Card, PageHeader } from '../components/ui';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { getPeriodCount, getPeriodScores } from '../lib/matchStats';
import { periodLabel } from '../lib/useLiveGame';
import type { TeamId } from '../data/types';

const tabs = ['Players', 'Teams', 'Quarters'] as const;
type AnalyticsTab = (typeof tabs)[number];

function Bar({ value, max, tone }: { value: number; max: number; tone: 'coral' | 'steel' }) {
  const width = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-3 flex-1 overflow-hidden rounded-full bg-charcoal/8">
      <div
        className={`h-full rounded-full transition-all duration-300 ${tone === 'coral' ? 'bg-coral' : 'bg-steel'}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function Analytics() {
  const { state, match, teams, rosters } = useLiveGameSession();
  const [tab, setTab] = useState<AnalyticsTab>('Players');
  const periods = getPeriodCount(state.events, state.quarter);
  const periodScores = getPeriodScores(state.events, periods);

  const playerRows = useMemo(
    () => (['a', 'b'] as TeamId[]).flatMap((teamId) =>
      rosters[teamId]
        .map((player) => ({ player, teamId, stats: state.stats[player.id] }))
        .sort((a, b) => (b.stats?.pts ?? 0) - (a.stats?.pts ?? 0))
    ),
    [rosters, state.stats]
  );
  const maxPlayerPoints = Math.max(1, ...playerRows.map((row) => row.stats?.pts ?? 0));
  const maxQuarterPoints = Math.max(
    1,
    ...periodScores.flatMap((period) => [period.a, period.b])
  );

  const teamShooting = (teamId: TeamId) => {
    const stats = rosters[teamId].map((player) => state.stats[player.id]);
    const fgm = stats.reduce((total, stat) => total + (stat?.fgm ?? 0), 0);
    const fga = stats.reduce((total, stat) => total + (stat?.fga ?? 0), 0);
    const tpm = stats.reduce((total, stat) => total + (stat?.tpm ?? 0), 0);
    const tpa = stats.reduce((total, stat) => total + (stat?.tpa ?? 0), 0);
    const ftm = stats.reduce((total, stat) => total + (stat?.ftm ?? 0), 0);
    const fta = stats.reduce((total, stat) => total + (stat?.fta ?? 0), 0);
    return {
      fgm,
      fga,
      tpm,
      tpa,
      ftm,
      fta,
      fgPct: fga > 0 ? Math.round((fgm / fga) * 100) : 0,
      threePct: tpa > 0 ? Math.round((tpm / tpa) * 100) : 0,
      ftPct: fta > 0 ? Math.round((ftm / fta) * 100) : 0,
      fouls: Object.values(state.teamFoulsByQuarter).reduce((total, period) => total + period[teamId], 0),
    };
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Analytics"
        subtitle={`${teams.a.name} vs ${teams.b.name} · ${match.competition} · derived from match events`}
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Match analytics">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            onClick={() => setTab(item)}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === item ? 'bg-charcoal text-white' : 'border border-charcoal/10 bg-white text-charcoal-soft hover:border-charcoal/25'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <Card className="p-6">
        {tab === 'Players' && (
          <section aria-label="Player scoring chart">
            <div className="mb-5">
              <h2 className="font-display text-lg font-bold text-charcoal">Player scoring</h2>
              <p className="text-sm text-charcoal-muted">Points, field goals, free throws and personal fouls.</p>
            </div>
            <div className="space-y-4">
              {playerRows.map(({ player, teamId, stats }) => (
                <div key={player.id} className="grid gap-2 sm:grid-cols-[minmax(160px,1fr)_2fr_auto] sm:items-center">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${teamId === 'a' ? 'bg-coral' : 'bg-steel'}`} />
                    <span className="truncate text-sm font-semibold text-charcoal">#{player.number} {player.name}</span>
                  </div>
                  <Bar value={stats?.pts ?? 0} max={maxPlayerPoints} tone={teamId === 'a' ? 'coral' : 'steel'} />
                  <span className="text-xs tabular-nums text-charcoal-muted sm:text-right">
                    {stats?.pts ?? 0} PTS · {stats?.fgm ?? 0}/{stats?.fga ?? 0} FG · {stats?.ftm ?? 0}/{stats?.fta ?? 0} FT · {stats?.fouls ?? 0} PF
                  </span>
                </div>
              ))}
            </div>
            {state.events.length === 0 && (
              <p className="mt-5 rounded-xl bg-ivory px-4 py-3 text-sm text-charcoal-muted">Record match events to populate player analytics.</p>
            )}
          </section>
        )}

        {tab === 'Teams' && (
          <section aria-label="Team scoring chart">
            <div className="mb-5">
              <h2 className="font-display text-lg font-bold text-charcoal">Team comparison</h2>
              <p className="text-sm text-charcoal-muted">Totals and shooting efficiency from recorded events.</p>
            </div>
            <div className="space-y-6">
              {(['a', 'b'] as const).map((teamId) => {
                const shooting = teamShooting(teamId);
                const tone = teamId === 'a' ? 'coral' : 'steel';
                return (
                  <div key={teamId} className="rounded-2xl bg-ivory p-5">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className={`font-display text-base font-bold ${tone === 'coral' ? 'text-coral-dark' : 'text-steel-dark'}`}>{teams[teamId].name}</h3>
                      <span className="font-display text-2xl font-bold tabular-nums text-charcoal">{state.teams[teamId].score} PTS</span>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <MetricBar label="Field goals" made={shooting.fgm} attempts={shooting.fga} percent={shooting.fgPct} tone={tone} />
                      <MetricBar label="3-point goals" made={shooting.tpm} attempts={shooting.tpa} percent={shooting.threePct} tone={tone} />
                      <MetricBar label="Free throws" made={shooting.ftm} attempts={shooting.fta} percent={shooting.ftPct} tone={tone} />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-charcoal-muted">
                      {shooting.fouls} team fouls · {rosters[teamId].reduce((total, player) => total + (state.stats[player.id]?.turnover ?? 0), 0)} turnovers
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'Quarters' && (
          <section aria-label="Quarter scoring chart">
            <div className="mb-5">
              <h2 className="font-display text-lg font-bold text-charcoal">Scoring by period</h2>
              <p className="text-sm text-charcoal-muted">FIBA regulation quarters and overtime periods.</p>
            </div>
            <div className="space-y-4">
              {periodScores.map((period) => (
                <div key={period.period} className="grid grid-cols-[44px_1fr] items-center gap-4">
                  <span className="font-display text-sm font-bold text-charcoal">{periodLabel(period.period)}</span>
                  <div className="space-y-2">
                    {(['a', 'b'] as const).map((teamId) => (
                      <div key={teamId} className="flex items-center gap-3">
                        <span className="w-12 truncate text-[11px] font-bold text-charcoal-muted">{teams[teamId].short}</span>
                        <Bar value={period[teamId]} max={maxQuarterPoints} tone={teamId === 'a' ? 'coral' : 'steel'} />
                        <span className="w-7 text-right text-xs font-bold tabular-nums text-charcoal">{period[teamId]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </Card>
    </div>
  );
}

function MetricBar({
  label,
  made,
  attempts,
  percent,
  tone,
}: {
  label: string;
  made: number;
  attempts: number;
  percent: number;
  tone: 'coral' | 'steel';
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-charcoal-soft">{label}</span>
        <span className="font-bold tabular-nums text-charcoal">{made}/{attempts} · {percent}%</span>
      </div>
      <div className="mt-2">
        <Bar value={percent} max={100} tone={tone} />
      </div>
    </div>
  );
}
