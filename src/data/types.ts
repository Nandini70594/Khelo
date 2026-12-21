export type TeamId = 'a' | 'b';

export type MatchStatus =
  | 'Scheduled'
  | 'Ready'
  | 'Live'
  | 'Break'
  | 'Completed'
  | 'Abandoned';

export interface RuleSet {
  id: string;
  name: string;
  isOfficialFibaDefault: boolean;
  quartersCount: number;
  quarterDurationSeconds: number;
  overtimeDurationSeconds: number;
  breakDurationSeconds: number;
  halftimeDurationSeconds: number;
  shotClockSeconds: number;
  playerFoulLimit: number;
  teamFoulBonusLimit: number;
  timeoutsFirstHalf: number;
  timeoutsSecondHalf: number;
  timeoutsOvertime: number;
}

export const FIBA_DEFAULT_RULES: RuleSet = {
  id: 'fiba-default',
  name: 'FIBA Official Rules',
  isOfficialFibaDefault: true,
  quartersCount: 4,
  quarterDurationSeconds: 600,
  overtimeDurationSeconds: 300,
  breakDurationSeconds: 120,
  halftimeDurationSeconds: 900,
  shotClockSeconds: 24,
  playerFoulLimit: 5,
  teamFoulBonusLimit: 4,
  timeoutsFirstHalf: 2,
  timeoutsSecondHalf: 3,
  timeoutsOvertime: 1,
};

export interface Team {
  id: string;
  name: string;
  short: string;
  color: 'coral' | 'steel';
  collegeOrAcademy: string;
  coach: string;
  coachContact: string;
  contactEmail?: string;
  contactPhone?: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  founded: number;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  number: number;
  position: 'PG' | 'SG' | 'SF' | 'PF' | 'C';
  dob: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  collegeIdNumber: string;
  contact: string;
  height: string;
  weight: string;
  /** Optional, protected, and excluded from all public reports and exports. */
  aadhaar?: string;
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
  rulesOverride?: Partial<RuleSet>;
}

export interface MatchTeamSnapshot {
  teamId: string;
  name: string;
  short: string;
  color: 'coral' | 'steel';
  collegeOrAcademy: string;
  coach: string;
  coachContact: string;
}

export interface MatchPlayerSnapshot {
  playerId: string;
  name: string;
  number: number;
  position: 'PG' | 'SG' | 'SF' | 'PF' | 'C';
  collegeIdNumber: string;
  isStarter: boolean;
}

export interface MatchOfficials {
  crewChief: string;
  umpire1: string;
  umpire2: string;
  scorer: string;
  timer: string;
  shotClockOperator: string;
}

export interface Match {
  id: string;
  competitionId: string;
  competition: string;
  homeTeamId: string;
  awayTeamId: string;
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  date: string;
  time: string;
  venue: string;
  status: MatchStatus;
  quarter: number;
  clockSeconds: number;
  shotClockSeconds: number;
  possession: TeamId;
  rules: RuleSet;
  officials: MatchOfficials;
  teamSnapshots: Record<TeamId, MatchTeamSnapshot>;
  rosters: Record<TeamId, MatchPlayerSnapshot[]>;
  startingFive: Record<TeamId, string[]>;
}

export type MatchEventKind =
  | 'shot'
  | 'pass'
  | 'foul'
  | 'violation'
  | 'stat'
  | 'timeout'
  | 'substitution'
  | 'possession'
  | 'jump_ball'
  | 'period_start'
  | 'period_end';

export type ShotZone = 'Paint' | 'Mid-Range' | 'Three-Point' | 'Free Throw';

export type FoulType =
  | 'Personal'
  | 'Technical'
  | 'Unsportsmanlike'
  | 'Disqualifying'
  | 'Coach/Bench technical';

export interface EventAuditEntry {
  timestamp: string;
  action: 'created' | 'edited' | 'undone' | 'restored';
  previousDetails?: Record<string, unknown>;
  note?: string;
}

export interface MatchEventDetails {
  points?: 1 | 2 | 3;
  made?: boolean;
  blocked?: boolean;
  blockedById?: string;
  blockedByName?: string;
  x?: number;
  y?: number;
  zoneId?: number;
  shotZone?: ShotZone;
  assistById?: string;
  assistName?: string;
  receiverId?: string;
  receiverName?: string;
  passOrigin?: { x: number; y: number };
  passDestination?: { x: number; y: number };
  foulType?: FoulType;
  foulAttribution?: 'coach' | 'bench';
  violationType?: string;
  statKind?: 'reb' | 'stl' | 'blk' | 'turnover';
  reboundType?: 'offensive' | 'defensive';
  playerOutId?: string;
  playerOutName?: string;
  playerInId?: string;
  playerInName?: string;
  possessionAfter?: TeamId;
}

export interface MatchEvent {
  id: string;
  matchId: string;
  kind: MatchEventKind;
  teamId: TeamId;
  playerId?: string;
  playerName?: string;
  period: number;
  clock: string;
  clockSeconds: number;
  createdAt: string;
  status: 'active' | 'undone';
  auditHistory: EventAuditEntry[];
  details: MatchEventDetails;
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
