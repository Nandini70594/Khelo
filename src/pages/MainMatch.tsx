import { useState } from 'react';
import { Badge, Card, PageHeader } from '../components/ui';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { clockFmt, periodLabel } from '../lib/useLiveGame';
import type { PendingShot } from '../components/live/Court';
import type { TeamId } from '../data/types';
import Scoreboard from '../components/live/Scoreboard';
import Court from '../components/live/Court';
import TeamPanel from '../components/live/TeamPanel';
import DisciplinePanels from '../components/live/DisciplinePanels';

export default function MainMatch() {
  const game = useLiveGameSession();
  const { state, match, teams, rosters } = game;
  const [selected, setSelected] = useState<{ teamId: TeamId; playerId: string } | null>(null);
  const [pendingShot, setPendingShot] = useState<PendingShot | null>(null);
  const teamA = teams.a;
  const teamB = teams.b;

  const pickShot = (x: number, y: number, points: 2 | 3) => {
    const teamId = selected?.teamId ?? state.possession;
    const playerId = selected?.teamId === teamId
      ? selected.playerId
      : rosters[teamId].find((player) => state.stats[player.id]?.onCourt)?.id;
    if (!playerId) return;
    setPendingShot({ x, y, points, teamId, playerId });
    setSelected({ teamId, playerId });
  };

  const shoot = (made: boolean, assistBy?: string) => {
    if (!pendingShot) return;
    game.recordShot({
      teamId: pendingShot.teamId,
      playerId: pendingShot.playerId,
      assistBy,
      points: pendingShot.points,
      made,
      x: pendingShot.x,
      y: pendingShot.y,
    });
    setPendingShot(null);
  };

  const recordPlayerStat = (teamId: TeamId, playerId: string, kind: 'reb' | 'stl' | 'blk' | 'turnover' | 'foul') => {
    game.recordStat(teamId, playerId, kind);
  };

  const substitutePlayer = (teamId: TeamId, playerId: string) => {
    if (state.stats[playerId]?.onCourt) {
      const replacementId = rosters[teamId].find((player) => !state.stats[player.id]?.onCourt)?.id;
      if (replacementId) game.substitute(teamId, playerId, replacementId);
      return;
    }

    const playerOutId = rosters[teamId].find((player) => state.stats[player.id]?.onCourt)?.id;
    if (playerOutId) game.substitute(teamId, playerOutId, playerId);
  };

  const recordQuickShot = (teamId: TeamId, playerId: string, points: 1 | 2 | 3, made: boolean) => {
    const shot = pendingShot?.teamId === teamId ? pendingShot : null;
    game.recordShot({
      teamId,
      playerId,
      points,
      made,
      x: shot?.x ?? 50,
      y: shot?.y ?? 50,
    });
    setPendingShot(null);
  };

  const selectedCourtTeam = pendingShot?.teamId ?? selected?.teamId ?? state.possession;
  const courtPlayers = rosters[selectedCourtTeam].map((player) => ({ id: player.id, name: player.name }));

  return (
    <div className="mx-auto w-full max-w-[1900px] space-y-3">
      <PageHeader
        title="Main Match"
        subtitle={`${match.competition} · ${match.venue} · ${new Date(`${match.date}T${match.time}`).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`}
        actions={<Badge tone={match.status === 'Live' ? 'success' : 'neutral'}>{match.status}</Badge>}
      />

      <Card className="p-3">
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

      <section className="grid items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(245px,1fr)]" aria-label="Live scoring workspace">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xs font-bold uppercase tracking-wide text-charcoal">Full court · select a shot location</h2>
            <span className="text-[10px] font-semibold text-charcoal-muted">
              <span className="text-coral">● Team A</span>
              <span className="mx-2 text-steel">● Team B</span>
              · selected #{selected ? rosters[selected.teamId].find((player) => player.id === selected.playerId)?.number : '—'}
            </span>
          </div>
          <Court
            markers={state.markers}
            pending={pendingShot}
            onPick={pickShot}
            onShoot={shoot}
            onCancelPending={() => setPendingShot(null)}
            players={courtPlayers}
          />
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-1">
          {(['a', 'b'] as const).map((teamId) => (
            <TeamPanel
              key={teamId}
              teamId={teamId}
              color={teamId === 'a' ? 'coral' : 'steel'}
              name={teamId === 'a' ? teamA.name : teamB.name}
              roster={rosters[teamId]}
              state={state}
              selectedId={selected?.teamId === teamId ? selected.playerId : null}
              onSelect={(playerId) => setSelected({ teamId, playerId })}
              onShot={(playerId, points, made) => recordQuickShot(teamId, playerId, points, made)}
              onStat={(playerId, kind) => recordPlayerStat(teamId, playerId, kind)}
              onSub={(playerId) => substitutePlayer(teamId, playerId)}
            />
          ))}
        </div>
      </section>

      <DisciplinePanels
        state={state}
        teams={{ a: teamA, b: teamB }}
        rosters={rosters}
        onSave={game.saveDiscipline}
        onUndo={game.undoDiscipline}
      />

      <details className="rounded-xl border border-charcoal/8 bg-white px-3 py-2">
        <summary className="cursor-pointer text-xs font-bold text-charcoal">
          Play by play <span className="ml-1 font-medium text-charcoal-muted">{periodLabel(state.quarter)} · {clockFmt(state.gameClock)}</span>
        </summary>
        <div className="scrollbar-slim mt-2 max-h-40 divide-y divide-charcoal/6 overflow-y-auto">
          {state.feed.length === 0 && (
            <p className="py-3 text-center text-xs text-charcoal-muted">No events yet — start the clock and log the first play.</p>
          )}
          {state.feed.map((event) => (
            <div key={event.id} className="flex items-center justify-between gap-3 py-2 text-xs">
              <span className="flex min-w-0 items-center gap-2">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${event.teamId === 'a' ? 'bg-coral' : 'bg-steel'}`} />
                <span className="truncate font-medium text-charcoal">{event.text}</span>
              </span>
              <span className="shrink-0 tabular-nums text-charcoal-muted">{event.clock}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
