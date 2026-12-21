import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  competitions as seedCompetitions,
  matches as seedMatches,
  players as seedPlayers,
  seedEvents,
  teams as seedTeams,
} from '../data/mockData';
import type {
  Competition,
  Match,
  MatchEvent,
  MatchEventDetails,
  MatchOfficials,
  MatchPlayerSnapshot,
  MatchStatus,
  Player,
  RuleSet,
  Team,
  TeamId,
} from '../data/types';
import { computeMatchState } from './eventEngine';
import { deriveAgeFromDob, resolveCompetitionRules } from './rules';
import { loadPersistedDatabase, savePersistedDatabase } from './storage';

export interface CreateMatchInput {
  competitionId: string;
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  venue: string;
  status?: MatchStatus;
  rules?: RuleSet;
  officials?: MatchOfficials;
  rosters?: Record<TeamId, MatchPlayerSnapshot[]>;
  startingFive?: Record<TeamId, string[]>;
}

interface LeagueStore {
  hydrated: boolean;
  teams: Team[];
  players: Player[];
  competitions: Competition[];
  matches: Match[];
  events: MatchEvent[];
  activeMatchId: string | null;
  setActiveMatchId: (id: string | null) => void;
  addTeam: (t: Omit<Team, 'id'>) => Team;
  updateTeam: (id: string, patch: Partial<Team>) => void;
  deleteTeam: (id: string) => void;
  addPlayer: (p: Omit<Player, 'id' | 'age'> & { age?: number }) => Player;
  updatePlayer: (id: string, patch: Partial<Player>) => void;
  deletePlayer: (id: string) => void;
  addMatch: (input: CreateMatchInput) => Match;
  updateMatch: (id: string, patch: Partial<Match>) => void;
  addCompetition: (c: Omit<Competition, 'id'>) => Competition;
  updateCompetition: (id: string, patch: Partial<Competition>) => void;
  addEvent: (event: Omit<MatchEvent, 'id' | 'createdAt' | 'status' | 'auditHistory'>) => MatchEvent;
  undoLastEvent: (matchId: string) => MatchEvent | null;
  editEvent: (eventId: string, detailsPatch: Partial<MatchEventDetails>, note?: string) => void;
  restoreEvent: (eventId: string) => void;
}

const LeagueContext = createContext<LeagueStore | null>(null);

interface StoreState {
  teams: Team[];
  players: Player[];
  competitions: Competition[];
  matches: Match[];
  events: MatchEvent[];
  activeMatchId: string | null;
}

const initialSeed: StoreState = {
  teams: seedTeams,
  players: seedPlayers,
  competitions: seedCompetitions,
  matches: seedMatches,
  events: seedEvents,
  activeMatchId: seedMatches.find((m) => m.status === 'Live')?.id ?? seedMatches[0]?.id ?? null,
};

function recalcMatchScores(matches: Match[], events: MatchEvent[], targetMatchId: string): Match[] {
  return matches.map((m) => {
    if (m.id !== targetMatchId) return m;
    const computed = computeMatchState(m, events);
    return {
      ...m,
      homeScore: computed.scores.a,
      awayScore: computed.scores.b,
    };
  });
}

function LeagueProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<StoreState>(initialSeed);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadPersistedDatabase().then((persisted) => {
      if (!mounted) return;
      if (persisted && persisted.teams?.length > 0) {
        setStore({
          teams: persisted.teams,
          players: persisted.players,
          competitions: persisted.competitions,
          matches: persisted.matches,
          events: persisted.events ?? [],
          activeMatchId: persisted.activeMatchId ?? persisted.matches[0]?.id ?? null,
        });
      }
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void savePersistedDatabase({
      version: 1,
      ...store,
    });
  }, [store, hydrated]);

  const value = useMemo<LeagueStore>(
    () => ({
      hydrated,
      ...store,
      setActiveMatchId: (id) => setStore((s) => ({ ...s, activeMatchId: id })),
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
        const age = p.dob ? deriveAgeFromDob(p.dob) : (p.age ?? 0);
        const player: Player = { ...p, age, id: `p${Date.now()}` };
        setStore((s) => ({ ...s, players: [...s.players, player] }));
        return player;
      },
      updatePlayer: (id, patch) =>
        setStore((s) => ({
          ...s,
          players: s.players.map((p) => {
            if (p.id !== id) return p;
            const nextDob = patch.dob ?? p.dob;
            const nextAge = patch.dob ? deriveAgeFromDob(nextDob) : (patch.age ?? p.age);
            return { ...p, ...patch, age: nextAge };
          }),
        })),
      deletePlayer: (id) =>
        setStore((s) => ({ ...s, players: s.players.filter((p) => p.id !== id) })),
      addMatch: (input) => {
        const comp = store.competitions.find((c) => c.id === input.competitionId) ?? store.competitions[0];
        const home = store.teams.find((t) => t.id === input.homeTeamId) ?? store.teams[0];
        const away = store.teams.find((t) => t.id === input.awayTeamId) ?? store.teams[1];
        const rules = input.rules ?? resolveCompetitionRules(comp);

        const buildRoster = (teamId: string): MatchPlayerSnapshot[] =>
          store.players
            .filter((p) => p.teamId === teamId)
            .map((p, idx) => ({
              playerId: p.id,
              name: p.name,
              number: p.number,
              position: p.position,
              collegeIdNumber: p.collegeIdNumber,
              isStarter: idx < 5,
            }));

        const rosters: Record<TeamId, MatchPlayerSnapshot[]> = input.rosters ?? {
          a: buildRoster(home.id),
          b: buildRoster(away.id),
        };
        const startingFive: Record<TeamId, string[]> = input.startingFive ?? {
          a: rosters.a.filter((p) => p.isStarter).slice(0, 5).map((p) => p.playerId),
          b: rosters.b.filter((p) => p.isStarter).slice(0, 5).map((p) => p.playerId),
        };

        const match: Match = {
          id: `m${Date.now()}`,
          competitionId: comp?.id ?? 'c1',
          competition: comp?.name ?? 'Khelo Premier League',
          homeTeamId: home.id,
          awayTeamId: away.id,
          home: home.name,
          away: away.name,
          homeScore: 0,
          awayScore: 0,
          date: input.date,
          time: input.time,
          venue: input.venue,
          status: input.status ?? 'Ready',
          quarter: 1,
          clockSeconds: rules.quarterDurationSeconds,
          shotClockSeconds: rules.shotClockSeconds,
          possession: 'a',
          rules,
          officials: input.officials ?? {
            crewChief: '',
            umpire1: '',
            umpire2: '',
            scorer: '',
            timer: '',
            shotClockOperator: '',
          },
          teamSnapshots: {
            a: {
              teamId: home.id,
              name: home.name,
              short: home.short,
              color: home.color,
              collegeOrAcademy: home.collegeOrAcademy,
              coach: home.coach,
              coachContact: home.coachContact,
            },
            b: {
              teamId: away.id,
              name: away.name,
              short: away.short,
              color: away.color,
              collegeOrAcademy: away.collegeOrAcademy,
              coach: away.coach,
              coachContact: away.coachContact,
            },
          },
          rosters,
          startingFive,
        };

        setStore((s) => ({ ...s, matches: [match, ...s.matches], activeMatchId: match.id }));
        return match;
      },
      updateMatch: (id, patch) =>
        setStore((s) => ({
          ...s,
          matches: s.matches.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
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
      addEvent: (evt) => {
        const now = new Date().toISOString();
        const newEvent: MatchEvent = {
          ...evt,
          id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: now,
          status: 'active',
          auditHistory: [{ timestamp: now, action: 'created' }],
        };
        setStore((s) => {
          const nextEvents = [...s.events, newEvent];
          return {
            ...s,
            events: nextEvents,
            matches: recalcMatchScores(s.matches, nextEvents, evt.matchId),
          };
        });
        return newEvent;
      },
      undoLastEvent: (matchId) => {
        let undone: MatchEvent | null = null;
        const now = new Date().toISOString();
        setStore((s) => {
          const idx = [...s.events]
            .reverse()
            .findIndex((e) => e.matchId === matchId && e.status === 'active');
          if (idx === -1) return s;
          const targetIdx = s.events.length - 1 - idx;
          const nextEvents = s.events.map((e, i) => {
            if (i !== targetIdx) return e;
            undone = {
              ...e,
              status: 'undone',
              auditHistory: [
                ...e.auditHistory,
                { timestamp: now, action: 'undone', note: 'Undone by scorer' },
              ],
            };
            return undone;
          });
          return {
            ...s,
            events: nextEvents,
            matches: recalcMatchScores(s.matches, nextEvents, matchId),
          };
        });
        return undone;
      },
      editEvent: (eventId, detailsPatch, note) => {
        const now = new Date().toISOString();
        setStore((s) => {
          let targetMatchId = '';
          const nextEvents = s.events.map((e) => {
            if (e.id !== eventId) return e;
            targetMatchId = e.matchId;
            return {
              ...e,
              details: { ...e.details, ...detailsPatch },
              auditHistory: [
                ...e.auditHistory,
                {
                  timestamp: now,
                  action: 'edited' as const,
                  previousDetails: e.details as Record<string, unknown>,
                  note: note ?? 'Edited by scorer',
                },
              ],
            };
          });
          return {
            ...s,
            events: nextEvents,
            matches: targetMatchId ? recalcMatchScores(s.matches, nextEvents, targetMatchId) : s.matches,
          };
        });
      },
      restoreEvent: (eventId) => {
        const now = new Date().toISOString();
        setStore((s) => {
          let targetMatchId = '';
          const nextEvents = s.events.map((e) => {
            if (e.id !== eventId) return e;
            targetMatchId = e.matchId;
            return {
              ...e,
              status: 'active' as const,
              auditHistory: [
                ...e.auditHistory,
                { timestamp: now, action: 'restored' as const, note: 'Restored by scorer' },
              ],
            };
          });
          return {
            ...s,
            events: nextEvents,
            matches: targetMatchId ? recalcMatchScores(s.matches, nextEvents, targetMatchId) : s.matches,
          };
        });
      },
    }),
    [store, hydrated]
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
