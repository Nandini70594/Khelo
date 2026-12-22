import type { MatchEvent, MatchEventDetails } from './types';

export function createMatchEvent(
  input: Omit<MatchEvent, 'id' | 'createdAt' | 'status' | 'auditHistory'>,
  idOverride?: string,
  timestamp = new Date().toISOString()
): MatchEvent {
  return {
    ...input,
    id: idOverride ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: timestamp,
    status: 'active',
    auditHistory: [{ timestamp, action: 'created' }],
  };
}

export function undoLastMatchEvent(
  events: MatchEvent[],
  matchId: string,
  timestamp = new Date().toISOString()
): { events: MatchEvent[]; undone: MatchEvent | null } {
  const revIdx = [...events]
    .reverse()
    .findIndex((e) => e.matchId === matchId && e.status === 'active');
  if (revIdx === -1) return { events, undone: null };

  const targetIdx = events.length - 1 - revIdx;
  let undone: MatchEvent | null = null;
  const next = events.map((e, i) => {
    if (i !== targetIdx) return e;
    undone = {
      ...e,
      status: 'undone',
      auditHistory: [
        ...e.auditHistory,
        { timestamp, action: 'undone', note: 'Undone by scorer' },
      ],
    };
    return undone;
  });
  return { events: next, undone };
}

export function editMatchEvent(
  events: MatchEvent[],
  eventId: string,
  detailsPatch: Partial<MatchEventDetails>,
  note = 'Edited by scorer',
  timestamp = new Date().toISOString()
): MatchEvent[] {
  return events.map((e) => {
    if (e.id !== eventId) return e;
    return {
      ...e,
      details: { ...e.details, ...detailsPatch },
      auditHistory: [
        ...e.auditHistory,
        {
          timestamp,
          action: 'edited',
          previousDetails: e.details as Record<string, unknown>,
          note,
        },
      ],
    };
  });
}

export function restoreMatchEvent(
  events: MatchEvent[],
  eventId: string,
  timestamp = new Date().toISOString()
): MatchEvent[] {
  return events.map((e) => {
    if (e.id !== eventId) return e;
    return {
      ...e,
      status: 'active',
      auditHistory: [
        ...e.auditHistory,
        { timestamp, action: 'restored', note: 'Restored by scorer' },
      ],
    };
  });
}
