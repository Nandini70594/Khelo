export type TeamId = 'a' | 'b';

export interface Team {
  id: string;
  name: string;
  short: string;
  color: 'coral' | 'steel';
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  coach: string;
  founded: number;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  number: number;
  position: 'PG' | 'SG' | 'SF' | 'PF' | 'C';
  height: string;
  age: number;
  ppg: number;
  rpg: number;
  apg: number;
}

export interface Competition {
  id: string;
  name: string;
  season: string;
  teams: number;
  status: 'Live' | 'Upcoming' | 'Completed';
  location: string;
}

export interface MatchEvent {
  id: string;
  teamId: TeamId;
  time: string;
  type: '2PT' | '3PT' | 'FT' | 'Foul' | 'Timeout' | 'Quarter';
  label: string;
  points: number;
}

export interface Match {
  id: string;
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  date: string;
  time: string;
  venue: string;
  status: 'Live' | 'Scheduled' | 'Final';
  quarter: number;
  competition: string;
}

export interface HistorySeason {
  id: string;
  season: string;
  champion: string;
  runnerUp: string;
  finalScore: string;
  mvp: string;
  gamesPlayed: number;
}
