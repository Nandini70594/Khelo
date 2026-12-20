import { createContext } from 'react';
import type { Match, Player, Team, TeamId } from '../data/types';
import type { useLiveGame } from './useLiveGame';

export interface LiveGameSession extends ReturnType<typeof useLiveGame> {
  match: Match;
  teams: Record<TeamId, Team>;
  rosters: Record<TeamId, Player[]>;
}

export const LiveGameContext = createContext<LiveGameSession | null>(null);
