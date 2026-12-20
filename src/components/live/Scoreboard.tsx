import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { clockFmt } from '../../lib/useLiveGame';
import type { LiveState, TeamId } from '../../lib/useLiveGame';

function TeamBlock({
  short,
  name,
  color,
  score,
  fouls,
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
  timeouts: number;
  hasPossession: boolean;
  onPossession: () => void;
  onTimeout: () => void;
}) {
  const badge = color === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark';
  return (
    <div className="flex items-center gap-4">
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl font-display text-lg font-bold ${badge}`}>
        {short}
      </span>
      <div>
        <p className="font-display text-base font-bold text-charcoal">{name}</p>
        <p className="text-xs text-charcoal-muted">Fouls {fouls} · TOs {timeouts}</p>
        <div className="mt-1.5 flex items-center gap-1.5">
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
      <p className={`ml-auto font-display text-5xl font-bold tabular-nums ${color === 'coral' ? 'text-coral' : 'text-steel'}`}>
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
    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
      <TeamBlock
        short={teamAInfo.short}
        name={teamAInfo.name}
        color="coral"
        score={state.teams.a.score}
        fouls={state.teams.a.fouls}
        timeouts={state.teams.a.timeouts}
        hasPossession={state.possession === 'a'}
        onPossession={() => onPossession('a')}
        onTimeout={() => onTimeout('a')}
      />

      <div className="flex flex-col items-center gap-3 rounded-2xl bg-charcoal px-6 py-4 text-white">
        <div className="flex items-center gap-2">
          <button onClick={() => onQuarter(-1)} className="cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Previous quarter">
            <ChevronLeft size={16} />
          </button>
          <span className="font-display text-xs font-bold uppercase tracking-widest text-white/70">Q{state.quarter}</span>
          <button onClick={() => onQuarter(1)} className="cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Next quarter">
            <ChevronRight size={16} />
          </button>
        </div>
        <p className="font-display text-4xl font-bold tabular-nums leading-none">{clockFmt(state.gameClock)}</p>
        <div className="flex items-center gap-2">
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
        timeouts={state.teams.b.timeouts}
        hasPossession={state.possession === 'b'}
        onPossession={() => onPossession('b')}
        onTimeout={() => onTimeout('b')}
      />
    </div>
  );
}
