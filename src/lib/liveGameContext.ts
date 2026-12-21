import { createContext } from 'react';
import type {
  FoulType,
  Match,
  MatchEvent,
  MatchEventDetails,
  MatchStatus,
  Player,
  Team,
  TeamId,
} from '../data/types';
import type { ComputedMatchState } from './eventEngine';

export interface LiveGameSession {
  match: Match;
  teams: Record<TeamId, Team>;
  rosters: Record<TeamId, Player[]>;
  computed: ComputedMatchState;
  matchEvents: MatchEvent[];
  clockRunning: boolean;
  toggleClock: () => void;
  resetGameClock: () => void;
  adjustGameClock: (deltaSeconds: number) => void;
  resetShotClock: (seconds?: number) => void;
  setQuarter: (q: number) => void;
  setMatchStatus: (status: MatchStatus) => void;
  setPossession: (teamId: TeamId) => void;
  recordShot: (params: {
    teamId: TeamId;
    playerId: string;
    playerName: string;
    points: 1 | 2 | 3;
    made: boolean;
    blocked?: boolean;
    blockedById?: string;
    blockedByName?: string;
    x: number;
    y: number;
    zoneId?: number;
    assistById?: string;
    assistName?: string;
  }) => void;
  recordPass: (params: {
    teamId: TeamId;
    passerId: string;
    passerName: string;
    receiverId: string;
    receiverName: string;
    origin: { x: number; y: number };
    destination: { x: number; y: number };
  }) => void;
  recordFoul: (params: {
    teamId: TeamId;
    playerId?: string;
    playerName?: string;
    foulType: FoulType;
    attribution?: 'coach' | 'bench';
  }) => void;
  recordViolation: (params: {
    teamId: TeamId;
    playerId?: string;
    playerName?: string;
    violationType: string;
  }) => void;
  recordStat: (params: {
    teamId: TeamId;
    playerId: string;
    playerName: string;
    statKind: 'reb' | 'stl' | 'blk' | 'turnover';
    reboundType?: 'offensive' | 'defensive';
  }) => void;
  recordSubstitution: (params: {
    teamId: TeamId;
    playerOutId: string;
    playerOutName: string;
    playerInId: string;
    playerInName: string;
  }) => void;
  recordTimeout: (teamId: TeamId) => void;
  recordJumpBall: (winnerTeamId: TeamId) => void;
  undoLast: () => void;
  editEvent: (eventId: string, patch: Partial<MatchEventDetails>, note?: string) => void;
  restoreEvent: (eventId: string) => void;
}

export const LiveGameContext = createContext<LiveGameSession | null>(null);
