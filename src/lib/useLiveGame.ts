import { useEffect, useReducer } from 'react';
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
  eventId: number;
  teamId: TeamId;
  quarter: number;
  clock: string;
  text: string;
}

export interface TeamControl {
  score: number;
  fouls: number;
  timeouts: number;
}

export type FoulType =
  | 'Personal'
  | 'Technical'
  | 'Unsportsmanlike'
  | 'Disqualifying'
  | 'Coach/Bench technical';

export type FoulAttribution = 'coach' | 'bench';

export type ViolationType =
  | 'Travelling'
  | 'Double Dribble'
  | 'Carrying'
  | '3 seconds'
  | '5 seconds'
  | '8 seconds'
  | '24 seconds'
  | 'Backcourt'
  | 'Out of Bounds'
  | 'Kicked Ball'
  | 'Goaltending'
  | 'Basket Interference'
  | 'Other';

interface EventBase {
  id: number;
  teamId: TeamId;
  quarter: number;
  clock: string;
  possessionAfter: TeamId;
}

export interface ShotEvent extends EventBase {
  kind: 'shot';
  playerId: string;
  playerName: string;
  points: 1 | 2 | 3;
  made: boolean;
  x: number;
  y: number;
  assistById?: string;
  assistName?: string;
}

export interface DisciplineEvent extends EventBase {
  kind: 'foul' | 'violation';
  type: FoulType | ViolationType;
  attribution?: FoulAttribution;
  playerId?: string;
  playerName?: string;
}

export interface StatEvent extends EventBase {
  kind: 'stat';
  statKind: 'reb' | 'stl' | 'blk' | 'turnover';
  playerId: string;
  playerName: string;
}

export interface TimeoutEvent extends EventBase {
  kind: 'timeout';
}

export interface SubstitutionEvent extends EventBase {
  kind: 'substitution';
  playerOutId: string;
  playerOutName: string;
  playerInId: string;
  playerInName: string;
}

export interface PossessionEvent extends EventBase {
  kind: 'possession';
}

export type MatchEvent =
  | ShotEvent
  | DisciplineEvent
  | StatEvent
  | TimeoutEvent
  | SubstitutionEvent
  | PossessionEvent;

export type DisciplineEventInput = Omit<DisciplineEvent, 'id' | 'clock'> & {
  id?: number;
  clock?: string;
};

export interface LiveState {
  quarter: number;
  gameClock: number;
  shotClock: number;
  running: boolean;
  possession: TeamId;
  teams: Record<TeamId, TeamControl>;
  teamFoulsByQuarter: Record<number, Record<TeamId, number>>;
  stats: Record<string, PlayerStat>;
  markers: ShotMarker[];
  feed: FeedEvent[];
  events: MatchEvent[];
  disciplineEvents: DisciplineEvent[];
  nextEventId: number;
}

export type StatKind = 'reb' | 'stl' | 'blk' | 'turnover' | 'foul';

export interface ShotInput {
  teamId: TeamId;
  playerId: string;
  assistBy?: string;
  points: 1 | 2 | 3;
  made: boolean;
  x: number;
  y: number;
}

type MatchEventDraft = MatchEvent extends infer Event
  ? Event extends MatchEvent
    ? Omit<Event, 'id' | 'quarter' | 'clock'> & { quarter?: number; clock?: string }
    : never
  : never;

type Action =
  | { type: 'TICK' }
  | { type: 'TOGGLE_CLOCK' }
  | { type: 'RESET_SHOT' }
  | { type: 'QUARTER'; delta: number }
  | { type: 'POSSESSION'; teamId: TeamId }
  | { type: 'TIMEOUT'; teamId: TeamId }
  | { type: 'SHOT'; input: ShotInput }
  | { type: 'STAT'; teamId: TeamId; playerId: string; kind: StatKind }
  | { type: 'SUB'; teamId: TeamId; outId: string; inId: string }
  | { type: 'SAVE_DISCIPLINE'; event: DisciplineEventInput }
  | { type: 'APPEND'; event: MatchEventDraft }
  | { type: 'EDIT_EVENT'; event: MatchEvent }
  | { type: 'UNDO_EVENT'; id: number }
  | { type: 'RESET' };

export const foulTypes: FoulType[] = [
  'Personal',
  'Technical',
  'Unsportsmanlike',
  'Disqualifying',
  'Coach/Bench technical',
];

export const violationTypes: ViolationType[] = [
  'Travelling',
  'Double Dribble',
  'Carrying',
  '3 seconds',
  '5 seconds',
  '8 seconds',
  '24 seconds',
  'Backcourt',
  'Out of Bounds',
  'Kicked Ball',
  'Goaltending',
  'Basket Interference',
  'Other',
];

export function periodLabel(period: number): string {
  return period <= 4 ? `Q${period}` : `OT${period - 4}`;
}

export function clockFmt(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const other = (teamId: TeamId): TeamId => teamId === 'a' ? 'b' : 'a';

function initStats(rosters: Record<TeamId, Player[]>): Record<string, PlayerStat> {
  const stats: Record<string, PlayerStat> = {};
  (['a', 'b'] as TeamId[]).forEach((teamId) => {
    rosters[teamId].forEach((player, index) => {
      stats[player.id] = {
        pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
        reb: 0, ast: 0, stl: 0, blk: 0, turnover: 0, fouls: 0,
        onCourt: index < 5,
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
    teamFoulsByQuarter: { 1: { a: 0, b: 0 } },
    stats: initStats(rosters),
    markers: [],
    feed: [],
    events: [],
    disciplineEvents: [],
    nextEventId: 1,
  };
}

function eventText(event: MatchEvent): string {
  if (event.kind === 'shot') {
    return `${event.playerName} ${event.made ? 'makes' : 'misses'} ${event.points}PT`;
  }
  if (event.kind === 'foul' || event.kind === 'violation') {
    const subject = event.playerName
      ? `${event.playerName} — `
      : event.attribution
        ? `${event.attribution === 'coach' ? 'Coach' : 'Bench'} — `
        : '';
    const restart = event.kind === 'violation'
      ? event.type === 'Other'
        ? ' · restart unchanged'
        : ` · restart: Team ${event.possessionAfter.toUpperCase()}`
      : '';
    return `${subject}${event.type} ${event.kind}${restart}`;
  }
  if (event.kind === 'stat') {
    const descriptions = {
      reb: 'grabs the rebound',
      stl: 'records a steal',
      blk: 'blocks the shot',
      turnover: 'loses the ball (turnover)',
    };
    return `${event.playerName} ${descriptions[event.statKind]}`;
  }
  if (event.kind === 'timeout') return 'Timeout';
  if (event.kind === 'substitution') return `${event.playerOutName} replaced by ${event.playerInName}`;
  return `Possession set to Team ${event.possessionAfter.toUpperCase()}`;
}

function rebuildState(
  state: LiveState,
  events: MatchEvent[],
  rosters: Record<TeamId, Player[]>,
  nextEventId = state.nextEventId,
): LiveState {
  const stats = initStats(rosters);
  const teams: Record<TeamId, TeamControl> = {
    a: { score: 0, fouls: 0, timeouts: 5 },
    b: { score: 0, fouls: 0, timeouts: 5 },
  };
  const teamFoulsByQuarter: Record<number, Record<TeamId, number>> = {};
  const markers: ShotMarker[] = [];

  for (let quarter = 1; quarter <= Math.max(4, state.quarter); quarter += 1) {
    teamFoulsByQuarter[quarter] = { a: 0, b: 0 };
  }

  events.forEach((event) => {
    if (event.kind === 'shot') {
      const shooter = stats[event.playerId];
      if (shooter) {
        const isFreeThrow = event.points === 1;
        shooter.fga += isFreeThrow ? 0 : 1;
        shooter.fgm += event.made && !isFreeThrow ? 1 : 0;
        shooter.tpa += event.points === 3 ? 1 : 0;
        shooter.tpm += event.made && event.points === 3 ? 1 : 0;
        shooter.fta += isFreeThrow ? 1 : 0;
        shooter.ftm += event.made && isFreeThrow ? 1 : 0;
        shooter.pts += event.made ? event.points : 0;
      }
      if (event.made) teams[event.teamId].score += event.points;
      if (event.made && event.assistById && stats[event.assistById]) {
        stats[event.assistById].ast += 1;
      }
      markers.push({
        id: event.id,
        x: event.x,
        y: event.y,
        teamId: event.teamId,
        made: event.made,
        points: event.points,
      });
    } else if (event.kind === 'foul') {
      teamFoulsByQuarter[event.quarter] ??= { a: 0, b: 0 };
      teamFoulsByQuarter[event.quarter][event.teamId] += 1;
      if (event.playerId && stats[event.playerId]) stats[event.playerId].fouls += 1;
    } else if (event.kind === 'stat') {
      const player = stats[event.playerId];
      if (player) {
        if (event.statKind === 'reb') player.reb += 1;
        if (event.statKind === 'stl') player.stl += 1;
        if (event.statKind === 'blk') player.blk += 1;
        if (event.statKind === 'turnover') player.turnover += 1;
      }
    } else if (event.kind === 'timeout') {
      teams[event.teamId].timeouts = Math.max(0, teams[event.teamId].timeouts - 1);
    } else if (event.kind === 'substitution') {
      if (stats[event.playerOutId]) stats[event.playerOutId].onCourt = false;
      if (stats[event.playerInId]) stats[event.playerInId].onCourt = true;
    }
  });

  teams.a.fouls = teamFoulsByQuarter[state.quarter]?.a ?? 0;
  teams.b.fouls = teamFoulsByQuarter[state.quarter]?.b ?? 0;
  const possession = events.length > 0 ? events[events.length - 1].possessionAfter : 'a';
  const feed = events.slice(-60).reverse().map((event) => ({
    id: event.id,
    eventId: event.id,
    teamId: event.teamId,
    quarter: event.quarter,
    clock: event.clock,
    text: eventText(event),
  }));

  return {
    ...state,
    events,
    disciplineEvents: events.filter((event): event is DisciplineEvent =>
      event.kind === 'foul' || event.kind === 'violation'
    ),
    stats,
    teams,
    teamFoulsByQuarter,
    markers,
    feed,
    possession,
    nextEventId,
  };
}

function appendEvent(
  state: LiveState,
  draft: MatchEventDraft,
  rosters: Record<TeamId, Player[]>,
): LiveState {
  const event = {
    ...draft,
    id: state.nextEventId,
    quarter: draft.quarter ?? state.quarter,
    clock: draft.clock ?? clockFmt(state.gameClock),
  } as MatchEvent;
  return rebuildState(state, [...state.events, event], rosters, state.nextEventId + 1);
}

function saveDiscipline(
  state: LiveState,
  input: DisciplineEventInput,
  rosters: Record<TeamId, Player[]>,
): LiveState {
  const existing = input.id === undefined
    ? undefined
    : state.events.find((event) => event.id === input.id);
  const event: DisciplineEvent = {
    ...input,
    id: existing?.id ?? input.id ?? state.nextEventId,
    clock: input.clock ?? clockFmt(state.gameClock),
  };
  const events = existing
    ? state.events.map((item) => item.id === event.id ? event : item)
    : [...state.events, event];
  return rebuildState(state, events, rosters, existing ? state.nextEventId : state.nextEventId + 1);
}

function reducer(
  state: LiveState,
  action: Action,
  rosters: Record<TeamId, Player[]>,
): LiveState {
  switch (action.type) {
    case 'TICK': {
      if (!state.running) return state;
      const gameClock = Math.max(0, state.gameClock - 0.1);
      const shotClock = Math.max(0, state.shotClock - 0.1);
      const updated = { ...state, gameClock, shotClock };
      if (shotClock === 0 && state.shotClock > 0) {
        return appendEvent(updated, {
          kind: 'violation',
          type: '24 seconds',
          teamId: state.possession,
          possessionAfter: other(state.possession),
        }, rosters);
      }
      return updated;
    }
    case 'TOGGLE_CLOCK':
      return { ...state, running: !state.running };
    case 'RESET_SHOT':
      return { ...state, shotClock: 24 };
    case 'QUARTER': {
      const quarter = Math.max(1, state.quarter + action.delta);
      const gameClock = quarter <= 4 ? 600 : 300;
      return rebuildState({ ...state, quarter, gameClock, shotClock: 24, running: false }, state.events, rosters);
    }
    case 'POSSESSION':
      return appendEvent(state, {
        kind: 'possession',
        teamId: action.teamId,
        possessionAfter: action.teamId,
      }, rosters);
    case 'TIMEOUT': {
      if (state.teams[action.teamId].timeouts <= 0) return state;
      const updated = appendEvent(state, {
        kind: 'timeout',
        teamId: action.teamId,
        possessionAfter: state.possession,
      }, rosters);
      return { ...updated, running: false };
    }
    case 'SHOT': {
      const { teamId, playerId, assistBy, points, made, x, y } = action.input;
      const player = rosters[teamId].find((item) => item.id === playerId);
      const assist = assistBy ? rosters[teamId].find((item) => item.id === assistBy) : undefined;
      const updated = appendEvent(state, {
        kind: 'shot',
        teamId,
        playerId,
        playerName: player?.name ?? 'Unknown',
        points,
        made,
        x,
        y,
        assistById: assist?.id,
        assistName: assist?.name,
        possessionAfter: made ? other(teamId) : state.possession,
      }, rosters);
      return made ? { ...updated, running: false } : updated;
    }
    case 'STAT': {
      if (action.kind === 'foul') {
        const player = rosters[action.teamId].find((item) => item.id === action.playerId);
        return saveDiscipline(state, {
          kind: 'foul',
          type: 'Personal',
          teamId: action.teamId,
          playerId: action.playerId,
          playerName: player?.name ?? 'Unknown',
          quarter: state.quarter,
          possessionAfter: state.possession,
        }, rosters);
      }
      const player = rosters[action.teamId].find((item) => item.id === action.playerId);
      return appendEvent(state, {
        kind: 'stat',
        statKind: action.kind,
        teamId: action.teamId,
        playerId: action.playerId,
        playerName: player?.name ?? 'Unknown',
        possessionAfter: action.kind === 'turnover' || action.kind === 'stl'
          ? other(action.teamId)
          : state.possession,
      }, rosters);
    }
    case 'SUB': {
      if (action.outId === action.inId) return state;
      const playerOut = rosters[action.teamId].find((player) => player.id === action.outId);
      const playerIn = rosters[action.teamId].find((player) => player.id === action.inId);
      if (!playerOut || !playerIn) return state;
      return appendEvent(state, {
        kind: 'substitution',
        teamId: action.teamId,
        playerOutId: playerOut.id,
        playerOutName: playerOut.name,
        playerInId: playerIn.id,
        playerInName: playerIn.name,
        possessionAfter: state.possession,
      }, rosters);
    }
    case 'SAVE_DISCIPLINE':
      return saveDiscipline(state, action.event, rosters);
    case 'APPEND':
      return appendEvent(state, action.event, rosters);
    case 'EDIT_EVENT': {
      if (!state.events.some((event) => event.id === action.event.id)) return state;
      return rebuildState(
        state,
        state.events.map((event) => event.id === action.event.id ? action.event : event),
        rosters,
      );
    }
    case 'UNDO_EVENT':
      return rebuildState(state, state.events.filter((event) => event.id !== action.id), rosters);
    case 'RESET':
      return makeInit(rosters);
    default:
      return state;
  }
}

export function useLiveGame(rosters: Record<TeamId, Player[]>) {
  const rostersKey = JSON.stringify((['a', 'b'] as TeamId[]).map((teamId) =>
    rosters[teamId].map((player) => [player.id, player.name, player.number])
  ));
  const [state, dispatch] = useReducer(
    (current: LiveState, action: Action) => reducer(current, action, rosters),
    rosters,
    makeInit
  );

  useEffect(() => {
    dispatch({ type: 'RESET' });
  }, [rostersKey]);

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
    recordShot: (input: ShotInput) => dispatch({ type: 'SHOT', input }),
    recordStat: (teamId: TeamId, playerId: string, kind: StatKind) =>
      dispatch({ type: 'STAT', teamId, playerId, kind }),
    saveDiscipline: (event: DisciplineEventInput) => dispatch({ type: 'SAVE_DISCIPLINE', event }),
    editEvent: (event: MatchEvent) => dispatch({ type: 'EDIT_EVENT', event }),
    undoEvent: (id: number) => dispatch({ type: 'UNDO_EVENT', id }),
    undoDiscipline: (id: number) => dispatch({ type: 'UNDO_EVENT', id }),
    substitute: (teamId: TeamId, outId: string, inId: string) => dispatch({ type: 'SUB', teamId, outId, inId }),
  };
}
