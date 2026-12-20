import type { TeamId } from '../data/types';
import type { MatchEvent, ShotEvent } from './useLiveGame';

export interface PeriodScore {
  period: number;
  a: number;
  b: number;
}

export interface RunningScoreEntry {
  event: ShotEvent;
  a: number;
  b: number;
}

export function getPeriodCount(events: MatchEvent[], currentPeriod: number): number {
  return Math.max(4, currentPeriod, ...events.map((event) => event.quarter));
}

export function getPeriodScores(events: MatchEvent[], periodCount: number): PeriodScore[] {
  const scores = Array.from({ length: periodCount }, (_, index) => ({
    period: index + 1,
    a: 0,
    b: 0,
  }));
  events.forEach((event) => {
    if (event.kind !== 'shot' || !event.made) return;
    const period = scores[event.quarter - 1];
    if (period) period[event.teamId] += event.points;
  });
  return scores;
}

export function getRunningScore(events: MatchEvent[]): RunningScoreEntry[] {
  const totals: Record<TeamId, number> = { a: 0, b: 0 };
  const entries: RunningScoreEntry[] = [];
  events.forEach((event) => {
    if (event.kind !== 'shot' || !event.made) return;
    totals[event.teamId] += event.points;
    entries.push({ event, a: totals.a, b: totals.b });
  });
  return entries;
}

export function getPlayerPeriodPoints(events: MatchEvent[], playerId: string, period: number): number {
  return events.reduce(
    (total, event) =>
      event.kind === 'shot' && event.made && event.playerId === playerId && event.quarter === period
        ? total + event.points
        : total,
    0
  );
}
