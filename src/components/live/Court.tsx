import { useEffect, useState } from 'react';
import type { ShotMarker, TeamId } from '../../lib/useLiveGame';

export interface PendingShot {
  x: number;
  y: number;
  points: 2 | 3;
  teamId: TeamId;
  playerId: string;
}

function isThree(x: number, y: number): boolean {
  const courtX = x * 2.8;
  const courtY = y * 1.5;
  const leftBasketDistance = Math.hypot(courtX - 16.25, courtY - 75);
  const rightBasketDistance = Math.hypot(courtX - 263.75, courtY - 75);
  const threePointCorner = 32.56;
  if ((courtY <= 9.5 || courtY >= 140.5) && (courtX <= threePointCorner || courtX >= 280 - threePointCorner)) {
    return true;
  }
  return Math.min(leftBasketDistance, rightBasketDistance) > 67.5;
}

export default function Court({
  markers,
  pending,
  onPick,
  onShoot,
  onCancelPending,
  players,
}: {
  markers: ShotMarker[];
  pending: PendingShot | null;
  onPick: (x: number, y: number, points: 2 | 3) => void;
  onShoot: (made: boolean, assistBy?: string) => void;
  onCancelPending: () => void;
  players: { id: string; name: string }[];
}) {
  const [assistBy, setAssistBy] = useState('');
  const markerColor = (teamId: TeamId) => teamId === 'a' ? '#FF704F' : '#477FAF';

  useEffect(() => {
    setAssistBy('');
  }, [pending?.teamId, pending?.x, pending?.y]);

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (pending) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    const courtX = x * 2.8;
    const courtY = y * 1.5;
    if (courtX < 0.5 || courtX > 279.5 || courtY < 0.5 || courtY > 149.5) return;
    onPick(x, y, isThree(x, y) ? 3 : 2);
  };

  return (
    <div className="min-w-0">
      <svg
        viewBox="0 0 280 150"
        className={`block max-h-[58vh] w-full select-none rounded-xl border border-charcoal/10 shadow-sm ${pending ? 'cursor-default' : 'cursor-crosshair'}`}
        role="img"
        aria-label="Full basketball court. Select a shot location."
        onClick={handleClick}
      >
        <defs>
          <clipPath id="full-court-boundary">
            <rect x="0.5" y="0.5" width="279" height="149" />
          </clipPath>
        </defs>
        <rect width="280" height="150" rx="3" fill="#F3E9D7" />
        <rect x="0.5" y="0.5" width="279" height="149" fill="none" stroke="#607884" strokeWidth="1.2" />
        <g fill="none" stroke="#718792" strokeWidth="1">
          <line x1="140" y1="0.5" x2="140" y2="149.5" />
          <circle cx="140" cy="75" r="18" />
          <circle cx="140" cy="75" r="2" fill="#718792" />

          <rect x="0.5" y="50.5" width="58" height="49" />
          <rect x="221.5" y="50.5" width="58" height="49" />
          <circle cx="58.5" cy="75" r="18" />
          <circle cx="221.5" cy="75" r="18" />

          <path d="M 16.25 62.5 A 12.5 12.5 0 0 1 16.25 87.5" />
          <path d="M 263.75 62.5 A 12.5 12.5 0 0 0 263.75 87.5" />
          <line x1="4.25" y1="66" x2="4.25" y2="84" strokeWidth="1.6" />
          <line x1="275.75" y1="66" x2="275.75" y2="84" strokeWidth="1.6" />
        </g>

        <g clipPath="url(#full-court-boundary)" fill="none" stroke="#477FAF" strokeWidth="1.1">
          <path d="M 32.56 9.5 A 67.5 67.5 0 0 1 32.56 140.5" />
          <path d="M 247.44 9.5 A 67.5 67.5 0 0 0 247.44 140.5" />
          <line x1="0.5" y1="9.5" x2="32.56" y2="9.5" />
          <line x1="0.5" y1="140.5" x2="32.56" y2="140.5" />
          <line x1="247.44" y1="9.5" x2="279.5" y2="9.5" />
          <line x1="247.44" y1="140.5" x2="279.5" y2="140.5" />
        </g>

        <g fill="#FF704F">
          <circle cx="16.25" cy="75" r="2.2" />
          <circle cx="263.75" cy="75" r="2.2" />
        </g>

        {markers.map((marker) => {
          const x = marker.x * 2.8;
          const y = marker.y * 1.5;
          const color = markerColor(marker.teamId);
          return (
            <g key={marker.id} pointerEvents="none">
              <circle
                cx={x}
                cy={y}
                r={marker.made ? 2.6 : 2.2}
                fill={marker.made ? color : '#F3E9D7'}
                stroke={color}
                strokeWidth="1.1"
              />
              {!marker.made && (
                <path d={`M ${x - 1.5} ${y - 1.5} L ${x + 1.5} ${y + 1.5} M ${x + 1.5} ${y - 1.5} L ${x - 1.5} ${y + 1.5}`} stroke={color} strokeWidth="0.9" />
              )}
            </g>
          );
        })}

        {pending && (
          <g pointerEvents="none">
            <circle
              cx={pending.x * 2.8}
              cy={pending.y * 1.5}
              r="4.3"
              fill={markerColor(pending.teamId)}
              fillOpacity="0.18"
              stroke={markerColor(pending.teamId)}
              strokeWidth="1.4"
              strokeDasharray="2 1.5"
            />
            <circle cx={pending.x * 2.8} cy={pending.y * 1.5} r="1.2" fill={markerColor(pending.teamId)} />
          </g>
        )}
      </svg>

      {pending && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-charcoal/10 bg-white px-3 py-2">
          <p className="mr-auto text-xs font-bold text-charcoal">
            {pending.points}PT · {players.find((player) => player.id === pending.playerId)?.name}
          </p>
          <button
            onClick={() => onShoot(true, assistBy || undefined)}
            className="cursor-pointer rounded-lg bg-coral px-3 py-1.5 text-xs font-bold text-white hover:bg-coral-dark"
          >
            Made (✓)
          </button>
          <button
            onClick={() => onShoot(false)}
            className="cursor-pointer rounded-lg border border-charcoal/15 px-3 py-1.5 text-xs font-bold text-charcoal-soft hover:bg-charcoal/5"
          >
            Missed (✕)
          </button>
          {pending.points === 3 && (
            <select
              aria-label="Assist (optional)"
              value={assistBy}
              onChange={(event) => setAssistBy(event.target.value)}
              className="max-w-40 cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1.5 text-xs text-charcoal"
            >
              <option value="">Assist (optional)</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>{player.name}</option>
              ))}
            </select>
          )}
          <button onClick={onCancelPending} className="cursor-pointer px-2 py-1.5 text-xs font-semibold text-charcoal-muted hover:text-charcoal">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
