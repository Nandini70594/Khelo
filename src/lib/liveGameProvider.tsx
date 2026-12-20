import { useMemo, type ReactNode } from 'react';
import type { Match, Team } from '../data/types';
import { useLeague } from './leagueStore';
import { useLiveGame } from './useLiveGame';
import { LiveGameContext } from './liveGameContext';

function getActiveMatch(matches: Match[], leagueTeams: Team[]) {
  const match = matches.find((item) => item.status === 'Live') ?? matches[0];
  if (!match) throw new Error('A match is required to start the live game session.');

  const home = leagueTeams.find((team) => team.name === match.home);
  const away = leagueTeams.find((team) => team.name === match.away);
  if (!home || !away) throw new Error('The active match teams must exist in the league.');
  return { match, teams: { a: home, b: away } };
}

export function LiveGameProvider({ children }: { children: ReactNode }) {
  const { teams, players, matches } = useLeague();
  const active = useMemo(() => getActiveMatch(matches, teams), [matches, teams]);

  const rosters = useMemo(
    () => ({
      a: players.filter((player) => player.teamId === active.teams.a.id),
      b: players.filter((player) => player.teamId === active.teams.b.id),
    }),
    [players, active.teams.a.id, active.teams.b.id]
  );
  const game = useLiveGame(rosters);

  return (
    <LiveGameContext.Provider value={{ ...game, match: active.match, teams: active.teams, rosters }}>
      {children}
    </LiveGameContext.Provider>
  );
}
