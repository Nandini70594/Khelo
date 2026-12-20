import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, RotateCcw } from 'lucide-react';
import { Card } from '../ui';
import type { Player } from '../../data/types';
import type {
  DisciplineEvent,
  DisciplineEventInput,
  FoulAttribution,
  FoulType,
  LiveState,
  TeamId,
  ViolationType,
} from '../../lib/useLiveGame';
import { foulTypes, periodLabel, violationTypes } from '../../lib/useLiveGame';

type PanelKind = DisciplineEvent['kind'];

const playerRequiredViolations = new Set<ViolationType>([
  'Travelling',
  'Double Dribble',
  'Carrying',
  '3 seconds',
  '5 seconds',
  'Out of Bounds',
  'Kicked Ball',
  'Goaltending',
  'Basket Interference',
]);

const otherTeam = (teamId: TeamId): TeamId => teamId === 'a' ? 'b' : 'a';

function displayType(type: string): string {
  if (type === 'Out of Bounds') return type;
  return type.replace(/\b[a-z]/g, (match) => match.toUpperCase());
}

function teamColor(teamId: TeamId): string {
  return teamId === 'a'
    ? 'border-coral bg-coral-soft text-coral-dark'
    : 'border-steel bg-steel-soft text-steel-dark';
}

function violationPossessionAfter(type: ViolationType, chargedTeam: TeamId, possessionBefore: TeamId): TeamId {
  if (type === 'Other') return possessionBefore;
  if (type === 'Goaltending' || type === 'Basket Interference') return otherTeam(possessionBefore);
  return otherTeam(chargedTeam);
}

export default function DisciplinePanels({
  state,
  teams,
  rosters,
  onSave,
  onUndo,
}: {
  state: LiveState;
  teams: Record<TeamId, { name: string; short?: string }>;
  rosters: Record<TeamId, Player[]>;
  onSave: (event: DisciplineEventInput) => void;
  onUndo: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState<PanelKind | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TeamId | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [selectedAttribution, setSelectedAttribution] = useState<FoulAttribution | null>(null);
  const [editing, setEditing] = useState<DisciplineEvent | null>(null);
  const [message, setMessage] = useState('');
  const [confirmation, setConfirmation] = useState<{ id: number; text: string } | null>(null);
  const teamIds: TeamId[] = ['a', 'b'];
  const periodCount = Math.max(4, state.quarter, ...state.events.map((event) => event.quarter));
  const periods = Array.from({ length: periodCount }, (_, index) => index + 1);
  const violations = state.disciplineEvents.filter((event) => event.kind === 'violation');
  const violationTotals: Record<TeamId, number> = {
    a: violations.filter((event) => event.teamId === 'a').length,
    b: violations.filter((event) => event.teamId === 'b').length,
  };
  const foulWarnings = teamIds.flatMap((teamId) =>
    rosters[teamId]
      .filter((player) => (state.stats[player.id]?.fouls ?? 0) >= 4)
      .map((player) => ({ teamId, player, fouls: state.stats[player.id]?.fouls ?? 0 }))
  );
  const collapsedFouls: Record<TeamId, number> = {
    a: state.teamFoulsByQuarter[state.quarter]?.a ?? 0,
    b: state.teamFoulsByQuarter[state.quarter]?.b ?? 0,
  };

  const resetSelection = () => {
    setSelectedTeam(null);
    setSelectedPlayer(null);
    setSelectedAttribution(null);
    setEditing(null);
    setMessage('');
    setConfirmation(null);
  };

  const togglePanel = (kind: PanelKind) => {
    setExpanded((current) => current === kind ? null : kind);
    resetSelection();
  };

  const selectPlayer = (teamId: TeamId, playerId: string) => {
    setSelectedTeam(teamId);
    setSelectedPlayer(playerId);
    setSelectedAttribution(null);
    setMessage('');
  };

  const selectCoachBench = (teamId: TeamId, attribution: FoulAttribution) => {
    setSelectedTeam(teamId);
    setSelectedPlayer(null);
    setSelectedAttribution(attribution);
    setMessage('');
  };

  const selectTeamOnly = (teamId: TeamId) => {
    setSelectedTeam(teamId);
    setSelectedPlayer(null);
    setSelectedAttribution(null);
    setMessage('');
  };

  const saveEvent = (
    kind: PanelKind,
    type: FoulType | ViolationType,
    playerId?: string,
    attribution?: FoulAttribution,
  ) => {
    if (!selectedTeam) return;
    const player = rosters[selectedTeam].find((item) => item.id === playerId);
    const id = editing?.id ?? state.nextEventId;
    const editingIndex = editing
      ? state.events.findIndex((event) => event.id === editing.id)
      : -1;
    const possessionBefore = editing
      ? editingIndex > 0 ? state.events[editingIndex - 1].possessionAfter : 'a'
      : state.possession;
    const possessionAfter = kind === 'violation'
      ? violationPossessionAfter(type as ViolationType, selectedTeam, possessionBefore)
      : editing?.possessionAfter ?? state.possession;
    const input: DisciplineEventInput = {
      ...(editing ? { id: editing.id, clock: editing.clock } : {}),
      kind,
      type,
      teamId: selectedTeam,
      ...(player ? { playerId: player.id, playerName: player.name } : {}),
      ...(kind === 'foul' && type === 'Coach/Bench technical' && attribution ? { attribution } : {}),
      quarter: editing?.quarter ?? state.quarter,
      possessionAfter,
    };

    onSave(input);
    setConfirmation({
      id,
      text: `${editing ? 'Updated' : 'Recorded'} ${displayType(type)} ${kind}${player ? ` · #${player.number} ${player.name}` : attribution ? ` · ${attribution === 'coach' ? 'Coach' : 'Bench'}` : ''}`,
    });
    setEditing(null);
    setMessage('');
  };

  const chooseFoulType = (type: FoulType) => {
    if (!selectedTeam) return;
    if (type === 'Coach/Bench technical') {
      if (!selectedAttribution) {
        setMessage('Select Coach or Bench under the charged team first.');
        return;
      }
      saveEvent('foul', type, undefined, selectedAttribution);
      return;
    }
    if (!selectedPlayer) {
      setMessage('Select a player from either roster first.');
      return;
    }
    saveEvent('foul', type, selectedPlayer);
  };

  const chooseViolationType = (type: ViolationType) => {
    if (!selectedTeam) return;
    const playerRequired = playerRequiredViolations.has(type);
    if (playerRequired && !selectedPlayer) {
      setMessage(`Select the player charged with ${displayType(type)} from the roster below.`);
      return;
    }
    saveEvent('violation', type, playerRequired ? selectedPlayer ?? undefined : undefined);
  };

  const editEvent = (event: DisciplineEvent) => {
    setExpanded(event.kind);
    setSelectedTeam(event.teamId);
    setSelectedPlayer(event.playerId ?? null);
    setSelectedAttribution(event.attribution ?? null);
    setEditing(event);
    setMessage('');
    setConfirmation(null);
  };

  const restartText = (event: DisciplineEvent) => {
    if (event.kind !== 'violation') return null;
    if (event.type === 'Other') return `Restart unchanged · ${teams[event.possessionAfter].name}; adjust possession if needed`;
    if (event.type === 'Goaltending' || event.type === 'Basket Interference') {
      return `Restart after ruling · ${teams[event.possessionAfter].name}; enter any awarded points separately`;
    }
    return `Ball awarded to ${teams[event.possessionAfter].name}`;
  };

  const teamColumn = (teamId: TeamId, kind: PanelKind) => {
    const currentFouls = collapsedFouls[teamId];
    const fouledPlayers = rosters[teamId].filter((player) => (state.stats[player.id]?.fouls ?? 0) >= 4);

    return (
      <div key={teamId} className={`min-w-0 rounded-lg border p-2 ${teamId === 'a' ? 'border-coral/15 bg-coral/[0.025]' : 'border-steel/15 bg-steel/[0.025]'}`}>
        <div className="mb-1.5 flex items-center justify-between gap-1">
          <h3 className={`truncate text-[11px] font-bold ${teamId === 'a' ? 'text-coral-dark' : 'text-steel-dark'}`}>
            {teamIds.indexOf(teamId) === 0 ? 'Team A' : 'Team B'} · {teams[teamId].name}
          </h3>
          <span className="shrink-0 text-[9px] font-semibold text-charcoal-muted">
            {kind === 'foul'
              ? `${periodLabel(state.quarter)} ${currentFouls}${currentFouls >= 4 ? ' · PENALTY' : ''}`
              : `${violationTotals[teamId]} violations`}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {rosters[teamId].map((player) => {
            const fouls = state.stats[player.id]?.fouls ?? 0;
            const isSelected = selectedTeam === teamId && selectedPlayer === player.id;
            return (
              <button
                key={player.id}
                type="button"
                title={`#${player.number} ${player.name} · ${fouls}/5 fouls`}
                aria-label={`#${player.number} ${player.name}, ${fouls} fouls${fouls >= 4 ? `, ${fouls >= 5 ? 'foul limit reached' : 'one foul from limit'}` : ''}`}
                aria-pressed={isSelected}
                onClick={() => selectPlayer(teamId, player.id)}
                className={`relative h-9 min-w-0 cursor-pointer rounded-md border font-display text-[11px] font-bold transition-colors ${
                  isSelected ? teamColor(teamId) : 'border-charcoal/10 bg-white text-charcoal hover:border-charcoal/30'
                }`}
              >
                {player.number}
                {kind === 'foul' && fouls > 0 && (
                  <span className={`absolute -right-1 -top-1 min-w-[18px] rounded-full border border-white px-1 text-[8px] leading-3 ${
                    fouls >= 4 ? 'bg-red-600 text-white' : 'bg-charcoal/75 text-white'
                  }`}>
                    {fouls >= 4 ? `${fouls}/5` : fouls}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {kind === 'foul' ? (
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {(['coach', 'bench'] as const).map((attribution) => (
              <button
                key={attribution}
                type="button"
                aria-pressed={selectedTeam === teamId && selectedAttribution === attribution}
                onClick={() => selectCoachBench(teamId, attribution)}
                className={`min-h-8 cursor-pointer rounded-md border px-2 text-[10px] font-semibold ${
                  selectedTeam === teamId && selectedAttribution === attribution
                    ? teamColor(teamId)
                    : 'border-charcoal/10 bg-white text-charcoal-soft hover:bg-charcoal/[0.03]'
                }`}
              >
                {attribution === 'coach' ? 'Coach' : 'Bench'} technical
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            aria-pressed={selectedTeam === teamId && !selectedPlayer}
            onClick={() => selectTeamOnly(teamId)}
            className={`mt-1.5 min-h-8 w-full cursor-pointer rounded-md border px-2 text-[10px] font-semibold ${
              selectedTeam === teamId && !selectedPlayer
                ? teamColor(teamId)
                : 'border-charcoal/10 bg-white text-charcoal-soft hover:bg-charcoal/[0.03]'
            }`}
          >
            Team violation · no player attribution
          </button>
        )}

        {kind === 'foul' && fouledPlayers.length > 0 && (
          <p className="mt-1.5 text-[9px] font-semibold leading-tight text-red-700">
            {fouledPlayers.map((player) => `#${player.number} ${player.name}: ${state.stats[player.id]?.fouls ?? 0}/5${(state.stats[player.id]?.fouls ?? 0) >= 5 ? ' limit reached' : ' · one from limit'}`).join(' · ')}
          </p>
        )}
      </div>
    );
  };

  const panel = (kind: PanelKind, title: string) => {
    const isExpanded = expanded === kind;
    const isFoulPanel = kind === 'foul';
    const currentFouls = collapsedFouls;
    const currentViolations = violationTotals;
    const penaltyActive = currentFouls.a >= 4 || currentFouls.b >= 4;
    const violationBreakdown = violationTypes.flatMap((type) => {
      const countA = violations.filter((event) => event.type === type && event.teamId === 'a').length;
      const countB = violations.filter((event) => event.type === type && event.teamId === 'b').length;
      return countA + countB > 0 ? [{ type, countA, countB }] : [];
    });

    return (
      <Card key={kind} className="min-w-0 overflow-hidden">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => togglePanel(kind)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left hover:bg-ivory/70"
        >
          <span className="shrink-0 font-display text-xs font-bold uppercase tracking-wider text-charcoal">{title}</span>
          {!isExpanded && (
            <span className="min-w-0 truncate text-right text-[10px] font-semibold text-charcoal-muted">
              {isFoulPanel
                ? `${periodLabel(state.quarter)} · A ${currentFouls.a} · B ${currentFouls.b}${penaltyActive ? ' · PENALTY' : ''}`
                : `A ${currentViolations.a} · B ${currentViolations.b} · tracking only`}
            </span>
          )}
          {isExpanded && <span className="text-[10px] font-semibold text-charcoal-muted">FIBA {isFoulPanel ? 'fouls' : 'violations'}</span>}
          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {isExpanded && (
          <div className="border-t border-charcoal/8 p-2.5">
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-wide text-charcoal-muted">
              {isFoulPanel ? 'Select a player, then tap a foul type' : 'Select a player or team, then tap a violation'}
            </p>

            {isFoulPanel ? (
              <div className="grid grid-cols-5 gap-1" aria-label="Foul types">
                {foulTypes.map((type) => {
                  const eligible = type === 'Coach/Bench technical'
                    ? selectedAttribution !== null
                    : selectedPlayer !== null;
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={!eligible}
                      onClick={() => chooseFoulType(type)}
                      className="min-h-9 cursor-pointer rounded-md bg-coral px-1 py-1 text-[9px] font-bold leading-tight text-white transition-colors hover:bg-coral-dark disabled:cursor-not-allowed disabled:bg-charcoal/10 disabled:text-charcoal-muted"
                    >
                      {displayType(type)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 sm:grid-cols-5" aria-label="Violation types">
                {violationTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={!selectedTeam}
                    onClick={() => chooseViolationType(type)}
                    className="min-h-8 cursor-pointer rounded-md border border-steel/20 bg-steel-soft px-1 py-1 text-[9px] font-bold leading-tight text-steel-dark transition-colors hover:bg-steel/15 disabled:cursor-not-allowed disabled:border-charcoal/10 disabled:bg-charcoal/5 disabled:text-charcoal-muted"
                  >
                    {displayType(type)}
                  </button>
                ))}
              </div>
            )}

            {(selectedTeam || message) && (
              <p className="mt-1.5 min-h-4 text-[10px] font-medium text-charcoal-muted" role={message ? 'status' : undefined}>
                {message || (selectedPlayer
                  ? `Selected: ${teams[selectedTeam!].name} · #${rosters[selectedTeam!].find((player) => player.id === selectedPlayer)?.number} ${rosters[selectedTeam!].find((player) => player.id === selectedPlayer)?.name}`
                  : selectedAttribution
                    ? `Selected: ${teams[selectedTeam!].name} · ${selectedAttribution === 'coach' ? 'Coach' : 'Bench'}`
                    : isFoulPanel
                      ? 'Choose Coach or Bench for a coach/bench technical.'
                      : `Selected: ${teams[selectedTeam!].name} · team-level event`)}
              </p>
            )}

            <div className="mt-2 grid grid-cols-2 gap-2">
              {teamColumn('a', kind)}
              {teamColumn('b', kind)}
            </div>

            {confirmation && (
              <div role="status" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-emerald-50 px-2.5 py-2">
                <span className="text-[10px] font-semibold text-emerald-800">{confirmation.text}</span>
                <button
                  type="button"
                  aria-label={`Undo ${confirmation.text}`}
                  onClick={() => {
                    onUndo(confirmation.id);
                    setConfirmation(null);
                    setEditing(null);
                  }}
                  className="cursor-pointer rounded-md border border-emerald-700/20 px-2 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Undo
                </button>
              </div>
            )}

            {isFoulPanel ? (
              <div className="mt-2 border-t border-charcoal/8 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-charcoal-muted">Team fouls by quarter</p>
                  <p className="text-[9px] text-charcoal-muted">Penalty status after 4 team fouls</p>
                </div>
                <div
                  className="mt-1 grid gap-x-1 text-[9px]"
                  style={{ gridTemplateColumns: `minmax(74px,1fr) repeat(${periods.length}, minmax(28px,auto))` }}
                >
                  <span className="font-semibold text-charcoal-muted">Team</span>
                  {periods.map((period) => <span key={period} className="text-center font-semibold text-charcoal-muted">{periodLabel(period)}</span>)}
                  {teamIds.map((teamId) => (
                    <div key={teamId} className="contents">
                      <span className="truncate py-0.5 font-semibold text-charcoal">{teams[teamId].short ?? teams[teamId].name}</span>
                      {periods.map((period) => {
                        const count = state.teamFoulsByQuarter[period]?.[teamId] ?? 0;
                        const penalty = period === state.quarter && count >= 4;
                        return (
                          <span key={`${teamId}-${period}`} className={`py-0.5 text-center font-bold tabular-nums ${penalty ? 'text-coral-dark' : 'text-charcoal'}`}>
                            {count}{penalty ? '*' : ''}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <p className="mt-1 text-[9px] text-charcoal-muted">
                  {foulWarnings.length === 0
                    ? 'No players near the 5-foul limit.'
                    : foulWarnings.map(({ teamId, player, fouls }) =>
                        `${teams[teamId].short ?? teams[teamId].name} #${player.number} ${player.name} · ${fouls}/5${fouls >= 5 ? ' limit reached' : ' one remaining'}`
                      ).join(' · ')}
                </p>
              </div>
            ) : (
              <div className="mt-2 border-t border-charcoal/8 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-charcoal-muted">Violation tracker · no count cap</p>
                  <p className="text-[9px] text-charcoal-muted">Not a foul-limit or penalty count</p>
                </div>
                <p className="mt-1 text-[9px] font-semibold text-charcoal">
                  Team A {currentViolations.a} · Team B {currentViolations.b} violations
                </p>
                {violationBreakdown.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {violationBreakdown.map(({ type, countA, countB }) => (
                      <span key={type} className="rounded bg-steel-soft px-1.5 py-1 text-[9px] font-medium text-steel-dark">
                        {displayType(type)} · A {countA} / B {countB}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-[9px] text-charcoal-muted">No violations recorded.</p>
                )}
              </div>
            )}
          </div>
        )}
      </Card>
    );
  };

  return (
    <section className="space-y-2" aria-label="Fouls and violations">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {panel('foul', 'Fouls')}
        {panel('violation', 'Violations')}
      </div>

      <Card className="p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-bold text-charcoal">Discipline history</h2>
          <span className="text-[10px] font-medium text-charcoal-muted">{state.disciplineEvents.length} events</span>
        </div>
        {state.disciplineEvents.length === 0 ? (
          <p className="mt-2 text-xs text-charcoal-muted">Fouls and violations will appear here.</p>
        ) : (
          <div className="scrollbar-slim mt-2 max-h-36 divide-y divide-charcoal/6 overflow-y-auto">
            {state.disciplineEvents.slice().reverse().map((event) => (
              <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-charcoal">
                    {displayType(event.type)} {event.kind}
                    {event.playerName && <span className="font-medium text-charcoal-soft"> · {event.playerName}</span>}
                    {event.attribution && <span className="font-medium text-charcoal-soft"> · {event.attribution}</span>}
                  </p>
                  <p className="text-[10px] text-charcoal-muted">
                    {teams[event.teamId].name} · {periodLabel(event.quarter)} {event.clock} · {restartText(event) ?? `possession: ${teams[event.possessionAfter].name}`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => editEvent(event)}
                    aria-label={`Edit ${event.type} ${event.kind}`}
                    className="cursor-pointer rounded-md p-1.5 text-charcoal-muted hover:bg-charcoal/5 hover:text-charcoal"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUndo(event.id);
                      if (confirmation?.id === event.id) setConfirmation(null);
                      if (editing?.id === event.id) setEditing(null);
                    }}
                    aria-label={`Undo ${event.type} ${event.kind}`}
                    className="cursor-pointer rounded-md p-1.5 text-charcoal-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
