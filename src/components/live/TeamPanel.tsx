import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Player } from '../../data/types';
import type { LiveState, StatKind, TeamId } from '../../lib/useLiveGame';

function ActionButton({ label, onClick, quiet = false }: { label: string; onClick: () => void; quiet?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
        quiet
          ? 'border border-charcoal/15 text-charcoal-soft hover:bg-charcoal/5'
          : 'bg-charcoal text-white hover:bg-charcoal-soft'
      }`}
    >
      {label}
    </button>
  );
}

export default function TeamPanel({
  teamId,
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
  const [benchOpen, setBenchOpen] = useState(false);
  const accent = color === 'coral'
    ? 'text-coral-dark border-coral'
    : 'text-steel-dark border-steel';
  const tileTone = color === 'coral'
    ? 'bg-coral-soft text-coral-dark'
    : 'bg-steel-soft text-steel-dark';
  const onCourt = roster.filter((player) => state.stats[player.id]?.onCourt);
  const bench = roster.filter((player) => !state.stats[player.id]?.onCourt);
  const selectedPlayer = roster.find((player) => player.id === selectedId);
  const selectedStat = selectedPlayer ? state.stats[selectedPlayer.id] : undefined;

  const playerTile = (player: Player, active: boolean) => {
    const selected = player.id === selectedId;
    const fouls = state.stats[player.id]?.fouls ?? 0;
    return (
      <button
        key={player.id}
        type="button"
        title={`#${player.number} ${player.name} · ${active ? 'On court' : 'Bench'} · ${fouls} fouls`}
        aria-label={`#${player.number} ${player.name}${active ? ', active' : ', bench'}, ${fouls} fouls`}
        aria-pressed={selected}
        onClick={() => onSelect(player.id)}
        className={`relative flex h-9 min-w-0 cursor-pointer items-center justify-center rounded-lg border font-display text-xs font-bold transition-colors ${
          selected
            ? `border-2 ${accent} ${tileTone}`
            : `border-transparent ${tileTone} hover:border-charcoal/20`
        } ${active ? '' : 'opacity-75'}`}
      >
        {player.number}
        {fouls > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-[15px] items-center justify-center rounded-full border border-white bg-coral px-1 text-[8px] leading-3 text-white">
            {fouls}
          </span>
        )}
        <span className={`absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-charcoal/25'}`} />
      </button>
    );
  };

  return (
    <section className="min-w-0 rounded-xl border border-charcoal/8 bg-white p-2.5" aria-label={`${teamId === 'a' ? 'Team A' : 'Team B'} players`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className={`truncate font-display text-xs font-bold ${color === 'coral' ? 'text-coral-dark' : 'text-steel-dark'}`}>{name}</h2>
        <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-charcoal-muted">{onCourt.length} active</span>
      </div>

      <div className="grid grid-cols-5 gap-1">
        {onCourt.map((player) => playerTile(player, true))}
      </div>

      {bench.length > 0 && (
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setBenchOpen((open) => !open)}
            aria-expanded={benchOpen}
            className="flex w-full cursor-pointer items-center justify-between rounded-md px-1 py-1 text-[10px] font-semibold text-charcoal-muted hover:bg-charcoal/5"
          >
            Bench · {bench.length}
            {benchOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          {benchOpen && <div className="mt-1 grid grid-cols-5 gap-1">{bench.map((player) => playerTile(player, false))}</div>}
        </div>
      )}

      {selectedPlayer && selectedStat && selectedId && (
        <div className="mt-2 border-t border-charcoal/8 pt-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-bold text-charcoal">
              #{selectedPlayer.number} {selectedPlayer.name}
            </p>
            <p className="shrink-0 text-[9px] tabular-nums text-charcoal-muted">
              {selectedStat.pts} PTS · {selectedStat.fouls} PF
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-[76px] shrink-0 text-[9px] font-bold text-emerald-700">Made (✓)</span>
              <div className="grid flex-1 grid-cols-3 gap-1">
                {([1, 2, 3] as const).map((points) => (
                  <button
                    key={`made-${points}`}
                    type="button"
                    aria-label={`Made ${points}PT`}
                    onClick={() => onShot(selectedId, points, true)}
                    className="cursor-pointer rounded-md bg-charcoal px-1 py-1 text-[10px] font-bold text-white hover:bg-charcoal-soft"
                  >
                    {points}PT
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-[76px] shrink-0 text-[9px] font-bold text-charcoal-soft">Missed (✕)</span>
              <div className="grid flex-1 grid-cols-3 gap-1">
                {([1, 2, 3] as const).map((points) => (
                  <button
                    key={`missed-${points}`}
                    type="button"
                    aria-label={`Missed ${points}PT`}
                    onClick={() => onShot(selectedId, points, false)}
                    className="cursor-pointer rounded-md border border-charcoal/15 px-1 py-1 text-[10px] font-bold text-charcoal-soft hover:bg-charcoal/5"
                  >
                    {points}PT
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <ActionButton label="REB" quiet onClick={() => onStat(selectedId, 'reb')} />
            <ActionButton label="STL" quiet onClick={() => onStat(selectedId, 'stl')} />
            <ActionButton label="BLK" quiet onClick={() => onStat(selectedId, 'blk')} />
            <ActionButton label="TO" quiet onClick={() => onStat(selectedId, 'turnover')} />
            <ActionButton label="FOUL" quiet onClick={() => onStat(selectedId, 'foul')} />
            {selectedStat.onCourt && <ActionButton label="SUB OUT" quiet onClick={() => onSub(selectedId)} />}
            {!selectedStat.onCourt && <ActionButton label="SUB IN" quiet onClick={() => onSub(selectedId)} />}
          </div>
        </div>
      )}
    </section>
  );
}
