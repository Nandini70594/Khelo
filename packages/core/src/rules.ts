import type { Competition, FoulType, RuleSet, ShotZone } from './types';

export const NBA_RULES_REFERENCES = {
  officialRulebook: 'https://official.nba.com/rulebook/',
  scoringAndTiming: 'https://official.nba.com/rule-no-5-scoring-and-timing/',
  foulsAndPenalties: 'https://official.nba.com/rule-no-12-fouls-and-penalties/',
  freeThrows: 'https://official.nba.com/rule-no-13-free-throws/',
  shotClock: 'https://official.nba.com/rule-no-8-shot-clock/',
} as const;

/**
 * Official NBA Rules (Default for Khelo Basketball).
 * Reference: Official Rules of the National Basketball Association,
 * https://official.nba.com/rulebook/
 * - 4 x 12 min regulation quarters (720s each)
 * - 5 min overtime periods (300s each)
 * - 6 personal fouls before disqualification
 * - 2 technical fouls OR 2 flagrant 1 fouls OR 1 flagrant 2 = ejection
 * - Team penalty on the 5th team foul in a quarter, OR 2nd team foul in last 2:00
 * - 24s shot clock; 14s reset on offensive rebound / certain frontcourt fouls
 * - 7 team timeouts in regulation (75s each), 2 per overtime
 * - 4 long timeouts (75s) + 3 short timeouts (20s)
 * - No more than 4 timeouts in the fourth quarter
 * - No more than 2 timeouts in the final 3:00
 */
export const NBA_DEFAULT_RULES: RuleSet = {
  id: 'nba-default',
  name: 'NBA Official Rules',
  standard: 'NBA',
  isOfficialFibaDefault: false,
  quartersCount: 4,
  quarterDurationSeconds: 720,
  overtimeDurationSeconds: 300,
  breakDurationSeconds: 130,
  halftimeDurationSeconds: 900,
  shotClockSeconds: 24,
  offensiveReboundShotClockSeconds: 14,
  playerFoulLimit: 6,
  technicalFoulEjectionLimit: 2,
  flagrant1EjectionLimit: 2,
  unsportsmanlikeEjectionLimit: 2,
  teamFoulBonusLimit: 5,
  lastTwoMinutesPenaltyEnabled: true,
  lastTwoMinutesFoulLimit: 2,
  timeoutsTotalRegulation: 7,
  timeoutsFirstHalf: 4,
  timeoutsSecondHalf: 3,
  timeoutsOvertime: 2,
  timeoutDurationSeconds: 75,
  shortTimeoutDurationSeconds: 20,
  timeoutLongCount: 4,
  timeoutShortCount: 3,
  timeoutFourthQuarterLimit: 4,
  timeoutLastThreeMinutesLimit: 2,
  timeoutLastThreeMinutesSeconds: 180,
};

/**
 * FIBA Official Rules preset — retained for historical match preservation.
 */
export const FIBA_PRESET_RULES: RuleSet = {
  id: 'fiba-default',
  name: 'FIBA Official Rules',
  standard: 'FIBA',
  isOfficialFibaDefault: true,
  quartersCount: 4,
  quarterDurationSeconds: 600,
  overtimeDurationSeconds: 300,
  breakDurationSeconds: 120,
  halftimeDurationSeconds: 900,
  shotClockSeconds: 24,
  offensiveReboundShotClockSeconds: 14,
  playerFoulLimit: 5,
  technicalFoulEjectionLimit: 2,
  flagrant1EjectionLimit: 2,
  unsportsmanlikeEjectionLimit: 2,
  teamFoulBonusLimit: 4,
  lastTwoMinutesPenaltyEnabled: false,
  lastTwoMinutesFoulLimit: 0,
  timeoutsFirstHalf: 2,
  timeoutsSecondHalf: 3,
  timeoutsOvertime: 1,
  timeoutDurationSeconds: 60,
  shortTimeoutDurationSeconds: 60,
  timeoutLongCount: 2,
  timeoutShortCount: 0,
  timeoutFourthQuarterLimit: 0,
  timeoutLastThreeMinutesLimit: 0,
  timeoutLastThreeMinutesSeconds: 0,
};

/** Backwards-compatible alias for historical FIBA matches. */
export const FIBA_DEFAULT_RULES: RuleSet = FIBA_PRESET_RULES;

export function deriveAgeFromDob(dob: string, referenceDate = new Date()): number {
  if (!dob) return 0;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 0;
  let age = referenceDate.getFullYear() - birth.getFullYear();
  const monthDiff = referenceDate.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < birth.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function resolveCompetitionRules(
  competition?: Competition,
  baseRules: RuleSet = NBA_DEFAULT_RULES
): RuleSet {
  if (!competition?.rulesOverride || Object.keys(competition.rulesOverride).length === 0) {
    return { ...baseRules };
  }
  return {
    ...baseRules,
    ...competition.rulesOverride,
    id: `comp-${competition.id}`,
    name: `${competition.name} Rules`,
    standard: 'CUSTOM',
    isOfficialFibaDefault: false,
  };
}

export function formatClockSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function classifyShotZone(points: 1 | 2 | 3, x: number, y: number): ShotZone {
  if (points === 1) return 'Free Throw';
  if (points === 3) return 'Three-Point';
  const inPaintX = x <= 22 || x >= 78;
  const nearBasketY = y >= 30 && y <= 70;
  return inPaintX && nearBasketY ? 'Paint' : 'Mid-Range';
}

export function getPeriodDurationSeconds(rules: RuleSet, period: number): number {
  return period > rules.quartersCount
    ? rules.overtimeDurationSeconds
    : rules.quarterDurationSeconds;
}

export interface FoulPenaltyState {
  inPenalty: boolean;
  reason: 'none' | 'team_foul_limit' | 'last_two_minutes';
}

export interface FoulClassification {
  teamFoul: boolean;
  personalFoul: boolean;
  technicalFoul: boolean;
  disqualifyingFoul: boolean;
}

/**
 * NBA/FIBA foul categories are not interchangeable:
 * technical fouls are not personal/team fouls, while offensive fouls are
 * personal fouls and count toward the team-foul total.
 */
export function getFoulClassification(
  _rules: RuleSet,
  foulType: FoulType
): FoulClassification {
  if (foulType === 'Technical' || foulType === 'Coach/Bench technical') {
    return {
      teamFoul: false,
      personalFoul: false,
      technicalFoul: true,
      disqualifyingFoul: false,
    };
  }

  return {
    teamFoul: true,
    personalFoul: true,
    technicalFoul: false,
    disqualifyingFoul: foulType === 'Disqualifying',
  };
}

/**
 * Evaluates whether a team is currently in the penalty (bonus) state under the active ruleset.
 */
export function isTeamInPenalty(
  rules: RuleSet,
  teamFoulsInPeriod: number,
  lastTwoMinutesFoulsInPeriod = 0,
  clockSeconds = 720
): FoulPenaltyState {
  if (teamFoulsInPeriod >= rules.teamFoulBonusLimit) {
    return { inPenalty: true, reason: 'team_foul_limit' };
  }
  if (
    rules.lastTwoMinutesPenaltyEnabled &&
    clockSeconds <= 120 &&
    lastTwoMinutesFoulsInPeriod >= rules.lastTwoMinutesFoulLimit
  ) {
    return { inPenalty: true, reason: 'last_two_minutes' };
  }
  return { inPenalty: false, reason: 'none' };
}

export interface PlayerFoulCounts {
  personalFouls: number;
  technicalFouls: number;
  flagrant1Fouls: number;
  flagrant2Fouls: number;
  unsportsmanlikeFouls: number;
  disqualifyingFoul: boolean;
}

export function evaluatePlayerDisqualification(
  rules: RuleSet,
  counts: PlayerFoulCounts
): boolean {
  if (counts.disqualifyingFoul || counts.flagrant2Fouls >= 1) return true;
  if (counts.personalFouls >= rules.playerFoulLimit) return true;
  if (counts.technicalFouls >= rules.technicalFoulEjectionLimit) return true;
  if (counts.flagrant1Fouls >= rules.flagrant1EjectionLimit) return true;
  if (counts.unsportsmanlikeFouls >= rules.unsportsmanlikeEjectionLimit) return true;
  // FIBA rule: 1 technical + 1 unsportsmanlike also ejects
  if (
    rules.standard === 'FIBA' &&
    counts.technicalFouls >= 1 &&
    counts.unsportsmanlikeFouls >= 1
  ) {
    return true;
  }
  return false;
}

export type ShotClockResetReason =
  | 'new_possession'
  | 'made_basket'
  | 'offensive_rebound'
  | 'defensive_foul_frontcourt'
  | 'backcourt_foul';

/**
 * Rules-based shot clock reset value (24s standard, 14s on offensive rebound / frontcourt foul when < 14s).
 */
export function getShotClockReset(
  rules: RuleSet,
  reason: ShotClockResetReason,
  currentShotClockSeconds = 0
): number {
  switch (reason) {
    case 'offensive_rebound':
      return rules.offensiveReboundShotClockSeconds;
    case 'defensive_foul_frontcourt':
      return currentShotClockSeconds < rules.offensiveReboundShotClockSeconds
        ? rules.offensiveReboundShotClockSeconds
        : currentShotClockSeconds;
    case 'new_possession':
    case 'made_basket':
    case 'backcourt_foul':
    default:
      return rules.shotClockSeconds;
  }
}

export interface FreeThrowRuleParams {
  foulType: FoulType;
  shootingFoulPoints?: 2 | 3;
  shotMadeOnFoul?: boolean;
  teamInPenalty: boolean;
}

export interface FreeThrowAttempt {
  index: number;
  total: number;
  points: 1;
}

export interface FreeThrowSequence {
  sequenceId: string;
  attempts: FreeThrowAttempt[];
  keepPossessionAfter: boolean;
}

/**
 * Returns the number of free throws awarded for a given foul under the active ruleset.
 */
export function getFreeThrowCountForFoul(
  rules: RuleSet,
  params: FreeThrowRuleParams
): { attempts: number; keepPossessionAfter: boolean } {
  const { foulType, shootingFoulPoints, shotMadeOnFoul, teamInPenalty } = params;

  if (foulType === 'Offensive') {
    return { attempts: 0, keepPossessionAfter: false };
  }
  if (foulType === 'Technical' || foulType === 'Coach/Bench technical') {
    // NBA: 1 technical FT, offended team keeps ball (unless special)
    return { attempts: 1, keepPossessionAfter: true };
  }
  if (foulType === 'Flagrant 1' || foulType === 'Flagrant 2' || foulType === 'Unsportsmanlike' || foulType === 'Disqualifying') {
    return { attempts: 2, keepPossessionAfter: true };
  }
  if (foulType === 'Shooting' && shootingFoulPoints) {
    if (shotMadeOnFoul) return { attempts: 1, keepPossessionAfter: false };
    return { attempts: shootingFoulPoints, keepPossessionAfter: false };
  }
  // Personal non-shooting foul
  if (teamInPenalty) {
    return { attempts: rules.standard === 'NBA' ? 2 : 2, keepPossessionAfter: false };
  }
  return { attempts: 0, keepPossessionAfter: false };
}

export function createFreeThrowSequence(
  sequenceId: string,
  attempts: number,
  keepPossessionAfter: boolean
): FreeThrowSequence {
  const safeAttempts = Math.max(0, Math.floor(attempts));
  return {
    sequenceId,
    keepPossessionAfter,
    attempts: Array.from({ length: safeAttempts }, (_, index) => ({
      index: index + 1,
      total: safeAttempts,
      points: 1,
    })),
  };
}

export function getFreeThrowSequenceForFoul(
  rules: RuleSet,
  sequenceId: string,
  params: FreeThrowRuleParams
): FreeThrowSequence {
  const result = getFreeThrowCountForFoul(rules, params);
  return createFreeThrowSequence(sequenceId, result.attempts, result.keepPossessionAfter);
}

export interface FreeThrowSequenceValidation {
  complete: boolean;
  attempted: number;
  expected: number;
  missingIndices: number[];
}

export function validateFreeThrowSequence(
  events: Array<{
    status: 'active' | 'undone';
    details: {
      points?: 1 | 2 | 3;
      freeThrowSequenceId?: string;
      freeThrowIndex?: number;
      freeThrowTotal?: number;
    };
  }>,
  sequenceId: string,
  expectedAttempts: number
): FreeThrowSequenceValidation {
  const indices = events
    .filter(
      (event) =>
        event.status === 'active' &&
        event.details.points === 1 &&
        event.details.freeThrowSequenceId === sequenceId &&
        typeof event.details.freeThrowIndex === 'number'
    )
    .map((event) => event.details.freeThrowIndex as number);
  const expected = Math.max(0, Math.floor(expectedAttempts));
  const uniqueIndices = [...new Set(indices)];
  const missingIndices = Array.from({ length: expected }, (_, index) => index + 1)
    .filter((index) => !uniqueIndices.includes(index));

  return {
    complete: expected > 0 && missingIndices.length === 0,
    attempted: uniqueIndices.length,
    expected,
    missingIndices,
  };
}

export function getTimeoutAllowanceForPeriod(rules: RuleSet, period: number): number {
  if (period > rules.quartersCount) return rules.timeoutsOvertime;
  if (rules.timeoutsTotalRegulation !== undefined) return rules.timeoutsTotalRegulation;
  const halfBoundary = Math.ceil(rules.quartersCount / 2);
  return period <= halfBoundary ? rules.timeoutsFirstHalf : rules.timeoutsSecondHalf;
}

export interface TimeoutRuleState {
  totalAllowed: number;
  longTimeoutCount: number;
  shortTimeoutCount: number;
  longTimeoutDurationSeconds: number;
  shortTimeoutDurationSeconds: number;
  fourthQuarterLimit: number;
  lastThreeMinutesLimit: number;
  lastThreeMinutesSeconds: number;
}

export function getTimeoutRulesForPeriod(
  rules: RuleSet,
  period: number
): TimeoutRuleState {
  if (period > rules.quartersCount) {
    return {
      totalAllowed: rules.timeoutsOvertime,
      longTimeoutCount: rules.timeoutsOvertime,
      shortTimeoutCount: 0,
      longTimeoutDurationSeconds: rules.timeoutDurationSeconds,
      shortTimeoutDurationSeconds: rules.shortTimeoutDurationSeconds,
      fourthQuarterLimit: 0,
      lastThreeMinutesLimit: 0,
      lastThreeMinutesSeconds: 0,
    };
  }

  const totalAllowed =
    rules.timeoutsTotalRegulation ??
    rules.timeoutsFirstHalf + rules.timeoutsSecondHalf;
  return {
    totalAllowed,
    longTimeoutCount: rules.timeoutLongCount,
    shortTimeoutCount: rules.timeoutShortCount,
    longTimeoutDurationSeconds: rules.timeoutDurationSeconds,
    shortTimeoutDurationSeconds: rules.shortTimeoutDurationSeconds,
    fourthQuarterLimit: rules.timeoutFourthQuarterLimit,
    lastThreeMinutesLimit: rules.timeoutLastThreeMinutesLimit,
    lastThreeMinutesSeconds: rules.timeoutLastThreeMinutesSeconds,
  };
}
