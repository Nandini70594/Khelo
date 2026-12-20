import { useMemo, useState } from 'react';
import { Badge, Card, PageHeader } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { useLiveGame, clockFmt } from '../lib/useLiveGame';
import type { PendingShot } from '../components/live/Court';
import type { TeamId } from '../data/types';
import Scoreboard from '../components/live/Scoreboard';
import Court from '../components/live/Court';
import TeamPanel from '../components/live/TeamPanel';

export default function MainMatch() {
  const { teams, players } = useLeague();
  const teamA = teams.find((t) => t.color === 'coral') ?? teams[0];
  const teamB = teams.find((t) => t.color === 'steel') ?? teams[1];

  const rosters = useMemo(
    () => ({
      a: players.filter((p) => p.teamId === teamA.id),
      b: players.filter((p) => p.teamId === teamB.id),
    }),
    [players, teamA.id, teamB.id]
  );

  const game = useLiveGame(rosters);
  const { state } = game;

  const [selected, setSelected] = useState<{ teamId: TeamId; playerId: string } | null>(null);
  const [pendingByCourt, setPendingByCourt] = useState<Record<'a' | 'b', PendingShot | null>>({ a: null, b: null });

  const pickShot = (teamId: 'a' | 'b', x: number, y: number, points: 2 | 3) => {
    const shooter = selected && selected.teamId === teamId ? selected.playerId : rosters[teamId].find((p) => state.stats[p.id]?.onCourt)?.id;
    if (!shooter) return;
    setPendingByCourt({ a: null, b: null, [teamId]: { x, y, points } } as Record<'a' | 'b', PendingShot | null>);
    setSelected({ teamId, playerId: shooter });
  };

  const shoot = (teamId: 'a' | 'b', made: boolean, assistBy?: string) => {
    const pending = pendingByCourt[teamId];
    const shooter = selected?.teamId === teamId ? selected.playerId : rosters[teamId][0]?.id;
    if (!pending || !shooter) return;
    game.recordShot({
      teamId,
      playerId: shooter,
      assistBy,
      points: pending.points as 1 | 2 | 3,
      made,
      x: pending.x,
      y: pending.y,
    });
    setPendingByCourt({ a: null, b: null });
  };

  const statFor = (teamId: TeamId, playerId: string, kind: 'reb' | 'stl' | 'blk' | 'turnover' | 'foul') => {
    game.recordStat(teamId, playerId, kind);
  };

  const subPlayer = (teamId: TeamId, outId: string) => {
    const inId = rosters[teamId].find((p) => !state.stats[p.id]?.onCourt && p.id !== outId)?.id;
    if (inId) game.substitute(teamId, outId, inId);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Main Match"
        subtitle="Khelo Premier League · Metro Arena · 20 Dec 2026, 19:30"
        actions={<Badge tone="success">Live</Badge>}
      />

      <Card className="p-6">
        <Scoreboard
          state={state}
          teamAInfo={{ short: teamA.short, name: teamA.name }}
          teamBInfo={{ short: teamB.short, name: teamB.name }}
          onToggleClock={game.toggleClock}
          onResetShot={game.resetShotClock}
          onQuarter={game.changeQuarter}
          onPossession={game.setPossession}
          onTimeout={game.timeout}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <div className="grid gap-6 md:grid-cols-2">
          {(['a', 'b'] as const).map((id) => {
            const team = id === 'a' ? teamA : teamB;
            return (
              <div key={id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className={`font-display text-sm font-bold uppercase tracking-wide ${id === 'a' ? 'text-coral-dark' : 'text-steel-dark'}`}>
                    {team.short} shot chart
                  </h2>
                  {pendingByCourt[id] && (
                    <span className="text-xs font-bold text-charcoal-muted">
                      {pendingByCourt[id]!.points}PT pending — confirm made/missed
                    </span>
                  )}
                </div>
                <Court
                  teamId={id}
                  teamColor={id === 'a' ? 'coral' : 'steel'}
                  markers={state.markers}
                  pending={pendingByCourt[id]}
                  onPick={(x, y, points) => pickShot(id, x, y, points)}
                  onShoot={(made, assistBy) => shoot(id, made, assistBy)}
                  onCancelPending={() => setPendingByCourt({ a: null, b: null })}
                  players={rosters[id].map((p) => ({ id: p.id, name: p.name }))}
                />
              </div>
            );
          })}
        </div>

        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {(['a', 'b'] as const).map((id) => (
              <TeamPanel
                key={id}
                teamId={id}
                color={id === 'a' ? 'coral' : 'steel'}
                name={id === 'a' ? teamA.name : teamB.name}
                roster={rosters[id]}
                state={state}
                selectedId={selected?.teamId === id ? selected.playerId : null}
                onSelect={(playerId) => setSelected({ teamId: id, playerId })}
                onShot={(playerId, points, made) => {
                  const pending = pendingByCourt[id];
                  game.recordShot({
                    teamId: id,
                    playerId,
                    points,
                    made,
                    assistBy: undefined,
                    x: pending?.x ?? 50,
                    y: pending?.y ?? 88,
                  });
                  setPendingByCourt({ a: null, b: null });
                }}
                onStat={(playerId, kind) => statFor(id, playerId, kind)}
                onSub={(outId) => subPlayer(id, outId)}
              />
            ))}
          </div>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">Play by play</h2>
              <span className="text-xs font-semibold text-charcoal-muted">Q{state.quarter} · {clockFmt(state.gameClock)}</span>
            </div>
            <div className="scrollbar-slim mt-4 max-h-72 space-y-0 divide-y divide-charcoal/6 overflow-y-auto">
              {state.feed.length === 0 && (
                <p className="py-6 text-center text-sm text-charcoal-muted">No events yet — start the clock and log the first play.</p>
              )}
              {state.feed.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${e.teamId === 'a' ? 'bg-coral' : 'bg-steel'}`} />
                    <span className="font-medium text-charcoal">{e.text}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-charcoal-muted">{e.clock}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
