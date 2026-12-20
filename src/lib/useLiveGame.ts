import { useEffect, useMemo, useReducer } from 'react';
import type { Player, TeamId } from '../data/types';

export type { TeamId };

export interface PlayerStat {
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
  onCourt: boolean;
}

export interface ShotMarker {
  id: number;
  x: number;
  y: number;
  teamId: TeamId;
  made: boolean;
  points: number;
}

export interface FeedEvent {
  id: number;
  teamId: TeamId;
  clock: string;
  text: string;
}

export interface TeamControl {
  score: number;
  fouls: number;
  timeouts: number;
}

export interface LiveState {
  quarter: number;
  gameClock: number;
  shotClock: number;
  running: boolean;
  possession: TeamId;
  teams: Record<TeamId, TeamControl>;
  stats: Record<string, PlayerStat>;
  markers: ShotMarker[];
  feed: FeedEvent[];
}

export type StatKind = 'reb' | 'stl' | 'blk' | 'turnover' | 'foul';

type Action =
  | { type: 'TICK' }
  | { type: 'TOGGLE_CLOCK' }
  | { type: 'RESET_SHOT' }
  | { type: 'QUARTER'; delta: number }
  | { type: 'POSSESSION'; teamId: TeamId }
  | { type: 'TIMEOUT'; teamId: TeamId }
  | {
      type: 'SHOT';
      teamId: TeamId;
      playerId: string;
      playerName: string;
      assistName?: string;
      assistById?: string;
      points: 1 | 2 | 3;
      made: boolean;
      x: number;
      y: number;
    }
  | { type: 'STAT'; teamId: TeamId; playerId: string; playerName: string; kind: StatKind }
  | { type: 'SUB'; teamId: TeamId; outId: string; inId: string };

export function clockFmt(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const other = (t: TeamId): TeamId => (t === 'a' ? 'b' : 'a');

function initStats(rosters: Record<TeamId, Player[]>): Record<string, PlayerStat> {
  const stats: Record<string, PlayerStat> = {};
  (['a', 'b'] as TeamId[]).forEach((t) => {
    rosters[t].forEach((p, i) => {
      stats[p.id] = {
        pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
        reb: 0, ast: 0, stl: 0, blk: 0, turnover: 0, fouls: 0,
        onCourt: i < 5,
      };
    });
  });
  return stats;
}

function makeInit(rosters: Record<TeamId, Player[]>): LiveState {
  return {
    quarter: 1,
    gameClock: 600,
    shotClock: 24,
    running: false,
    possession: 'a',
    teams: { a: { score: 0, fouls: 0, timeouts: 5 }, b: { score: 0, fouls: 0, timeouts: 5 } },
    stats: initStats(rosters),
    markers: [],
    feed: [],
  };
}

let seq = 1;

function withFeed(state: LiveState, teamId: TeamId, text: string): FeedEvent[] {
  return [{ id: seq++, teamId, clock: clockFmt(state.gameClock), text }, ...state.feed].slice(0, 60);
}

function reducer(state: LiveState, action: Action): LiveState {
  switch (action.type) {
    case 'TICK': {
      if (!state.running) return state;
      const gameClock = Math.max(0, state.gameClock - 0.1);
      const nextShot = Math.max(0, state.shotClock - 0.1);
      const violation = nextShot === 0 && state.shotClock > 0;
      return {
        ...state,
        gameClock,
        shotClock: nextShot,
        feed: violation ? withFeed(state, state.possession, 'Shot clock expired') : state.feed,
      };
    }
    case 'TOGGLE_CLOCK':
      return { ...state, running: !state.running };
    case 'RESET_SHOT':
      return { ...state, shotClock: 24 };
    case 'QUARTER': {
      const quarter = Math.min(4, Math.max(1, state.quarter + action.delta));
      return { ...state, quarter, gameClock: 600, shotClock: 24, running: false };
    }
    case 'POSSESSION':
      return { ...state, possession: action.teamId };
    case 'TIMEOUT': {
      const team = state.teams[action.teamId];
      if (team.timeouts <= 0) return state;
      return {
        ...state,
        running: false,
        teams: { ...state.teams, [action.teamId]: { ...team, timeouts: team.timeouts - 1 } },
        feed: withFeed(state, action.teamId, 'Timeout'),
      };
    }
    case 'SHOT': {
      const { teamId, playerId, playerName, assistName, points, made, x, y } = action;
      const stat = state.stats[playerId];
      const isFt = points === 1;
      const updated: PlayerStat = {
        ...stat,
        pts: stat.pts + (made ? points : 0),
        fga: stat.fga + 1,
        fgm: stat.fgm + (made && !isFt ? 1 : 0),
        tpa: stat.tpa + (points === 3 ? 1 : 0),
        tpm: stat.tpm + (made && points === 3 ? 1 : 0),
        fta: stat.fta + (isFt ? 1 : 0),
        ftm: stat.ftm + (made && isFt ? 1 : 0),
        ast: stat.ast,
      };
      const assist = made && action.assistById ? state.stats[action.assistById] : undefined;
      const stats = {
        ...state.stats,
        [playerId]: updated,
        ...(assist ? { [action.assistById as string]: { ...assist, ast: assist.ast + 1 } } : {}),
      };
      const team = state.teams[teamId];
      const verb = isFt ? (made ? 'makes FT' : 'misses FT') : made ? `makes ${points}PT` : `misses ${points}PT`;
      return {
        ...state,
        stats,
        teams: { ...state.teams, [teamId]: { ...team, score: team.score + (made ? points : 0) } },
        markers: [...state.markers, { id: seq++, x, y, teamId, made, points }],
        shotClock: 24,
        running: made ? false : state.running,
        possession: made ? other(teamId) : state.possession,
        feed: withFeed(state, teamId, `${playerName} ${verb}${made && assistName ? ` (assist: ${assistName})` : ''}${made ? ' — possession changes' : ''}`),
      };
    }
    case 'STAT': {
      const { teamId, playerId, playerName, kind } = action;
      const stat = state.stats[playerId];
      if (kind === 'foul') {
        const team = state.teams[teamId];
        return {
          ...state,
          stats: { ...state.stats, [playerId]: { ...stat, fouls: stat.fouls + 1 } },
          teams: { ...state.teams, [teamId]: { ...team, fouls: team.fouls + 1 } },
          feed: withFeed(state, teamId, `Foul on ${playerName}`),
        };
      }
      const patch: Partial<PlayerStat> =
        kind === 'reb' ? { reb: stat.reb + 1 }
        : kind === 'stl' ? { stl: stat.stl + 1 }
        : kind === 'blk' ? { blk: stat.blk + 1 }
        : { turnover: stat.turnover + 1 };
      return {
        ...state,
        stats: { ...state.stats, [playerId]: { ...stat, ...patch } },
        possession: kind === 'turnover' || kind === 'stl' ? other(teamId) : state.possession,
        feed: withFeed(
          state,
          teamId,
          `${playerName} ${kind === 'reb' ? 'grabs the rebound' : kind === 'stl' ? 'records a steal' : kind === 'blk' ? 'blocks the shot' : kind === 'turnover' ? 'loses the ball (turnover)' : ''}`
        ),
      };
    }
    case 'SUB': {
      const { teamId, outId, inId } = action;
      if (outId === inId) return state;
      return {
        ...state,
        stats: {
          ...state.stats,
          [outId]: { ...state.stats[outId], onCourt: false },
          [inId]: { ...state.stats[inId], onCourt: true },
        },
        feed: withFeed(state, teamId, 'Substitution'),
      };
    }
    default:
      return state;
  }
}

export interface ShotInput {
  teamId: TeamId;
  playerId: string;
  assistBy?: string;
  points: 1 | 2 | 3;
  made: boolean;
  x: number;
  y: number;
}

export function useLiveGame(rosters: Record<TeamId, Player[]>) {
  const rostersKey = useMemo(() => `${rosters.a.map((p) => p.id).join()}|${rosters.b.map((p) => p.id).join()}`, [rosters]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const init = useMemo(() => makeInit(rosters), [rostersKey]);

  const [state, dispatch] = useReducer(reducer, init);

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => dispatch({ type: 'TICK' }), 100);
    return () => window.clearInterval(id);
  }, [state.running]);

  return {
    state,
    toggleClock: () => dispatch({ type: 'TOGGLE_CLOCK' }),
    resetShotClock: () => dispatch({ type: 'RESET_SHOT' }),
    changeQuarter: (delta: number) => dispatch({ type: 'QUARTER', delta }),
    setPossession: (teamId: TeamId) => dispatch({ type: 'POSSESSION', teamId }),
    timeout: (teamId: TeamId) => dispatch({ type: 'TIMEOUT', teamId }),
    recordShot: (input: ShotInput) =>
      dispatch({
        type: 'SHOT',
        ...input,
        playerName: rosters[input.teamId].find((p) => p.id === input.playerId)?.name ?? 'Unknown',
        assistName: input.assistBy ? rosters[input.teamId].find((p) => p.id === input.assistBy)?.name : undefined,
        assistById: input.assistBy,
      }),
    recordStat: (teamId: TeamId, playerId: string, kind: StatKind) =>
      dispatch({
        type: 'STAT',
        teamId,
        playerId,
        kind,
        playerName: rosters[teamId].find((p) => p.id === playerId)?.name ?? 'Unknown',
      }),
    substitute: (teamId: TeamId, outId: string, inId: string) => dispatch({ type: 'SUB', teamId, outId, inId }),
  };
}
