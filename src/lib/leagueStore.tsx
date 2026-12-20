import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  competitions as seedCompetitions,
  matches as seedMatches,
  players as seedPlayers,
  teams as seedTeams,
} from '../data/mockData';
import type { Competition, Match, Player, Team } from '../data/types';

interface LeagueStore {
  teams: Team[];
  players: Player[];
  competitions: Competition[];
  matches: Match[];
  addTeam: (t: Omit<Team, 'id'>) => Team;
  updateTeam: (id: string, patch: Partial<Team>) => void;
  deleteTeam: (id: string) => void;
  addPlayer: (p: Omit<Player, 'id'>) => Player;
  updatePlayer: (id: string, patch: Partial<Player>) => void;
  deletePlayer: (id: string) => void;
  addMatch: (m: Omit<Match, 'id' | 'homeScore' | 'awayScore' | 'quarter' | 'status'>) => Match;
  updateMatch: (id: string, patch: Partial<Match>) => void;
  addCompetition: (c: Omit<Competition, 'id'>) => Competition;
  updateCompetition: (id: string, patch: Partial<Competition>) => void;
}

const LeagueContext = createContext<LeagueStore | null>(null);

const seed = {
  teams: seedTeams,
  players: seedPlayers,
  competitions: seedCompetitions,
  matches: seedMatches,
};

function LeagueProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState(seed);

  const value = useMemo<LeagueStore>(
    () => ({
      ...store,
      addTeam: (t) => {
        const team: Team = { ...t, id: `t${Date.now()}` };
        setStore((s) => ({ ...s, teams: [...s.teams, team] }));
        return team;
      },
      updateTeam: (id, patch) =>
        setStore((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      deleteTeam: (id) =>
        setStore((s) => ({
          ...s,
          teams: s.teams.filter((t) => t.id !== id),
          players: s.players.filter((p) => p.teamId !== id),
        })),
      addPlayer: (p) => {
        const player: Player = { ...p, id: `p${Date.now()}` };
        setStore((s) => ({ ...s, players: [...s.players, player] }));
        return player;
      },
      updatePlayer: (id, patch) =>
        setStore((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deletePlayer: (id) =>
        setStore((s) => ({ ...s, players: s.players.filter((p) => p.id !== id) })),
      addMatch: (m) => {
        const match: Match = { ...m, id: `m${Date.now()}`, homeScore: 0, awayScore: 0, quarter: 0, status: 'Scheduled' };
        setStore((s) => ({ ...s, matches: [match, ...s.matches] }));
        return match;
      },
      updateMatch: (id, patch) =>
        setStore((s) => ({ ...s, matches: s.matches.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      addCompetition: (c) => {
        const competition: Competition = { ...c, id: `c${Date.now()}` };
        setStore((s) => ({ ...s, competitions: [competition, ...s.competitions] }));
        return competition;
      },
      updateCompetition: (id, patch) =>
        setStore((s) => ({
          ...s,
          competitions: s.competitions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
    }),
    [store]
  );

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export function useLeague(): LeagueStore {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error('useLeague must be used within LeagueProvider');
  return ctx;
}

export function teamPlayers(players: Player[], teamId: string): Player[] {
  return players.filter((p) => p.teamId === teamId);
}

export { LeagueProvider };
