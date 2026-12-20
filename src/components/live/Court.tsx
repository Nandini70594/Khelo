import { useState } from 'react';
import type { ShotMarker, TeamId } from '../../lib/useLiveGame';

export interface PendingShot {
  x: number;
  y: number;
  points: 2 | 3;
}

function isThree(x: number, y: number): boolean {
  const cornerThree = (x < 8 || x > 92) && y > 45;
  const dist = Math.hypot((x - 50) / 44, (55 - y) / 38);
  return cornerThree || dist > 1;
}

export default function Court({
  teamColor,
  markers,
  pending,
  onPick,
  onShoot,
  onCancelPending,
  players,
}: {
  teamId: TeamId;
  teamColor: 'coral' | 'steel';
  markers: ShotMarker[];
  pending: PendingShot | null;
  onPick: (x: number, y: number, points: 2 | 3) => void;
  onShoot: (made: boolean, assistBy?: string) => void;
  onCancelPending: () => void;
  players: { id: string; name: string }[];
}) {
  const [assistBy, setAssistBy] = useState('');
  const line = teamColor === 'coral' ? '#FF704F' : '#477FAF';

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (pending) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onPick(x, y, isThree(x, y) ? 3 : 2);
  };

  return (
    <div>
      <svg
        viewBox="0 0 100 94"
        className={`w-full select-none rounded-2xl bg-[#2A2E33] ${pending ? 'cursor-pointer' : 'cursor-crosshair'}`}
        onClick={handleClick}
      >
        <rect x="0.5" y="0.5" width="99" height="93" fill="#2A2E33" stroke="#4A5058" rx="2" />
        <rect x="30" y="60" width="40" height="33" fill="none" stroke={line} strokeWidth="0.6" />
        <circle cx="50" cy="60" r="10" fill="none" stroke={line} strokeWidth="0.6" />
        <path d="M 6 93 L 6 55 A 44 38 0 0 1 94 55 L 94 93" fill="none" stroke={line} strokeWidth="0.6" />
        <rect x="44" y="89" width="12" height="0.8" fill="#F7F5F0" />
        <circle cx="50" cy="90" r="2.6" fill="none" stroke="#F7F5F0" strokeWidth="0.7" />
        <path d="M 30 0.5 A 20 14 0 0 0 70 0.5" fill="none" stroke={line} strokeWidth="0.6" opacity={0.5} />

        {markers.map((m) => (
          <g key={m.id}>
            <circle
              cx={m.x}
              cy={m.y * 0.94}
              r={m.made ? 2 : 1.7}
              fill={m.made ? line : 'none'}
              stroke={line}
              strokeWidth="0.8"
              opacity={0.85}
            />
            {!m.made && (
              <line x1={m.x - 1.2} y1={m.y * 0.94 - 1.2} x2={m.x + 1.2} y2={m.y * 0.94 + 1.2} stroke={line} strokeWidth="0.7" />
            )}
          </g>
        ))}

        {pending && (
          <circle cx={pending.x} cy={pending.y * 0.94} r="2.4" fill="none" stroke="#F7F5F0" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
        )}
      </svg>

      {pending && (
        <div className="mt-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-card">
          <p className="text-sm font-bold text-charcoal">
            {pending.points === 3 ? '3PT' : '2PT'} attempt
            <span className="ml-2 font-semibold text-charcoal-muted">was it made?</span>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => onShoot(true, assistBy || undefined)}
              className={`cursor-pointer rounded-xl py-2.5 text-sm font-bold text-white transition-all active:scale-[0.98] ${teamColor === 'coral' ? 'bg-coral hover:bg-coral-dark' : 'bg-steel hover:bg-steel-dark'}`}
            >
              Made
            </button>
            <button
              onClick={() => onShoot(false)}
              className="cursor-pointer rounded-xl border border-charcoal/15 bg-white py-2.5 text-sm font-bold text-charcoal-soft transition-colors hover:border-charcoal/30"
            >
              Missed
            </button>
          </div>
          {pending.points > 2 && (
            <select
              value={assistBy}
              onChange={(e) => setAssistBy(e.target.value)}
              className="mt-2 w-full cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-sm text-charcoal focus:border-coral focus:outline-none"
            >
              <option value="">Assist (optional)</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <button onClick={onCancelPending} className="mt-2 w-full cursor-pointer text-xs font-semibold text-charcoal-muted hover:text-charcoal">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
