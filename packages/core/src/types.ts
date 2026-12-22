export type TeamId = 'a' | 'b';

export type SportType = 'basketball';

export type MatchStatus =
  | 'Scheduled'
  | 'Ready'
  | 'Live'
  | 'Break'
  | 'Completed'
  | 'Abandoned';

export type RulesetStandard = 'NBA' | 'FIBA' | 'CUSTOM';

export interface RuleSet {
  id: string;
  name: string;
  standard: RulesetStandard;
  /** @deprecated Prefer `standard === 'FIBA'`. Kept for backwards compatibility. */
  isOfficialFibaDefault: boolean;
  quartersCount: number;
  quarterDurationSeconds: number;
  overtimeDurationSeconds: number;
  breakDurationSeconds: number;
  halftimeDurationSeconds: number;
  shotClockSeconds: number;
  offensiveReboundShotClockSeconds: number;
  playerFoulLimit: number;
  technicalFoulEjectionLimit: number;
  flagrant1EjectionLimit: number;
  unsportsmanlikeEjectionLimit: number;
  teamFoulBonusLimit: number;
  /** NBA last-2-minute penalty rule: 2nd team foul in final 2:00 triggers bonus. */
  lastTwoMinutesPenaltyEnabled: boolean;
  lastTwoMinutesFoulLimit: number;
  /** Regulation team timeouts (NBA: 7 per game, FIBA: 2 first half / 3 second half). */
  timeoutsTotalRegulation?: number;
  timeoutsFirstHalf: number;
  timeoutsSecondHalf: number;
  timeoutsOvertime: number;
  timeoutDurationSeconds: number;
  shortTimeoutDurationSeconds: number;
  timeoutLongCount: number;
  timeoutShortCount: number;
  timeoutFourthQuarterLimit: number;
  timeoutLastThreeMinutesLimit: number;
  timeoutLastThreeMinutesSeconds: number;
}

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
  sportType?: SportType;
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
  | 'Shooting'
  | 'Offensive'
  | 'Technical'
  | 'Flagrant 1'
  | 'Flagrant 2'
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
  freeThrowIndex?: number;
  freeThrowTotal?: number;
  freeThrowSequenceId?: string;
  assistById?: string;
  assistName?: string;
  receiverId?: string;
  receiverName?: string;
  originZoneId?: number;
  destZoneId?: number;
  passOrigin?: { x: number; y: number };
  passDestination?: { x: number; y: number };
  foulType?: FoulType;
  foulAttribution?: 'coach' | 'bench';
  shootingFoulPoints?: 2 | 3;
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
