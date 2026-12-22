import type { Match, MatchEvent, MatchPlayerSnapshot, TeamId } from './types';
import {
  evaluatePlayerDisqualification,
  getFoulClassification,
  getPeriodDurationSeconds,
  isTeamInPenalty,
  type FoulPenaltyState,
} from './rules';

export interface ComputedPlayerStats {
  playerId: string;
  name: string;
  number: number;
  position: string;
  pts: number;
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
  offensiveReb: number;
  defensiveReb: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  turnover: number;
  fouls: number;
  technicalFouls: number;
  flagrant1Fouls: number;
  flagrant2Fouls: number;
  unsportsmanlikeFouls: number;
  disqualifyingFoul: boolean;
  disqualified: boolean;
  secondsPlayed: number;
  onCourt: boolean;
}

export interface ComputedMatchState {
  scores: Record<TeamId, number>;
  quarterScores: Record<TeamId, number[]>;
  teamFoulsByPeriod: Record<TeamId, Record<number, number>>;
  lastTwoMinutesFoulsByPeriod: Record<TeamId, Record<number, number>>;
  penaltyByTeam: Record<TeamId, FoulPenaltyState>;
  timeoutsUsed: Record<TeamId, number>;
  playerStats: Record<TeamId, Record<string, ComputedPlayerStats>>;
  activeEvents: MatchEvent[];
}

/**
 * Pure event-sourced basketball state calculator.
 * Calculates scores, quarter totals, fouls, disqualifications, rebounds, assists,
 * blocks (linked to shots), turnovers, timeouts, and actual player minutes from events.
 */
export function computeMatchState(match: Match, allEvents: MatchEvent[]): ComputedMatchState {
  const activeEvents = allEvents
    .filter((e) => e.matchId === match.id && e.status === 'active')
    .sort((a, b) => {
      if (a.period !== b.period) return a.period - b.period;
      // Clock counts down within a period, so higher clockSeconds occurred earlier
      return b.clockSeconds - a.clockSeconds;
    });

  const scores: Record<TeamId, number> = { a: 0, b: 0 };
  const maxPeriod = Math.max(
    match.rules.quartersCount,
    match.quarter || 1,
    ...activeEvents.map((e) => e.period)
  );
  const quarterScores: Record<TeamId, number[]> = {
    a: Array(maxPeriod).fill(0),
    b: Array(maxPeriod).fill(0),
  };
  const teamFoulsByPeriod: Record<TeamId, Record<number, number>> = { a: {}, b: {} };
  const lastTwoMinutesFoulsByPeriod: Record<TeamId, Record<number, number>> = { a: {}, b: {} };
  const timeoutsUsed: Record<TeamId, number> = { a: 0, b: 0 };

  const initRoster = (roster: MatchPlayerSnapshot[], starters: string[]) => {
    const map: Record<string, ComputedPlayerStats> = {};
    roster.forEach((p, idx) => {
      map[p.playerId] = {
        playerId: p.playerId,
        name: p.name,
        number: p.number,
        position: p.position,
        pts: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        offensiveReb: 0,
        defensiveReb: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        turnover: 0,
        fouls: 0,
        technicalFouls: 0,
        flagrant1Fouls: 0,
        flagrant2Fouls: 0,
        unsportsmanlikeFouls: 0,
        disqualifyingFoul: false,
        disqualified: false,
        secondsPlayed: 0,
        onCourt: starters.length > 0 ? starters.includes(p.playerId) : idx < 5,
      };
    });
    return map;
  };

  const playerStats: Record<TeamId, Record<string, ComputedPlayerStats>> = {
    a: initRoster(match.rosters.a, match.startingFive.a),
    b: initRoster(match.rosters.b, match.startingFive.b),
  };

  // Track active lineup stint start clocks for player minutes calculation
  const enteredAt: Record<TeamId, Record<string, { period: number; clockSeconds: number }>> = {
    a: {},
    b: {},
  };
  (['a', 'b'] as const).forEach((side) => {
    const startClock = getPeriodDurationSeconds(match.rules, 1);
    Object.values(playerStats[side]).forEach((ps) => {
      if (ps.onCourt) {
        enteredAt[side][ps.playerId] = { period: 1, clockSeconds: startClock };
      }
    });
  });

  const accrueMinutes = (side: TeamId, playerId: string, endPeriod: number, endClock: number) => {
    const start = enteredAt[side][playerId];
    const ps = playerStats[side][playerId];
    if (!start || !ps) return;

    let elapsed = 0;
    if (start.period === endPeriod) {
      elapsed = Math.max(0, start.clockSeconds - endClock);
    } else {
      // Remainder of starting period
      elapsed += Math.max(0, start.clockSeconds);
      // Any full intervening periods
      for (let p = start.period + 1; p < endPeriod; p += 1) {
        elapsed += getPeriodDurationSeconds(match.rules, p);
      }
      // Time elapsed in ending period
      const endPeriodDur = getPeriodDurationSeconds(match.rules, endPeriod);
      elapsed += Math.max(0, endPeriodDur - endClock);
    }
    ps.secondsPlayed += elapsed;
    delete enteredAt[side][playerId];
  };

  for (const evt of activeEvents) {
    const team = evt.teamId;
    const pIdx = Math.max(0, evt.period - 1);

    if (evt.kind === 'shot') {
      const pts = evt.details.points ?? 2;
      const made = Boolean(evt.details.made);
      if (made) {
        scores[team] += pts;
        quarterScores[team][pIdx] = (quarterScores[team][pIdx] ?? 0) + pts;
      }
      if (evt.playerId && playerStats[team][evt.playerId]) {
        const ps = playerStats[team][evt.playerId];
        if (pts === 1) {
          ps.fta += 1;
          if (made) {
            ps.ftm += 1;
            ps.pts += 1;
          }
        } else {
          ps.fga += 1;
          if (pts === 3) ps.tpa += 1;
          if (made) {
            ps.fgm += 1;
            if (pts === 3) ps.tpm += 1;
            ps.pts += pts;
          }
        }
      }
      // Assists only apply to made field goals (2PT/3PT)
      if (
        made &&
        pts > 1 &&
        evt.details.assistById &&
        evt.details.assistById !== evt.playerId &&
        playerStats[team][evt.details.assistById]
      ) {
        playerStats[team][evt.details.assistById].ast += 1;
      }
      // Blocks link to opponent player
      if (evt.details.blocked && evt.details.blockedById) {
        const oppTeam: TeamId = team === 'a' ? 'b' : 'a';
        if (playerStats[oppTeam][evt.details.blockedById]) {
          playerStats[oppTeam][evt.details.blockedById].blk += 1;
        }
      }
    } else if (evt.kind === 'foul') {
      const foulType = evt.details.foulType ?? 'Personal';
      const classification = getFoulClassification(match.rules, foulType);
      const isCoachOrBench =
        foulType === 'Coach/Bench technical' || Boolean(evt.details.foulAttribution);

      if (!isCoachOrBench && classification.teamFoul) {
        teamFoulsByPeriod[team][evt.period] = (teamFoulsByPeriod[team][evt.period] ?? 0) + 1;
        if (evt.clockSeconds <= 120) {
          lastTwoMinutesFoulsByPeriod[team][evt.period] =
            (lastTwoMinutesFoulsByPeriod[team][evt.period] ?? 0) + 1;
        }
      }
      if (evt.playerId && playerStats[team][evt.playerId] && !isCoachOrBench) {
        const ps = playerStats[team][evt.playerId];
        if (classification.technicalFoul) {
          ps.technicalFouls += 1;
        } else if (classification.personalFoul) {
          ps.fouls += 1;
          if (foulType === 'Flagrant 1') ps.flagrant1Fouls += 1;
          if (foulType === 'Flagrant 2') ps.flagrant2Fouls += 1;
          if (foulType === 'Unsportsmanlike') ps.unsportsmanlikeFouls += 1;
          if (classification.disqualifyingFoul) ps.disqualifyingFoul = true;
        }
        ps.disqualified = evaluatePlayerDisqualification(match.rules, {
          personalFouls: ps.fouls,
          technicalFouls: ps.technicalFouls,
          flagrant1Fouls: ps.flagrant1Fouls,
          flagrant2Fouls: ps.flagrant2Fouls,
          unsportsmanlikeFouls: ps.unsportsmanlikeFouls,
          disqualifyingFoul: ps.disqualifyingFoul,
        });
      }
    } else if (evt.kind === 'stat') {
      if (evt.playerId && playerStats[team][evt.playerId]) {
        const ps = playerStats[team][evt.playerId];
        if (evt.details.statKind === 'reb') {
          ps.reb += 1;
          if (evt.details.reboundType === 'offensive') ps.offensiveReb += 1;
          else if (evt.details.reboundType === 'defensive') ps.defensiveReb += 1;
        } else if (evt.details.statKind === 'stl') {
          ps.stl += 1;
        } else if (evt.details.statKind === 'blk') {
          ps.blk += 1;
        } else if (evt.details.statKind === 'turnover') {
          ps.turnover += 1;
        }
      }
    } else if (evt.kind === 'timeout') {
      timeoutsUsed[team] += 1;
    } else if (evt.kind === 'substitution') {
      const outId = evt.details.playerOutId;
      const inId = evt.details.playerInId;
      if (outId && playerStats[team][outId]) {
        accrueMinutes(team, outId, evt.period, evt.clockSeconds);
        playerStats[team][outId].onCourt = false;
      }
      if (inId && playerStats[team][inId]) {
        playerStats[team][inId].onCourt = true;
        enteredAt[team][inId] = { period: evt.period, clockSeconds: evt.clockSeconds };
      }
    }
  }

  // Accrue remaining minutes for players currently on court up to the match's current clock
  const currentPeriod = match.quarter || 1;
  const currentClock = match.status === 'Completed' ? 0 : match.clockSeconds;
  (['a', 'b'] as const).forEach((side) => {
    Object.keys(enteredAt[side]).forEach((playerId) => {
      accrueMinutes(side, playerId, currentPeriod, currentClock);
    });
  });

  const penaltyByTeam: Record<TeamId, FoulPenaltyState> = {
    a: isTeamInPenalty(
      match.rules,
      teamFoulsByPeriod.a[currentPeriod] ?? 0,
      lastTwoMinutesFoulsByPeriod.a[currentPeriod] ?? 0,
      match.clockSeconds
    ),
    b: isTeamInPenalty(
      match.rules,
      teamFoulsByPeriod.b[currentPeriod] ?? 0,
      lastTwoMinutesFoulsByPeriod.b[currentPeriod] ?? 0,
      match.clockSeconds
    ),
  };

  return {
    scores,
    quarterScores,
    teamFoulsByPeriod,
    lastTwoMinutesFoulsByPeriod,
    penaltyByTeam,
    timeoutsUsed,
    playerStats,
    activeEvents,
  };
}
