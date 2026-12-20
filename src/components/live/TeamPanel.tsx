import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Player } from '../../data/types';
import type { LiveState, StatKind, TeamId } from '../../lib/useLiveGame';

function StatBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="cursor-pointer rounded-lg border border-charcoal/12 bg-white px-1.5 py-1 text-[10px] font-bold text-charcoal-soft transition-colors hover:border-charcoal/30 hover:bg-charcoal/5"
    >
      {label}
    </button>
  );
}

function PlayerCell({
  player,
  stat,
  color,
  selected,
  onSelect,
  onShot,
  onStat,
  onSub,
}: {
  player: Player;
  stat: LiveState['stats'][string];
  color: 'coral' | 'steel';
  selected: boolean;
  onSelect: () => void;
  onShot: (points: 1 | 2 | 3, made: boolean) => void;
  onStat: (kind: StatKind) => void;
  onSub: () => void;
}) {
  const badge = color === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark';
  const ring = color === 'coral' ? 'ring-coral' : 'ring-steel';
  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer rounded-xl border bg-white p-3 transition-all duration-150 ${
        selected ? `border-transparent ring-2 ${ring}` : 'border-charcoal/10 hover:border-charcoal/25'
      } ${stat.onCourt ? '' : 'opacity-60'}`}
    >
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${badge}`}>
          {player.number}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-charcoal">{player.name}</p>
          <p className="text-[11px] text-charcoal-muted">
            {stat.pts} PTS · {stat.reb} REB · {stat.ast} AST
          </p>
        </div>
        {stat.onCourt ? (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-700">On</span>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); onSub(); }}
            className="cursor-pointer rounded bg-charcoal/8 px-1.5 py-0.5 text-[9px] font-bold uppercase text-charcoal-muted transition-colors hover:bg-charcoal/15"
          >
            In
          </button>
        )}
      </div>
      {selected && (
        <div className="mt-3 space-y-2 border-t border-charcoal/8 pt-3">
          <div className="grid grid-cols-3 gap-1.5">
            <button onClick={(e) => { e.stopPropagation(); onShot(3, true); }} className="cursor-pointer rounded-lg bg-charcoal py-1.5 text-[11px] font-bold text-white hover:bg-charcoal-soft">3PT ✓</button>
            <button onClick={(e) => { e.stopPropagation(); onShot(2, true); }} className="cursor-pointer rounded-lg bg-charcoal py-1.5 text-[11px] font-bold text-white hover:bg-charcoal-soft">2PT ✓</button>
            <button onClick={(e) => { e.stopPropagation(); onShot(1, true); }} className="cursor-pointer rounded-lg bg-charcoal py-1.5 text-[11px] font-bold text-white hover:bg-charcoal-soft">FT ✓</button>
            <button onClick={(e) => { e.stopPropagation(); onShot(3, false); }} className="cursor-pointer rounded-lg border border-charcoal/15 py-1.5 text-[11px] font-bold text-charcoal-soft hover:border-charcoal/30">3PT ✗</button>
            <button onClick={(e) => { e.stopPropagation(); onShot(2, false); }} className="cursor-pointer rounded-lg border border-charcoal/15 py-1.5 text-[11px] font-bold text-charcoal-soft hover:border-charcoal/30">2PT ✗</button>
            <button onClick={(e) => { e.stopPropagation(); onShot(1, false); }} className="cursor-pointer rounded-lg border border-charcoal/15 py-1.5 text-[11px] font-bold text-charcoal-soft hover:border-charcoal/30">FT ✗</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatBtn label="REB" onClick={() => onStat('reb')} />
            <StatBtn label="STL" onClick={() => onStat('stl')} />
            <StatBtn label="BLK" onClick={() => onStat('blk')} />
            <StatBtn label="TO" onClick={() => onStat('turnover')} />
            <StatBtn label="FOUL" onClick={() => onStat('foul')} />
            {stat.onCourt && <StatBtn label="SUB OUT" onClick={onSub} />}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamPanel({
  color,
  name,
  roster,
  state,
  selectedId,
  onSelect,
  onShot,
  onStat,
  onSub,
}: {
  teamId: TeamId;
  color: 'coral' | 'steel';
  name: string;
  roster: Player[];
  state: LiveState;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onShot: (playerId: string, points: 1 | 2 | 3, made: boolean) => void;
  onStat: (playerId: string, kind: StatKind) => void;
  onSub: (outId: string) => void;
}) {
  const [benchOpen, setBenchOpen] = useState(true);
  const onCourt = roster.filter((p) => state.stats[p.id]?.onCourt);
  const bench = roster.filter((p) => !state.stats[p.id]?.onCourt);

  const subOut = (outId: string) => {
    const replacement = bench.find((b) => b.id !== outId);
    if (replacement) onSub(outId);
    else onSub(outId);
  };

  return (
    <div className="space-y-3">
      <h3 className={`font-display text-base font-bold ${color === 'coral' ? 'text-coral-dark' : 'text-steel-dark'}`}>{name}</h3>
      {onCourt.map((p) => (
        <PlayerCell
          key={p.id}
          player={p}
          stat={state.stats[p.id]}
          color={color}
          selected={selectedId === p.id}
          onSelect={() => onSelect(p.id)}
          onShot={(pts, made) => onShot(p.id, pts, made)}
          onStat={(kind) => onStat(p.id, kind)}
          onSub={() => subOut(p.id)}
        />
      ))}
      <div>
        <button
          onClick={() => setBenchOpen(!benchOpen)}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-charcoal/5 px-3 py-2 text-xs font-bold uppercase tracking-wide text-charcoal-muted transition-colors hover:bg-charcoal/10"
        >
          Bench · {bench.length}
          {benchOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {benchOpen && (
          <div className="mt-2 space-y-2">
            {bench.map((p) => (
              <PlayerCell
                key={p.id}
                player={p}
                stat={state.stats[p.id]}
                color={color}
                selected={selectedId === p.id}
                onSelect={() => onSelect(p.id)}
                onShot={(pts, made) => onShot(p.id, pts, made)}
                onStat={(kind) => onStat(p.id, kind)}
                onSub={() => onSub(p.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
