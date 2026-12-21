import type { Match, MatchEvent, MatchPlayerSnapshot, TeamId } from '../data/types';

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
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  turnover: number;
  fouls: number;
  technicalFouls: number;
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
  timeoutsUsed: Record<TeamId, number>;
  playerStats: Record<TeamId, Record<string, ComputedPlayerStats>>;
  activeEvents: MatchEvent[];
}

export function computeMatchState(match: Match, allEvents: MatchEvent[]): ComputedMatchState {
  const activeEvents = allEvents.filter(
    (e) => e.matchId === match.id && e.status === 'active'
  );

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
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        turnover: 0,
        fouls: 0,
        technicalFouls: 0,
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
      if (made && evt.details.assistById && playerStats[team][evt.details.assistById]) {
        playerStats[team][evt.details.assistById].ast += 1;
      }
      if (evt.details.blocked && evt.details.blockedById) {
        const oppTeam: TeamId = team === 'a' ? 'b' : 'a';
        if (playerStats[oppTeam][evt.details.blockedById]) {
          playerStats[oppTeam][evt.details.blockedById].blk += 1;
        }
      }
    } else if (evt.kind === 'foul') {
      const foulType = evt.details.foulType ?? 'Personal';
      const isCoachOrBench = foulType === 'Coach/Bench technical' || Boolean(evt.details.foulAttribution);
      if (!isCoachOrBench) {
        teamFoulsByPeriod[team][evt.period] = (teamFoulsByPeriod[team][evt.period] ?? 0) + 1;
      }
      if (evt.playerId && playerStats[team][evt.playerId] && !isCoachOrBench) {
        const ps = playerStats[team][evt.playerId];
        ps.fouls += 1;
        if (foulType === 'Technical') ps.technicalFouls += 1;
        if (foulType === 'Unsportsmanlike') ps.unsportsmanlikeFouls += 1;
        if (foulType === 'Disqualifying') ps.disqualifyingFoul = true;
        ps.disqualified =
          ps.disqualifyingFoul ||
          ps.fouls >= match.rules.playerFoulLimit ||
          ps.technicalFouls >= 2 ||
          ps.unsportsmanlikeFouls >= 2 ||
          (ps.technicalFouls >= 1 && ps.unsportsmanlikeFouls >= 1);
      }
    } else if (evt.kind === 'stat') {
      if (evt.playerId && playerStats[team][evt.playerId]) {
        const ps = playerStats[team][evt.playerId];
        if (evt.details.statKind === 'reb') ps.reb += 1;
        else if (evt.details.statKind === 'stl') ps.stl += 1;
        else if (evt.details.statKind === 'blk') ps.blk += 1;
        else if (evt.details.statKind === 'turnover') ps.turnover += 1;
      }
    } else if (evt.kind === 'timeout') {
      timeoutsUsed[team] += 1;
    } else if (evt.kind === 'substitution') {
      const outId = evt.details.playerOutId;
      const inId = evt.details.playerInId;
      if (outId && playerStats[team][outId]) playerStats[team][outId].onCourt = false;
      if (inId && playerStats[team][inId]) playerStats[team][inId].onCourt = true;
    }
  }

  return {
    scores,
    quarterScores,
    teamFoulsByPeriod,
    timeoutsUsed,
    playerStats,
    activeEvents,
  };
}
