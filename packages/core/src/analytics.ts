import type { MatchEvent } from './types';

export interface AnalyticsSummary {
  pts: number;
  fgm: number;
  fga: number;
  fgPct: number;
  tpm: number;
  tpa: number;
  tpPct: number;
  ftm: number;
  fta: number;
  ftPct: number;
  offensiveReb: number;
  defensiveReb: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  foulsByType: Record<string, number>;
  quarterPts: Record<number, number>;
  shotZones: Record<string, { made: number; att: number }>;
}

const pct = (m: number, a: number) => (a > 0 ? Math.round((m / a) * 100) : 0);

export function computeAnalytics(events: MatchEvent[]): AnalyticsSummary {
  let pts = 0;
  let fgm = 0;
  let fga = 0;
  let tpm = 0;
  let tpa = 0;
  let ftm = 0;
  let fta = 0;
  let offensiveReb = 0;
  let defensiveReb = 0;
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

  for (const e of events) {
    if (e.status !== 'active') continue;

    if (e.kind === 'shot') {
      const p = e.details.points ?? 2;
      const made = Boolean(e.details.made);
      const zone =
        e.details.shotZone ??
        (p === 1 ? 'Free Throw' : p === 3 ? 'Three-Point' : 'Mid-Range');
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
      if (
        made &&
        p > 1 &&
        e.details.assistById &&
        e.details.assistById !== e.playerId
      ) {
        ast += 1;
      }
      if (e.details.blocked && e.details.blockedById) blk += 1;
    } else if (e.kind === 'stat') {
      if (e.details.statKind === 'reb') {
        reb += 1;
        if (e.details.reboundType === 'offensive') offensiveReb += 1;
        else if (e.details.reboundType === 'defensive') defensiveReb += 1;
      } else if (e.details.statKind === 'stl') stl += 1;
      else if (e.details.statKind === 'blk') blk += 1;
      else if (e.details.statKind === 'turnover') tov += 1;
    } else if (e.kind === 'foul') {
      const ft = e.details.foulType ?? 'Personal';
      foulsByType[ft] = (foulsByType[ft] ?? 0) + 1;
    }
  }

  return {
    pts,
    fgm,
    fga,
    fgPct: pct(fgm, fga),
    tpm,
    tpa,
    tpPct: pct(tpm, tpa),
    ftm,
    fta,
    ftPct: pct(ftm, fta),
    offensiveReb,
    defensiveReb,
    reb,
    ast,
    stl,
    blk,
    tov,
    foulsByType,
    quarterPts,
    shotZones,
  };
}
