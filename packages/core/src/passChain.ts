import type { TeamId } from './types';

export interface PassPoint {
  teamId: TeamId;
  playerId: string;
  zoneId: number;
}

export interface LoggedPassArrow {
  id: string;
  passerId: string;
  passerNum: number;
  receiverId: string;
  receiverNum: number;
  originZoneId: number;
  destZoneId: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export interface PassChainState {
  ballHolder: { teamId: TeamId; playerId: string } | null;
  source: PassPoint | null;
  target: PassPoint | null;
  chain: LoggedPassArrow[];
}

export function createPassChainState(): PassChainState {
  return {
    ballHolder: null,
    source: null,
    target: null,
    chain: [],
  };
}

/**
 * Pure sequential pass selection transition.
 * Rules:
 * - After a pass is logged, `ballHolder` is set to the receiver and `source` is cleared.
 * - While `ballHolder` is set and `source` is null, only the ball holder can set the new origin zone.
 * - Selecting a teammate sets `target` (destination).
 */
export function selectZoneInPassChain(
  state: PassChainState,
  teamId: TeamId,
  playerId: string,
  zoneId: number
): { state: PassChainState; error?: string } {
  if (state.ballHolder && !state.source) {
    if (playerId !== state.ballHolder.playerId) {
      return { state, error: 'Select the current ball holder zone first to continue the pass chain.' };
    }
    return {
      state: {
        ...state,
        source: { teamId, playerId, zoneId },
        target: null,
      },
    };
  }

  if (!state.source) {
    return {
      state: {
        ...state,
        ballHolder: { teamId, playerId },
        source: { teamId, playerId, zoneId },
        target: null,
      },
    };
  }

  if (state.source.playerId === playerId) {
    return {
      state: {
        ...state,
        source: { teamId, playerId, zoneId },
      },
    };
  }

  if (state.source.teamId !== teamId) {
    return { state, error: 'Pass recipient must be on the same team.' };
  }

  return {
    state: {
      ...state,
      target: { teamId, playerId, zoneId },
    },
  };
}

/**
 * Commits the pending pass to the chain, promotes receiver to `ballHolder`,
 * clears `target`, and clears `source` so the receiver must select a fresh origin zone.
 */
export function commitPassInChain(
  state: PassChainState,
  arrow: Omit<LoggedPassArrow, 'originZoneId' | 'destZoneId'>
): PassChainState {
  if (!state.source || !state.target) return state;
  const completed: LoggedPassArrow = {
    ...arrow,
    originZoneId: state.source.zoneId,
    destZoneId: state.target.zoneId,
  };
  return {
    ballHolder: { teamId: state.target.teamId, playerId: state.target.playerId },
    source: null,
    target: null,
    chain: [...state.chain, completed],
  };
}

export function cancelPendingPass(state: PassChainState): PassChainState {
  return {
    ...state,
    target: null,
    source: state.ballHolder ? state.source : null,
  };
}

export function undoLastPassInChain(state: PassChainState): PassChainState {
  if (state.chain.length === 0) return state;
  const removed = state.chain[state.chain.length - 1];
  const previous = state.chain[state.chain.length - 2];
  const previousHolder = previous
    ? { teamId: state.ballHolder?.teamId ?? 'a', playerId: previous.receiverId }
    : { teamId: state.ballHolder?.teamId ?? 'a', playerId: removed.passerId };
  return {
    ...state,
    ballHolder: previousHolder,
    source: null,
    target: null,
    chain: state.chain.slice(0, -1),
  };
}
