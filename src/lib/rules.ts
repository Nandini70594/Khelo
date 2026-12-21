import { FIBA_DEFAULT_RULES, type Competition, type RuleSet, type ShotZone } from '../data/types';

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

export function resolveCompetitionRules(competition?: Competition): RuleSet {
  if (!competition?.rulesOverride) {
    return { ...FIBA_DEFAULT_RULES };
  }
  const hasModifications = Object.keys(competition.rulesOverride).length > 0;
  return {
    ...FIBA_DEFAULT_RULES,
    ...competition.rulesOverride,
    id: hasModifications ? `comp-${competition.id}` : FIBA_DEFAULT_RULES.id,
    name: hasModifications ? `${competition.name} Rules` : FIBA_DEFAULT_RULES.name,
    isOfficialFibaDefault: !hasModifications,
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
  // Court coordinates are 0-100; paint is roughly x in [32, 68] and near baseline
  const inPaintX = x >= 32 && x <= 68;
  const nearBasketY = y <= 28 || y >= 72;
  return inPaintX && nearBasketY ? 'Paint' : 'Mid-Range';
}
