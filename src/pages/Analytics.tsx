import { useMemo, useState } from 'react';
import { Card, PageHeader, Progress } from '../components/ui';
import { useLeague } from '../lib/leagueStore';

export default function Analytics() {
  const { matches, events, teams, players, competitions } = useLeague();
  const [compFilter, setCompFilter] = useState('all');
  const [matchFilter, setMatchFilter] = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [playerFilter, setPlayerFilter] = useState('all');

  const filteredEvents = useMemo(() => {
    const validMatchIds = new Set(
      matches
        .filter((m) => compFilter === 'all' || m.competitionId === compFilter)
        .filter((m) => matchFilter === 'all' || m.id === matchFilter)
        .map((m) => m.id)
    );

    return events.filter((e) => {
      if (e.status !== 'active') return false;
      if (!validMatchIds.has(e.matchId)) return false;
      if (teamFilter !== 'all') {
        const m = matches.find((item) => item.id === e.matchId);
        const evtTeamId = e.teamId === 'a' ? m?.homeTeamId : m?.awayTeamId;
        if (evtTeamId !== teamFilter) return false;
      }
      if (playerFilter !== 'all' && e.playerId !== playerFilter) return false;
      return true;
    });
  }, [events, matches, compFilter, matchFilter, teamFilter, playerFilter]);

  const metrics = useMemo(() => {
    let pts = 0;
    let fgm = 0;
    let fga = 0;
    let tpm = 0;
    let tpa = 0;
    let ftm = 0;
    let fta = 0;
    let reb = 0;
    let ast = 0;
    let stl = 0;
    let blk = 0;
    let tov = 0;

    const foulsByType: Record<string, number> = {};
    const quarterPts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const shotZones: Record<string, { made: number; att: number }> = {
      Paint: { made: 0, att: 0 },
      'Mid-Range': { made: 0, att: 0 },
      'Three-Point': { made: 0, att: 0 },
      'Free Throw': { made: 0, att: 0 },
    };

    for (const e of filteredEvents) {
      if (e.kind === 'shot') {
        const p = e.details.points ?? 2;
        const made = Boolean(e.details.made);
        const zone = e.details.shotZone ?? (p === 1 ? 'Free Throw' : p === 3 ? 'Three-Point' : 'Mid-Range');
        if (!shotZones[zone]) shotZones[zone] = { made: 0, att: 0 };
        shotZones[zone].att += 1;
        if (made) {
          shotZones[zone].made += 1;
          pts += p;
          quarterPts[e.period] = (quarterPts[e.period] ?? 0) + p;
        }
        if (p === 1) {
          fta += 1;
          if (made) ftm += 1;
        } else {
          fga += 1;
          if (p === 3) tpa += 1;
          if (made) {
            fgm += 1;
            if (p === 3) tpm += 1;
          }
        }
        if (made && e.details.assistById) ast += 1;
      } else if (e.kind === 'stat') {
        if (e.details.statKind === 'reb') reb += 1;
        else if (e.details.statKind === 'stl') stl += 1;
        else if (e.details.statKind === 'blk') blk += 1;
        else if (e.details.statKind === 'turnover') tov += 1;
      } else if (e.kind === 'foul') {
        const ft = e.details.foulType ?? 'Personal';
        foulsByType[ft] = (foulsByType[ft] ?? 0) + 1;
      }
    }

    const pct = (m: number, a: number) => (a > 0 ? Math.round((m / a) * 100) : 0);
    return {
      pts,
      fgPct: pct(fgm, fga),
      tpPct: pct(tpm, tpa),
      ftPct: pct(ftm, fta),
      fgm,
      fga,
      tpm,
      tpa,
      ftm,
      fta,
      reb,
      ast,
      stl,
      blk,
      tov,
      foulsByType,
      quarterPts,
      shotZones,
    };
  }, [filteredEvents]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Analytics"
        subtitle={`Computed from ${filteredEvents.length} active match events`}
      />

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          value={compFilter}
          onChange={(e) => setCompFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm font-semibold text-charcoal"
        >
          <option value="all">All competitions</option>
          {competitions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={matchFilter}
          onChange={(e) => setMatchFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm font-semibold text-charcoal"
        >
          <option value="all">All matches</option>
          {matches.map((m) => <option key={m.id} value={m.id}>{m.home} vs {m.away} ({m.date})</option>)}
        </select>
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm font-semibold text-charcoal"
        >
          <option value="all">All teams</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select
          value={playerFilter}
          onChange={(e) => setPlayerFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm font-semibold text-charcoal"
        >
          <option value="all">All players</option>
          {players.map((p) => <option key={p.id} value={p.id}>#{p.number} {p.name}</option>)}
        </select>
      </div>

      {/* Top Stat Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {[
          ['Points', metrics.pts],
          ['Rebounds', metrics.reb],
          ['Assists', metrics.ast],
          ['Steals', metrics.stl],
          ['Blocks', metrics.blk],
          ['Turnovers', metrics.tov],
        ].map(([label, val]) => (
          <Card key={String(label)} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">{label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-charcoal">{val}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Shooting Percentages & Shot Zones */}
        <Card className="p-5">
          <h3 className="mb-4 font-display text-base font-bold text-charcoal">Shooting & Shot-Zone Breakdown</h3>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-ivory p-3">
              <p className="text-xs text-charcoal-muted">FG%</p>
              <p className="font-display text-xl font-bold text-charcoal">{metrics.fgPct}%</p>
              <p className="text-[11px] text-charcoal-muted">{metrics.fgm}/{metrics.fga}</p>
            </div>
            <div className="rounded-xl bg-ivory p-3">
              <p className="text-xs text-charcoal-muted">3PT%</p>
              <p className="font-display text-xl font-bold text-charcoal">{metrics.tpPct}%</p>
              <p className="text-[11px] text-charcoal-muted">{metrics.tpm}/{metrics.tpa}</p>
            </div>
            <div className="rounded-xl bg-ivory p-3">
              <p className="text-xs text-charcoal-muted">FT%</p>
              <p className="font-display text-xl font-bold text-charcoal">{metrics.ftPct}%</p>
              <p className="text-[11px] text-charcoal-muted">{metrics.ftm}/{metrics.fta}</p>
            </div>
          </div>
          <div className="space-y-3">
            {Object.entries(metrics.shotZones).map(([zone, data]) => {
              const pct = data.att > 0 ? Math.round((data.made / data.att) * 100) : 0;
              return (
                <div key={zone}>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-charcoal">
                    <span>{zone}</span>
                    <span>{data.made}/{data.att} ({pct}%)</span>
                  </div>
                  <Progress value={pct} tone={zone === 'Three-Point' ? 'steel' : 'coral'} />
                </div>
              );
            })}
          </div>
        </Card>

        {/* Quarter Analysis & Fouls by Type */}
        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="mb-3 font-display text-base font-bold text-charcoal">Quarter Scoring Analysis</h3>
            <div className="grid grid-cols-4 gap-3">
              {Object.entries(metrics.quarterPts).map(([q, val]) => (
                <div key={q} className="rounded-xl bg-ivory p-3 text-center">
                  <p className="text-xs font-semibold text-charcoal-muted">Q{q}</p>
                  <p className="font-display text-xl font-bold text-charcoal">{val}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 font-display text-base font-bold text-charcoal">Fouls by Type</h3>
            <div className="space-y-2 text-xs">
              {Object.entries(metrics.foulsByType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between rounded-lg bg-ivory/70 px-3 py-2">
                  <span className="font-semibold text-charcoal">{type}</span>
                  <span className="font-bold text-coral">{count}</span>
                </div>
              ))}
              {Object.keys(metrics.foulsByType).length === 0 && (
                <p className="text-charcoal-muted">No fouls recorded for the selected filters.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
