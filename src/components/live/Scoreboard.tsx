import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { clockFmt, periodLabel } from '../../lib/useLiveGame';
import type { LiveState, TeamId } from '../../lib/useLiveGame';

function TeamBlock({
  short,
  name,
  color,
  score,
  fouls,
  quarter,
  timeouts,
  hasPossession,
  onPossession,
  onTimeout,
}: {
  short: string;
  name: string;
  color: 'coral' | 'steel';
  score: number;
  fouls: number;
  quarter: number;
  timeouts: number;
  hasPossession: boolean;
  onPossession: () => void;
  onTimeout: () => void;
}) {
  const badge = color === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark';
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${badge}`}>
        {short}
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-bold text-charcoal">{name}</p>
        <p className="text-[11px] text-charcoal-muted">
          Fouls {periodLabel(quarter)} {fouls}{fouls >= 4 ? ' · PENALTY' : ''} · TOs {timeouts}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <button
            onClick={onPossession}
            className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide transition-colors ${
              hasPossession ? (color === 'coral' ? 'bg-coral text-white' : 'bg-steel text-white') : 'bg-charcoal/8 text-charcoal-muted hover:bg-charcoal/15'
            }`}
          >
            Possession
          </button>
          <button
            onClick={onTimeout}
            disabled={timeouts <= 0}
            className="cursor-pointer rounded-full bg-charcoal/8 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-charcoal-muted transition-colors hover:bg-charcoal/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Timeout
          </button>
        </div>
      </div>
      <p className={`ml-auto font-display text-3xl font-bold tabular-nums sm:text-4xl ${color === 'coral' ? 'text-coral' : 'text-steel'}`}>
        {score}
      </p>
    </div>
  );
}

export default function Scoreboard({
  state,
  teamAInfo,
  teamBInfo,
  onToggleClock,
  onResetShot,
  onQuarter,
  onPossession,
  onTimeout,
}: {
  state: LiveState;
  teamAInfo: { short: string; name: string };
  teamBInfo: { short: string; name: string };
  onToggleClock: () => void;
  onResetShot: () => void;
  onQuarter: (delta: number) => void;
  onPossession: (teamId: TeamId) => void;
  onTimeout: (teamId: TeamId) => void;
}) {
  const clockCritical = state.shotClock <= 5;
  return (
    <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4">
      <TeamBlock
        short={teamAInfo.short}
        name={teamAInfo.name}
        color="coral"
        score={state.teams.a.score}
        fouls={state.teams.a.fouls}
        quarter={state.quarter}
        timeouts={state.teams.a.timeouts}
        hasPossession={state.possession === 'a'}
        onPossession={() => onPossession('a')}
        onTimeout={() => onTimeout('a')}
      />

      <div className="flex flex-row items-center justify-between gap-2 rounded-xl bg-charcoal px-3 py-2 text-white sm:flex-col sm:justify-center sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-1">
          <button onClick={() => onQuarter(-1)} className="cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Previous quarter">
            <ChevronLeft size={16} />
          </button>
          <span className="font-display text-xs font-bold uppercase tracking-widest text-white/70">{periodLabel(state.quarter)}</span>
          <button onClick={() => onQuarter(1)} className="cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Next quarter">
            <ChevronRight size={16} />
          </button>
        </div>
        <p className="font-display text-2xl font-bold tabular-nums leading-none sm:text-3xl">{clockFmt(state.gameClock)}</p>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleClock}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold transition-colors hover:bg-white/20"
          >
            {state.running ? <Pause size={13} /> : <Play size={13} />}
            {state.running ? 'Stop' : 'Start'}
          </button>
          <button
            onClick={onResetShot}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
              clockCritical ? 'bg-red-500 text-white' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Timer size={13} />
            {clockFmt(state.shotClock)}
          </button>
          <button onClick={onResetShot} className="cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Reset shot clock">
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <TeamBlock
        short={teamBInfo.short}
        name={teamBInfo.name}
        color="steel"
        score={state.teams.b.score}
        fouls={state.teams.b.fouls}
        quarter={state.quarter}
        timeouts={state.teams.b.timeouts}
        hasPossession={state.possession === 'b'}
        onPossession={() => onPossession('b')}
        onTimeout={() => onTimeout('b')}
      />
    </div>
  );
}
