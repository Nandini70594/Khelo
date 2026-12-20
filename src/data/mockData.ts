import type { Competition, HistorySeason, Match, MatchEvent, Player, Team } from './types';

export const teamA = 'Metro Titans';
export const teamB = 'Riverside Kings';

export const teams: Team[] = [
  { id: 't1', name: 'Metro Titans', short: 'MET', color: 'coral', wins: 14, losses: 4, pointsFor: 1621, pointsAgainst: 1489, coach: 'Daniel Okafor', founded: 2011 },
  { id: 't2', name: 'Riverside Kings', short: 'RIV', color: 'steel', wins: 13, losses: 5, pointsFor: 1587, pointsAgainst: 1502, coach: 'Marta Silva', founded: 2008 },
  { id: 't3', name: 'Northside Hawks', short: 'NSH', color: 'coral', wins: 11, losses: 7, pointsFor: 1544, pointsAgainst: 1518, coach: 'Ken Watanabe', founded: 2015 },
  { id: 't4', name: 'Lakeshore Storm', short: 'LKS', color: 'steel', wins: 9, losses: 9, pointsFor: 1498, pointsAgainst: 1501, coach: 'Amara Diallo', founded: 2013 },
  { id: 't5', name: 'Summit Eagles', short: 'SUM', color: 'coral', wins: 7, losses: 11, pointsFor: 1466, pointsAgainst: 1520, coach: 'Pavel Novak', founded: 2017 },
  { id: 't6', name: 'Union Rovers', short: 'UNI', color: 'steel', wins: 5, losses: 13, pointsFor: 1402, pointsAgainst: 1556, coach: 'Grace Mensah', founded: 2010 },
];

export const players: Player[] = [
  { id: 'p1', name: 'Jordan Reyes', teamId: 't1', number: 7, position: 'PG', height: '1.88 m', age: 26, ppg: 21.4, rpg: 4.2, apg: 7.8 },
  { id: 'p2', name: 'Marcus Bell', teamId: 't1', number: 12, position: 'SG', height: '1.96 m', age: 24, ppg: 18.1, rpg: 5.0, apg: 3.4 },
  { id: 'p3', name: 'Ivan Petrov', teamId: 't1', number: 23, position: 'SF', height: '2.01 m', age: 28, ppg: 15.6, rpg: 6.8, apg: 2.2 },
  { id: 'p4', name: 'Deshawn Carter', teamId: 't1', number: 34, position: 'PF', height: '2.06 m', age: 29, ppg: 13.2, rpg: 8.9, apg: 1.6 },
  { id: 'p5', name: 'Tomás Ferreira', teamId: 't1', number: 55, position: 'C', height: '2.11 m', age: 31, ppg: 11.8, rpg: 10.4, apg: 1.1 },
  { id: 'p6', name: 'Andre Owens', teamId: 't2', number: 4, position: 'PG', height: '1.91 m', age: 25, ppg: 20.2, rpg: 3.8, apg: 8.4 },
  { id: 'p7', name: 'Luka Maric', teamId: 't2', number: 9, position: 'SG', height: '1.97 m', age: 23, ppg: 17.4, rpg: 4.6, apg: 2.9 },
  { id: 'p8', name: 'Samuel Nkemdi', teamId: 't2', number: 21, position: 'SF', height: '2.00 m', age: 27, ppg: 16.0, rpg: 7.2, apg: 2.5 },
  { id: 'p9', name: 'Hiro Tanaka', teamId: 't2', number: 33, position: 'PF', height: '2.04 m', age: 30, ppg: 12.6, rpg: 8.1, apg: 1.8 },
  { id: 'p10', name: 'Omar Haddad', teamId: 't2', number: 44, position: 'C', height: '2.09 m', age: 28, ppg: 10.9, rpg: 9.7, apg: 1.0 },
];

export const competitions: Competition[] = [
  { id: 'c1', name: 'Khelo Premier League', season: '2026-27', teams: 6, status: 'Live', location: 'Metro Arena' },
  { id: 'c2', name: 'National Cup', season: '2026-27', teams: 16, status: 'Upcoming', location: 'Central Complex' },
  { id: 'c3', name: 'City Invitational', season: '2026', teams: 8, status: 'Completed', location: 'Riverside Hall' },
  { id: 'c4', name: 'Winter Showcase', season: '2025-26', teams: 12, status: 'Completed', location: 'Metro Arena' },
];

export const matches: Match[] = [
  { id: 'm1', home: 'Metro Titans', away: 'Riverside Kings', homeScore: 78, awayScore: 74, date: '2026-12-20', time: '19:30', venue: 'Metro Arena', status: 'Live', quarter: 3, competition: 'Khelo Premier League' },
  { id: 'm2', home: 'Northside Hawks', away: 'Summit Eagles', homeScore: 0, awayScore: 0, date: '2026-12-21', time: '18:00', venue: 'Northside Gym', status: 'Scheduled', quarter: 0, competition: 'Khelo Premier League' },
  { id: 'm3', home: 'Lakeshore Storm', away: 'Union Rovers', homeScore: 0, awayScore: 0, date: '2026-12-22', time: '20:15', venue: 'Lakeshore Center', status: 'Scheduled', quarter: 0, competition: 'Khelo Premier League' },
  { id: 'm4', home: 'Metro Titans', away: 'Northside Hawks', homeScore: 96, awayScore: 88, date: '2026-12-14', time: '19:30', venue: 'Metro Arena', status: 'Final', quarter: 4, competition: 'Khelo Premier League' },
  { id: 'm5', home: 'Riverside Kings', away: 'Lakeshore Storm', homeScore: 84, awayScore: 79, date: '2026-12-13', time: '18:00', venue: 'Riverside Hall', status: 'Final', quarter: 4, competition: 'Khelo Premier League' },
  { id: 'm6', home: 'Summit Eagles', away: 'Union Rovers', homeScore: 71, awayScore: 77, date: '2026-12-07', time: '17:45', venue: 'Summit Court', status: 'Final', quarter: 4, competition: 'Khelo Premier League' },
];

export const liveEvents: MatchEvent[] = [
  { id: 'e1', teamId: 'b', time: 'Q1 10:12', type: '2PT', label: 'Andre Owens', points: 2 },
  { id: 'e2', teamId: 'a', time: 'Q1 09:44', type: '3PT', label: 'Jordan Reyes', points: 3 },
  { id: 'e3', teamId: 'a', time: 'Q1 08:20', type: '2PT', label: 'Tomás Ferreira', points: 2 },
  { id: 'e4', teamId: 'b', time: 'Q1 07:58', type: 'FT', label: 'Luka Maric', points: 1 },
  { id: 'e5', teamId: 'b', time: 'Q2 09:02', type: 'Foul', label: 'Hiro Tanaka', points: 0 },
  { id: 'e6', teamId: 'a', time: 'Q2 07:31', type: '3PT', label: 'Marcus Bell', points: 3 },
  { id: 'e7', teamId: 'b', time: 'Q2 05:10', type: 'Timeout', label: 'Coach Silva', points: 0 },
  { id: 'e8', teamId: 'a', time: 'Q2 02:47', type: '2PT', label: 'Deshawn Carter', points: 2 },
  { id: 'e9', teamId: 'b', time: 'Q3 08:55', type: '2PT', label: 'Samuel Nkemdi', points: 2 },
  { id: 'e10', teamId: 'a', time: 'Q3 06:33', type: 'FT', label: 'Jordan Reyes', points: 1 },
];

export const historySeasons: HistorySeason[] = [
  { id: 'h1', season: '2025-26', champion: 'Metro Titans', runnerUp: 'Riverside Kings', finalScore: '92 – 87', mvp: 'Jordan Reyes', gamesPlayed: 32 },
  { id: 'h2', season: '2024-25', champion: 'Riverside Kings', runnerUp: 'Northside Hawks', finalScore: '80 – 76', mvp: 'Andre Owens', gamesPlayed: 30 },
  { id: 'h3', season: '2023-24', champion: 'Metro Titans', runnerUp: 'Lakeshore Storm', finalScore: '88 – 81', mvp: 'Ivan Petrov', gamesPlayed: 30 },
  { id: 'h4', season: '2022-23', champion: 'Northside Hawks', runnerUp: 'Metro Titans', finalScore: '75 – 73', mvp: 'Kenji Sato', gamesPlayed: 28 },
  { id: 'h5', season: '2021-22', champion: 'Metro Titans', runnerUp: 'Summit Eagles', finalScore: '94 – 83', mvp: 'Deshawn Carter', gamesPlayed: 28 },
];

export const analyticsScoring = {
  labels: ['MT', 'TU', 'WD', 'TH', 'FR', 'SA', 'SU'],
  teamA: [22, 28, 19, 31, 24, 27, 25],
  teamB: [18, 24, 26, 21, 29, 22, 30],
};

export const analyticsQuarters = [
  { label: 'Q1', a: 20, b: 18 },
  { label: 'Q2', a: 24, b: 22 },
  { label: 'Q3', a: 18, b: 21 },
  { label: 'Q4', a: 16, b: 13 },
];
