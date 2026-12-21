import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  ShieldAlert,
  Undo2,
  FileText,
} from 'lucide-react';
import { Badge, Button, Card, Modal } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { formatClockSeconds } from '../lib/rules';
import { navigate } from '../lib/router';
import { computeMatchState } from '../lib/eventEngine';
import type { FoulType, Match, MatchEvent, TeamId } from '../data/types';

interface CourtZone {
  id: number;
  label: string;
  x: number; // 0..100 court X
  y: number; // 0..100 court Y
  defaultPoints: 2 | 3;
}

const COURT_ZONES: CourtZone[] = [
  { id: 1, label: 'L-Paint', x: 14, y: 50, defaultPoints: 2 },
  { id: 2, label: 'L-Low Wing', x: 26, y: 20, defaultPoints: 2 },
  { id: 3, label: 'L-High Wing', x: 26, y: 80, defaultPoints: 2 },
  { id: 4, label: 'L-Top 3', x: 39, y: 50, defaultPoints: 3 },
  { id: 5, label: 'L-Corner 3', x: 14, y: 10, defaultPoints: 3 },
  { id: 6, label: 'R-Corner 3', x: 86, y: 90, defaultPoints: 3 },
  { id: 7, label: 'R-Top 3', x: 61, y: 50, defaultPoints: 3 },
  { id: 8, label: 'R-Low Wing', x: 74, y: 20, defaultPoints: 2 },
  { id: 9, label: 'R-High Wing', x: 74, y: 80, defaultPoints: 2 },
  { id: 10, label: 'R-Paint', x: 86, y: 50, defaultPoints: 2 },
];

const FOUL_META: { type: FoulType; badge: string; desc: string; tone: string }[] = [
  { type: 'Personal', badge: 'P', desc: 'Standard player foul', tone: 'bg-white border-charcoal/15 text-charcoal hover:border-coral' },
  { type: 'Technical', badge: 'T', desc: '2T = Disqualification', tone: 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100' },
  { type: 'Unsportsmanlike', badge: 'U', desc: '2U or U+T = Disqualification', tone: 'bg-orange-50 border-orange-300 text-orange-900 hover:bg-orange-100' },
  { type: 'Disqualifying', badge: 'DQ', desc: 'Immediate ejection', tone: 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100' },
  { type: 'Coach/Bench technical', badge: 'C/B', desc: 'Team/bench technical', tone: 'bg-purple-50 border-purple-300 text-purple-900 hover:bg-purple-100' },
];

const VIOLATION_TYPES = [
  'Travelling',
  'Double Dribble',
  'Carrying',
  '3 seconds',
  '5 seconds',
  '8 seconds',
  '24 seconds',
  'Backcourt',
  'Out of Bounds',
  'Kicked Ball',
];

interface LoggedPassArrow {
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

const zoneById = (id?: number) => COURT_ZONES.find((z) => z.id === id);

export default function MainMatch() {
  const { matches, events, setActiveMatchId } = useLeague();
  const game = useLiveGameSession();
  const { match, teams, rosters, computed, matchEvents } = game;

  // Keep completed match snapshot visible on this screen before navigating to scoresheet
  const [completedMatchId, setCompletedMatchId] = useState<string | null>(null);

  // Active selected player (for shot entry, position zone, quick stats)
  const [selected, setSelected] = useState<{ teamId: TeamId; playerId: string }>({
    teamId: 'a',
    playerId: rosters.a[0]?.id ?? '',
  });
  // Hovered player card (reveals numbered zone grid)
  const [hovered, setHovered] = useState<{ teamId: TeamId; playerId: string } | null>(null);

  // Reset selected player when match changes
  useEffect(() => {
    setSelected({ teamId: 'a', playerId: rosters.a[0]?.id ?? '' });
    setPlayerZones({});
    setBallHolder(null);
    setPassSource(null);
    setPassTarget(null);
    setPassChain([]);
    setShotLocation(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id]);

  // DISTINCT CONCEPTS:
  // 1) playerZones: where each player is positioned on court
  const [playerZones, setPlayerZones] = useState<Record<string, number>>({});
  // 2) Continuous sequential pass chain
  const [ballHolder, setBallHolder] = useState<{ teamId: TeamId; playerId: string } | null>(null);
  const [passSource, setPassSource] = useState<{ teamId: TeamId; playerId: string; zoneId: number } | null>(null);
  const [passTarget, setPassTarget] = useState<{ teamId: TeamId; playerId: string; zoneId: number } | null>(null);
  const [passChain, setPassChain] = useState<LoggedPassArrow[]>([]);
  // 3) shotLocation: distinct location of the current shot attempt
  const [shotLocation, setShotLocation] = useState<{ x: number; y: number; zoneId: number; label: string } | null>(null);

  const resetPassSequence = () => {
    setBallHolder(null);
    setPassSource(null);
    setPassTarget(null);
    setPassChain([]);
  };

  // Shot entry controls
  const [shotPoints, setShotPoints] = useState<1 | 2 | 3>(2);
  const [outcome, setOutcome] = useState<'made' | 'missed' | 'blocked'>('made');
  const [assistById, setAssistById] = useState('');
  const [blockedById, setBlockedById] = useState('');

  // Substitution controls per team
  const [benchOpen, setBenchOpen] = useState<Record<TeamId, boolean>>({ a: false, b: false });
  const [subOutId, setSubOutId] = useState<Record<TeamId, string | null>>({ a: null, b: null });

  // Independent expandable Foul & Violation panels
  const [foulsOpen, setFoulsOpen] = useState(false);
  const [foulTeam, setFoulTeam] = useState<TeamId>('a');
  const [foulPlayerId, setFoulPlayerId] = useState<string>('');
  const [foulType, setFoulType] = useState<FoulType>('Personal');

  const [violationsOpen, setViolationsOpen] = useState(false);
  const [violationTeam, setViolationTeam] = useState<TeamId>('a');
  const [violationPlayerId, setViolationPlayerId] = useState<string>('');
  const [selectedViolation, setSelectedViolation] = useState<string>('Travelling');

  // Quarter break countdown & review
  const [breakRemaining, setBreakRemaining] = useState<number>(0);
  const [showBreakReview, setShowBreakReview] = useState(false);

  // Event history edit & audit
  const [editMode, setEditMode] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MatchEvent | null>(null);
  const [editPoints, setEditPoints] = useState<1 | 2 | 3>(2);
  const [editMade, setEditMade] = useState(true);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Duplicate-event guard
  const lastActionRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const allowAction = (key: string): boolean => {
    const now = Date.now();
    if (lastActionRef.current.key === key && now - lastActionRef.current.ts < 350) {
      return false;
    }
    lastActionRef.current = { key, ts: now };
    return true;
  };

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2200);
  };

  // Detect completed match state (either user finalized or clock ended on final period without tie)
  const isFinalPeriod = match.quarter >= match.rules.quartersCount;
  const isTied = computed.scores.a === computed.scores.b;
  const isQuarterEnded = match.clockSeconds === 0;
  const showBreakOverlay =
    !completedMatchId &&
    (match.status === 'Break' || (isQuarterEnded && (!isFinalPeriod || isTied)));

  // Break countdown timer
  useEffect(() => {
    if (!showBreakOverlay) return;
    const isHalftime = match.quarter === Math.floor(match.rules.quartersCount / 2);
    setBreakRemaining(
      isHalftime ? match.rules.halftimeDurationSeconds : match.rules.breakDurationSeconds
    );
    setShowBreakReview(false);
  }, [showBreakOverlay, match.quarter, match.rules.quartersCount, match.rules.halftimeDurationSeconds, match.rules.breakDurationSeconds]);

  useEffect(() => {
    if (!showBreakOverlay || breakRemaining <= 0) return;
    const t = window.setInterval(() => {
      setBreakRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [showBreakOverlay, breakRemaining]);

  // Trigger match completion view when final period clock hits 0 and scores are not tied
  useEffect(() => {
    if (!completedMatchId && isQuarterEnded && isFinalPeriod && !isTied && matchEvents.length > 0 && match.status === 'Live') {
      game.setMatchStatus('Completed');
      setCompletedMatchId(match.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isQuarterEnded, isFinalPeriod, isTied, match.status]);

  const shotMarkers = useMemo(
    () =>
      computed.activeEvents
        .filter((e) => e.kind === 'shot' && e.details.x !== undefined && e.details.y !== undefined)
        .slice(-30),
    [computed.activeEvents]
  );

  // If completedMatchId is set, render Match Completed view for that exact match
  if (completedMatchId) {
    const doneMatch: Match | undefined = matches.find((m) => m.id === completedMatchId);
    if (doneMatch) {
      const doneComputed = computeMatchState(doneMatch, events);
      const qCount = Math.max(doneMatch.rules.quartersCount, doneComputed.quarterScores.a.length);
      return (
        <div className="mx-auto max-w-4xl space-y-6 py-4">
          <Card className="overflow-hidden border-emerald-200 bg-white p-8 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={30} />
            </div>
            <Badge tone="success">Match Completed</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">
              {doneMatch.teamSnapshots.a.name} {doneComputed.scores.a} – {doneComputed.scores.b}{' '}
              {doneMatch.teamSnapshots.b.name}
            </h1>
            <p className="mt-1 text-sm text-charcoal-muted">
              {doneMatch.competition} · {doneMatch.date} · {doneMatch.venue} ·{' '}
              {doneComputed.activeEvents.length} recorded events
            </p>

            {/* Quarter-wise summary */}
            <div className="mx-auto mt-6 max-w-xl overflow-x-auto rounded-2xl border border-charcoal/10">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-ivory text-charcoal-muted">
                    <th className="px-4 py-2.5 font-semibold">Team</th>
                    {Array.from({ length: qCount }).map((_, i) => (
                      <th key={i} className="px-3 py-2.5 text-center font-semibold">
                        {i < doneMatch.rules.quartersCount
                          ? `Q${i + 1}`
                          : `OT${i - doneMatch.rules.quartersCount + 1}`}
                      </th>
                    ))}
                    <th className="px-4 py-2.5 text-right font-bold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/8">
                  {(['a', 'b'] as const).map((side) => (
                    <tr key={side}>
                      <td className="px-4 py-2.5 font-bold text-charcoal">
                        {doneMatch.teamSnapshots[side].name}
                      </td>
                      {Array.from({ length: qCount }).map((_, i) => (
                        <td key={i} className="px-3 py-2.5 text-center text-charcoal-muted">
                          {doneComputed.quarterScores[side][i] ?? 0}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right font-display text-sm font-extrabold text-charcoal">
                        {doneComputed.scores[side]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="secondary"
                onClick={() => navigate('matches')}
              >
                Back to Matches
              </Button>
              <Button
                onClick={() => {
                  setActiveMatchId(doneMatch.id);
                  navigate('scoresheet');
                }}
                className="px-6 py-3 text-sm"
              >
                <FileText size={16} /> Final Scoresheet
              </Button>
            </div>
          </Card>
        </div>
      );
    }
  }

  const activePlayer =
    rosters[selected.teamId].find((p) => p.id === selected.playerId) ?? rosters[selected.teamId][0];
  const oppSide: TeamId = selected.teamId === 'a' ? 'b' : 'a';

  const periodLabel =
    match.quarter <= match.rules.quartersCount
      ? `Q${match.quarter}`
      : `OT${match.quarter - match.rules.quartersCount}`;

  const offenseTeam = match.possession;
  const teamAFouls = computed.teamFoulsByPeriod.a[match.quarter] ?? 0;
  const teamBFouls = computed.teamFoulsByPeriod.b[match.quarter] ?? 0;
  const foulBonusLimit = match.rules.teamFoulBonusLimit;

  // Select a zone for a specific player (continuous sequential pass tracking)
  const handleSelectPlayerZone = (teamId: TeamId, playerId: string, zone: CourtZone) => {
    setPlayerZones((prev) => ({ ...prev, [playerId]: zone.id }));
    setSelected({ teamId, playerId });

    // If a ballHolder exists without a new origin zone yet (e.g., right after Log Pass),
    // require selecting the ball holder's new current zone first!
    if (ballHolder && !passSource) {
      if (playerId !== ballHolder.playerId) {
        const holder = rosters[ballHolder.teamId].find((p) => p.id === ballHolder.playerId);
        flashFeedback(`Select #${holder?.number ?? '?'}'s current zone first to continue the pass chain.`);
        return;
      }
      setPassSource({ teamId, playerId, zoneId: zone.id });
      setPassTarget(null);
      return;
    }

    if (!passSource) {
      setBallHolder({ teamId, playerId });
      setPassSource({ teamId, playerId, zoneId: zone.id });
      setPassTarget(null);
      return;
    }

    // Updating the origin player's zone
    if (passSource.playerId === playerId) {
      setPassSource({ teamId, playerId, zoneId: zone.id });
      return;
    }

    // Selecting a receiving player's destination zone
    if (passSource.teamId !== teamId) {
      flashFeedback('Pass recipient must be on the same team.');
      return;
    }
    setPassTarget({ teamId, playerId, zoneId: zone.id });
  };

  // Click court zone to set distinct shot location
  const handleCourtZoneClick = (zone: CourtZone) => {
    setShotLocation({ x: zone.x, y: zone.y, zoneId: zone.id, label: zone.label });
    setShotPoints(zone.defaultPoints);
  };

  const handleCancelPendingPass = () => {
    setPassTarget(null);
    if (!ballHolder) {
      setPassSource(null);
    }
  };

  const handleRecordPass = () => {
    if (!passSource || !passTarget) {
      flashFeedback('Select a passer zone and a recipient zone first.');
      return;
    }
    const passer = rosters[passSource.teamId].find((p) => p.id === passSource.playerId);
    const receiver = rosters[passTarget.teamId].find((p) => p.id === passTarget.playerId);
    const fromZ = zoneById(passSource.zoneId);
    const toZ = zoneById(passTarget.zoneId);
    if (!passer || !receiver || !fromZ || !toZ) return;

    if (passSource.teamId !== passTarget.teamId) {
      flashFeedback('Pass recipient must be on the same team.');
      return;
    }
    const actionKey = `pass-${passer.id}-${receiver.id}-${passSource.zoneId}-${passTarget.zoneId}-${match.clockSeconds}`;
    if (!allowAction(actionKey)) return;

    game.recordPass({
      teamId: passSource.teamId,
      passerId: passer.id,
      passerName: passer.name,
      receiverId: receiver.id,
      receiverName: receiver.name,
      origin: { x: fromZ.x, y: fromZ.y },
      destination: { x: toZ.x, y: toZ.y },
    });

    // Append completed arrow to current possession's pass chain
    setPassChain((prev) => [
      ...prev,
      {
        id: `pa-${Date.now()}-${prev.length}`,
        passerId: passer.id,
        passerNum: passer.number,
        receiverId: receiver.id,
        receiverNum: receiver.number,
        originZoneId: fromZ.id,
        destZoneId: toZ.id,
        from: { x: fromZ.x, y: fromZ.y },
        to: { x: toZ.x, y: toZ.y },
      },
    ]);

    // Continuous chain: receiver becomes next ball holder,
    // clear destination AND require selecting receiver's new origin zone again!
    setBallHolder({ teamId: passTarget.teamId, playerId: passTarget.playerId });
    setSelected({ teamId: passTarget.teamId, playerId: passTarget.playerId });
    setPassSource(null);
    setPassTarget(null);
    flashFeedback(`Pass logged: #${passer.number} (Z${fromZ.id}) → #${receiver.number} (Z${toZ.id}). Select #${receiver.number}'s current zone.`);
  };

  const handleLogShot = () => {
    if (!activePlayer) return;
    const loc = shotLocation ?? {
      x: COURT_ZONES[0].x,
      y: COURT_ZONES[0].y,
      zoneId: COURT_ZONES[0].id,
      label: COURT_ZONES[0].label,
    };
    const made = outcome === 'made';
    const blocked = outcome === 'blocked';
    const actionKey = `shot-${activePlayer.id}-${shotPoints}-${outcome}-${match.clockSeconds}`;
    if (!allowAction(actionKey)) return;

    const assister = rosters[selected.teamId].find((p) => p.id === assistById);
    const blocker = rosters[oppSide].find((p) => p.id === blockedById);
    game.recordShot({
      teamId: selected.teamId,
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      points: shotPoints,
      made,
      blocked,
      blockedById: blocked ? blocker?.id : undefined,
      blockedByName: blocked ? blocker?.name : undefined,
      x: loc.x,
      y: loc.y,
      zoneId: loc.zoneId,
      assistById: made && shotPoints > 1 && assister ? assister.id : undefined,
      assistName: made && shotPoints > 1 && assister ? assister.name : undefined,
    });
    flashFeedback(`Shot logged: #${activePlayer.number} ${shotPoints}PT ${outcome}`);
    setAssistById('');
    setBlockedById('');
    resetPassSequence();
  };

  const handleRecordFoul = () => {
    const isCoachBench = foulType === 'Coach/Bench technical';
    const player = rosters[foulTeam].find((p) => p.id === foulPlayerId);
    if (!isCoachBench && !player) {
      flashFeedback('Select a player for this foul type.');
      return;
    }
    const actionKey = `foul-${foulTeam}-${player?.id ?? 'bench'}-${foulType}-${match.clockSeconds}`;
    if (!allowAction(actionKey)) return;

    game.recordFoul({
      teamId: foulTeam,
      playerId: isCoachBench ? undefined : player?.id,
      playerName: isCoachBench ? 'Coach / Bench' : player?.name,
      foulType,
      attribution: isCoachBench ? 'bench' : undefined,
    });
    flashFeedback(
      isCoachBench
        ? `Recorded ${foulType} (${teams[foulTeam].short})`
        : `Recorded ${foulType} foul on #${player?.number}`
    );
    setFoulPlayerId('');
  };

  const handleRecordViolation = () => {
    const player = rosters[violationTeam].find((p) => p.id === violationPlayerId);
    const actionKey = `violation-${violationTeam}-${selectedViolation}-${match.clockSeconds}`;
    if (!allowAction(actionKey)) return;

    game.recordViolation({
      teamId: violationTeam,
      playerId: player?.id,
      playerName: player?.name,
      violationType: selectedViolation,
    });
    flashFeedback(`Violation logged: ${selectedViolation} (${teams[violationTeam].short})`);
    setViolationPlayerId('');
    resetPassSequence();
  };

  const renderTeamPanel = (side: TeamId) => {
    const team = teams[side];
    const isCoral = team.color === 'coral';
    const statsMap = computed.playerStats[side];
    const onCourt = rosters[side].filter((p) => statsMap[p.id]?.onCourt);
    const bench = rosters[side].filter((p) => !statsMap[p.id]?.onCourt);

    const activeCardForGrid =
      hovered?.teamId === side
        ? hovered.playerId
        : selected.teamId === side
        ? selected.playerId
        : null;
    const gridPlayer = activeCardForGrid
      ? onCourt.find((p) => p.id === activeCardForGrid)
      : null;

    return (
      <div
        className={`rounded-2xl border p-3.5 ${
          isCoral ? 'border-coral/25 bg-coral-soft/15' : 'border-steel/25 bg-steel-soft/15'
        }`}
        onMouseLeave={() => setHovered((h) => (h?.teamId === side ? null : h))}
      >
        {/* Header */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${isCoral ? 'bg-coral' : 'bg-steel'}`} />
            <span className="font-display text-sm font-bold text-charcoal">{team.name}</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-charcoal-muted">
              {offenseTeam === side ? 'OFF' : 'DEF'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBenchOpen((b) => ({ ...b, [side]: !b[side] }))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal hover:bg-ivory"
          >
            <ArrowLeftRight size={11} /> Sub ({bench.length})
          </button>
        </div>

        {/* 5 Compact Square Player Cards */}
        <div className="grid grid-cols-5 gap-2">
          {onCourt.map((p) => {
            const ps = statsMap[p.id];
            const isSel = selected.teamId === side && selected.playerId === p.id;
            const isBallHolder = ballHolder?.playerId === p.id;
            const isPassSrc = passSource?.playerId === p.id;
            const isPassDst = passTarget?.playerId === p.id;
            const pZone = playerZones[p.id];
            const fouls = ps?.fouls ?? 0;
            const dq = Boolean(ps?.disqualified);

            return (
              <button
                key={p.id}
                type="button"
                onMouseEnter={() => setHovered({ teamId: side, playerId: p.id })}
                onClick={() => setSelected({ teamId: side, playerId: p.id })}
                className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border p-1 transition-all ${
                  isPassDst
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400'
                    : isPassSrc
                    ? 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-400'
                    : isBallHolder
                    ? 'border-amber-600 bg-amber-100 text-amber-950 ring-2 ring-amber-500'
                    : isSel
                    ? isCoral
                      ? 'border-coral bg-coral text-white shadow-sm'
                      : 'border-steel bg-steel text-white shadow-sm'
                    : 'border-charcoal/15 bg-white text-charcoal hover:border-charcoal/35'
                } ${dq ? 'opacity-50 ring-2 ring-red-400' : ''}`}
                title={`${p.name} (${p.position}) · ${fouls}/${match.rules.playerFoulLimit} PF${dq ? ' · DISQUALIFIED' : ''}`}
              >
                <span className="font-display text-base font-extrabold leading-none">
                  {String(p.number).padStart(2, '0')}
                </span>
                <span
                  className={`mt-1 text-[9px] font-bold leading-none ${
                    isSel && !isBallHolder && !isPassSrc && !isPassDst ? 'text-white/90' : dq ? 'text-red-600' : 'text-charcoal-muted'
                  }`}
                >
                  {isBallHolder && !passSource ? 'BALL' : dq ? 'DQ' : `${fouls}/${match.rules.playerFoulLimit}`}
                </span>
                {pZone && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold shadow ${
                      isPassDst ? 'bg-emerald-600 text-white' : isPassSrc ? 'bg-amber-600 text-white' : isCoral ? 'bg-coral text-white' : 'bg-steel text-white'
                    }`}
                  >
                    {pZone}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Hover/Selected Numbered Zone Selection Grid */}
        {gridPlayer && (
          <div className="mt-2.5 rounded-xl border border-charcoal/10 bg-white p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-bold text-charcoal">
                #{gridPlayer.number} {gridPlayer.name} — Zone Position
              </span>
              <span className="text-[10px] text-charcoal-muted">
                {playerZones[gridPlayer.id]
                  ? `Z${playerZones[gridPlayer.id]} (${zoneById(playerZones[gridPlayer.id])?.label})`
                  : 'Select zone'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {COURT_ZONES.map((z) => {
                const isActive = playerZones[gridPlayer.id] === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleSelectPlayerZone(side, gridPlayer.id, z)}
                    className={`cursor-pointer rounded-md border py-1 text-[10px] font-bold transition-colors ${
                      isActive
                        ? isCoral
                          ? 'border-coral bg-coral text-white'
                          : 'border-steel bg-steel text-white'
                        : 'border-charcoal/15 bg-ivory/60 text-charcoal hover:border-charcoal/40'
                    }`}
                    title={z.label}
                  >
                    {z.id}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Substitution Drawer */}
        {benchOpen[side] && (
          <div className="mt-2.5 rounded-xl border border-charcoal/15 bg-white p-2.5">
            <p className="mb-1.5 text-[11px] font-bold text-charcoal">
              Substitution ({formatClockSeconds(match.clockSeconds)} · {periodLabel})
            </p>
            <div className="mb-2 flex flex-wrap gap-1">
              {onCourt.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSubOutId((s) => ({ ...s, [side]: p.id }))}
                  className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    subOutId[side] === p.id
                      ? 'border-coral bg-coral text-white'
                      : 'border-charcoal/15 bg-ivory text-charcoal'
                  }`}
                >
                  Out #{p.number}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {bench.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!subOutId[side]}
                  onClick={() => {
                    const outId = subOutId[side];
                    const outP = onCourt.find((x) => x.id === outId);
                    if (!outP) return;
                    game.recordSubstitution({
                      teamId: side,
                      playerOutId: outP.id,
                      playerOutName: outP.name,
                      playerInId: p.id,
                      playerInName: p.name,
                    });
                    flashFeedback(`Sub: #${outP.number} OUT, #${p.number} IN (${periodLabel} ${formatClockSeconds(match.clockSeconds)})`);
                    setSubOutId((s) => ({ ...s, [side]: null }));
                  }}
                  className="cursor-pointer rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  In #{p.number} {p.name.split(' ')[0]}
                </button>
              ))}
              {bench.length === 0 && <span className="text-[11px] text-charcoal-muted">No bench players available.</span>}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Highlighted zones: player positions + shot location
  const highlightedZoneIds = new Set<number>([
    ...Object.values(playerZones),
    ...(shotLocation ? [shotLocation.zoneId] : []),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Live Feedback Toast */}
      {feedback && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {feedback}
        </div>
      )}

      {/* 1. COMPACT HORIZONTAL TOP SCOREBOARD */}
      <Card className="p-3.5">
        <div className="grid items-center gap-3 lg:grid-cols-12">
          {/* Team A */}
          <div className="flex items-center justify-between rounded-2xl bg-coral-soft/40 px-4 py-2.5 lg:col-span-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-base font-bold text-charcoal">
                  {teams.a.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    offenseTeam === 'a'
                      ? 'bg-coral text-white'
                      : 'border border-charcoal/20 bg-white text-charcoal-muted'
                  }`}
                >
                  {offenseTeam === 'a' ? 'OFFENSE' : 'DEFENSE'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-charcoal-muted">
                Fouls {periodLabel}: <strong>{teamAFouls}/{foulBonusLimit}</strong>
                {teamAFouls >= foulBonusLimit && (
                  <span className="ml-1.5 font-bold text-red-600">PENALTY</span>
                )}{' '}
                · TO: {computed.timeoutsUsed.a}
              </p>
            </div>
            <p className="ml-3 font-display text-4xl font-extrabold tabular-nums text-coral">
              {computed.scores.a}
            </p>
          </div>

          {/* Center Quarter & Clocks */}
          <div className="flex flex-col items-center gap-1.5 lg:col-span-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-charcoal/15 bg-white px-2.5 py-0.5 text-[11px] font-bold text-charcoal">
                {periodLabel}
              </span>
              <span className="font-mono text-3xl font-extrabold tracking-tight text-charcoal">
                {formatClockSeconds(match.clockSeconds)}
              </span>
              <span className="rounded-lg bg-coral-soft/60 px-2.5 py-1 font-mono text-sm font-extrabold text-coral-dark">
                {match.shotClockSeconds}s
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={game.toggleClock}
                disabled={showBreakOverlay}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-charcoal px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
              >
                {game.clockRunning ? <><Pause size={11} /> Pause</> : <><Play size={11} /> Start</>}
              </button>
              <button type="button" onClick={() => game.adjustGameClock(-1)} className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal">-1s</button>
              <button type="button" onClick={() => game.adjustGameClock(1)} className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal">+1s</button>
              <button type="button" onClick={() => game.resetShotClock(24)} className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal">24s</button>
              <button type="button" onClick={() => game.resetShotClock(14)} className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal">14s</button>
              <button
                type="button"
                onClick={() => game.setMatchStatus(match.status === 'Break' ? 'Live' : 'Break')}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal"
              >
                {match.status === 'Break' ? 'Resume' : 'Break'}
              </button>
              <button
                type="button"
                onClick={() => setEndModalOpen(true)}
                className="cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800"
              >
                End Match
              </button>
            </div>
          </div>

          {/* Team B */}
          <div className="flex items-center justify-between rounded-2xl bg-steel-soft/40 px-4 py-2.5 lg:col-span-4">
            <p className="mr-3 font-display text-4xl font-extrabold tabular-nums text-steel">
              {computed.scores.b}
            </p>
            <div className="min-w-0 text-right">
              <div className="flex items-center justify-end gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    offenseTeam === 'b'
                      ? 'bg-steel text-white'
                      : 'border border-charcoal/20 bg-white text-charcoal-muted'
                  }`}
                >
                  {offenseTeam === 'b' ? 'OFFENSE' : 'DEFENSE'}
                </span>
                <span className="truncate font-display text-base font-bold text-charcoal">
                  {teams.b.name}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-charcoal-muted">
                TO: {computed.timeoutsUsed.b} · Fouls {periodLabel}:{' '}
                <strong>{teamBFouls}/{foulBonusLimit}</strong>
                {teamBFouls >= foulBonusLimit && (
                  <span className="ml-1.5 font-bold text-red-600">PENALTY</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* MAIN TWO-COLUMN LAYOUT: LEFT (Court + Foul Panel) / RIGHT (Player Panels + Violation Panel) */}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="space-y-3 lg:col-span-7">
          {/* 2. BASKETBALL COURT */}
          <Card className="relative overflow-hidden p-4">
            {/* 6. QUARTER-END BREAK OVERLAY (Court Area Only) */}
            {showBreakOverlay && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/80 p-6 text-center backdrop-blur-md">
                <Badge tone="warning">
                  {match.quarter === Math.floor(match.rules.quartersCount / 2)
                    ? 'Halftime Break'
                    : isFinalPeriod && isTied
                    ? 'Regulation Tied — Overtime Break'
                    : `End of ${periodLabel} Break`}
                </Badge>
                <p className="mt-3 font-mono text-5xl font-extrabold text-charcoal">
                  {formatClockSeconds(breakRemaining)}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                  Break Countdown
                </p>

                <div className="mt-4 flex items-center gap-6 rounded-2xl border border-charcoal/10 bg-white px-6 py-3 shadow-sm">
                  <div className="text-center">
                    <p className="text-xs font-bold text-coral">{teams.a.short}</p>
                    <p className="font-display text-2xl font-extrabold text-charcoal">
                      {computed.scores.a}
                    </p>
                    <p className="text-[10px] text-charcoal-muted">
                      {periodLabel}: +{computed.quarterScores.a[match.quarter - 1] ?? 0}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-charcoal-muted">–</span>
                  <div className="text-center">
                    <p className="text-xs font-bold text-steel">{teams.b.short}</p>
                    <p className="font-display text-2xl font-extrabold text-charcoal">
                      {computed.scores.b}
                    </p>
                    <p className="text-[10px] text-charcoal-muted">
                      {periodLabel}: +{computed.quarterScores.b[match.quarter - 1] ?? 0}
                    </p>
                  </div>
                </div>

                {showBreakReview && (
                  <p className="mt-3 max-w-sm rounded-xl bg-ivory px-3 py-2 text-xs text-charcoal">
                    Quarter {match.quarter} Events:{' '}
                    {computed.activeEvents.filter((e) => e.period === match.quarter).length} · Team
                    Fouls: {teams.a.short} {teamAFouls} / {teams.b.short} {teamBFouls}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={() => setShowBreakReview((v) => !v)}>
                    {showBreakReview ? 'Hide Review' : 'Review Quarter'}
                  </Button>
                  <Button
                    onClick={() => {
                      if (isQuarterEnded || match.quarter < match.rules.quartersCount || isTied) {
                        game.setQuarter(match.quarter + 1);
                      }
                      resetPassSequence();
                      game.setMatchStatus('Live');
                    }}
                  >
                    Start{' '}
                    {match.quarter >= match.rules.quartersCount
                      ? `OT${match.quarter - match.rules.quartersCount + 1}`
                      : `Quarter ${match.quarter + 1}`}
                  </Button>
                </div>
              </div>
            )}

            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-display text-sm font-bold text-charcoal">Interactive Court</span>
                <span className="ml-2 text-charcoal-muted">
                  Click zones to set <strong>shot location</strong> · Use right panels for{' '}
                  <strong>player position & passes</strong>
                </span>
              </div>
              <span className="rounded-lg bg-ivory px-2 py-0.5 text-[10px] font-bold uppercase text-charcoal-muted">
                {match.rules.name}
              </span>
            </div>

            <svg viewBox="0 0 100 60" className="w-full rounded-xl border border-charcoal/15 bg-[#F5E6D3]">
              <defs>
                <marker
                  id="passArrowCompleted"
                  markerWidth="4"
                  markerHeight="4"
                  refX="3"
                  refY="2"
                  orient="auto"
                >
                  <path d="M0,0 L4,2 L0,4 Z" fill="#2563EB" />
                </marker>
                <marker
                  id="passArrowPending"
                  markerWidth="4"
                  markerHeight="4"
                  refX="3"
                  refY="2"
                  orient="auto"
                >
                  <path d="M0,0 L4,2 L0,4 Z" fill="#D97706" />
                </marker>
              </defs>

              {/* Court Lines */}
              <rect x="2" y="2" width="96" height="56" fill="none" stroke="#8C6D4F" strokeWidth="0.6" />
              <line x1="50" y1="2" x2="50" y2="58" stroke="#8C6D4F" strokeWidth="0.5" />
              <circle cx="50" cy="30" r="8" fill="none" stroke="#8C6D4F" strokeWidth="0.5" />
              <rect x="2" y="19" width="16" height="22" fill="none" stroke="#8C6D4F" strokeWidth="0.5" />
              <rect x="82" y="19" width="16" height="22" fill="none" stroke="#8C6D4F" strokeWidth="0.5" />
              <path d="M 2 6 Q 36 30 2 54" fill="none" stroke="#8C6D4F" strokeWidth="0.4" />
              <path d="M 98 6 Q 64 30 98 54" fill="none" stroke="#8C6D4F" strokeWidth="0.4" />

              {/* Predefined Numbered Zones (1–10) */}
              {COURT_ZONES.map((z) => {
                const cy = (z.y / 100) * 56 + 2;
                const isShotLoc = shotLocation?.zoneId === z.id;
                const isOrigin = passSource?.zoneId === z.id;
                const isDest = passTarget?.zoneId === z.id;
                const isPlayerHere = highlightedZoneIds.has(z.id);
                const fill = isDest
                  ? '#10B981'
                  : isOrigin
                  ? '#F59E0B'
                  : isShotLoc
                  ? '#FF704F'
                  : isPlayerHere
                  ? '#477FAF'
                  : '#FFFFFF';
                const colored = isDest || isOrigin || isShotLoc || isPlayerHere;
                return (
                  <g
                    key={z.id}
                    onClick={() => handleCourtZoneClick(z)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={z.x}
                      cy={cy}
                      r={isDest || isOrigin || isShotLoc ? 4.8 : isPlayerHere ? 4.2 : 3.4}
                      fill={fill}
                      fillOpacity={colored ? 0.94 : 0.85}
                      stroke="#5C4430"
                      strokeWidth={isDest || isOrigin ? '0.65' : '0.45'}
                    />
                    <text
                      x={z.x}
                      y={cy + 1.2}
                      textAnchor="middle"
                      fontSize="3"
                      fontWeight="bold"
                      fill={colored ? '#FFFFFF' : '#1E1E24'}
                    >
                      {z.id}
                    </text>
                  </g>
                );
              })}

              {/* Distinct Shot Markers */}
              {shotMarkers.map((s) => {
                const sx = (s.details.x ?? 50) + (s.teamId === 'a' ? -2.2 : 2.2);
                const sy = ((s.details.y ?? 50) / 100) * 56 + 2 + 3.2;
                const color = s.teamId === 'a' ? '#FF704F' : '#477FAF';
                return s.details.made ? (
                  <circle key={s.id} cx={sx} cy={sy} r="1.2" fill={color} stroke="#fff" strokeWidth="0.3" />
                ) : (
                  <g key={s.id}>
                    <line x1={sx - 1} y1={sy - 1} x2={sx + 1} y2={sy + 1} stroke={color} strokeWidth="0.55" />
                    <line x1={sx + 1} y1={sy - 1} x2={sx - 1} y2={sy + 1} stroke={color} strokeWidth="0.55" />
                  </g>
                );
              })}

              {/* Completed Pass Chain Arrows (kept visible during current possession) */}
              {passChain.map((pa, idx) => {
                const fx = pa.from.x;
                const fy = (pa.from.y / 100) * 56 + 2;
                const tx = pa.to.x;
                const ty = (pa.to.y / 100) * 56 + 2;
                const cx = (fx + tx) / 2;
                const curveOffset = idx % 2 === 0 ? -9 : 9;
                const cy = Math.max(4, Math.min(56, (fy + ty) / 2 + curveOffset));
                return (
                  <g key={pa.id}>
                    <path
                      d={`M ${fx} ${fy} Q ${cx} ${cy} ${tx} ${ty}`}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="0.9"
                      markerEnd="url(#passArrowCompleted)"
                    />
                    <text
                      x={cx}
                      y={cy + (curveOffset < 0 ? -1 : 3)}
                      textAnchor="middle"
                      fontSize="2.4"
                      fontWeight="bold"
                      fill="#1D4ED8"
                    >
                      #{pa.passerNum}→#{pa.receiverNum}
                    </text>
                  </g>
                );
              })}

              {/* Pending Unlogged Pass Preview Arrow */}
              {passSource && passTarget && (() => {
                const fromZ = zoneById(passSource.zoneId);
                const toZ = zoneById(passTarget.zoneId);
                if (!fromZ || !toZ) return null;
                const fx = fromZ.x;
                const fy = (fromZ.y / 100) * 56 + 2;
                const tx = toZ.x;
                const ty = (toZ.y / 100) * 56 + 2;
                const cx = (fx + tx) / 2;
                const cy = Math.max(4, Math.min(fy, ty) - 11);
                return (
                  <g>
                    <path
                      d={`M ${fx} ${fy} Q ${cx} ${cy} ${tx} ${ty}`}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="1.05"
                      strokeDasharray="2 1"
                      markerEnd="url(#passArrowPending)"
                    />
                  </g>
                );
              })()}
            </svg>

            {/* Legend & Shot Entry Bar */}
            <div className="mt-3 space-y-2.5 border-t border-charcoal/10 pt-3">
              {/* Sequential Pass Chain Prompt Bar */}
              {ballHolder && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
                  {(() => {
                    const holder = rosters[ballHolder.teamId].find((p) => p.id === ballHolder.playerId);
                    const target = passTarget
                      ? rosters[passTarget.teamId].find((p) => p.id === passTarget.playerId)
                      : null;
                    if (!passSource) {
                      return (
                        <span className="font-semibold text-amber-900">
                          Ball holder: <strong>#{holder?.number} {holder?.name}</strong> — select #{holder?.number}&apos;s current zone to start the next pass.
                        </span>
                      );
                    }
                    if (!passTarget) {
                      return (
                        <span className="font-semibold text-amber-900">
                          Origin: <strong>#{holder?.number} (Z{passSource.zoneId})</strong> — select a receiving teammate and their zone.
                        </span>
                      );
                    }
                    return (
                      <span className="font-semibold text-emerald-900">
                        Pending pass: <strong>#{holder?.number} (Z{passSource.zoneId}) → #{target?.number} (Z{passTarget.zoneId})</strong>
                      </span>
                    );
                  })()}
                  <div className="flex items-center gap-1.5">
                    {passSource && passTarget && (
                      <Button onClick={handleRecordPass} className="py-1 text-xs">
                        Log Pass
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={handleCancelPendingPass}
                      className="cursor-pointer rounded-lg border border-charcoal/20 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal"
                    >
                      Cancel
                    </button>
                    {passChain.length > 0 && (
                      <button
                        type="button"
                        onClick={resetPassSequence}
                        className="cursor-pointer rounded-lg border border-charcoal/20 bg-white px-2 py-1 text-[11px] font-semibold text-charcoal-muted"
                      >
                        Reset Chain ({passChain.length})
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-charcoal-muted">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Origin
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Dest
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-coral" /> Shot Loc
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-4 bg-blue-600" /> Logged ({passChain.length})
                  </span>
                  <span>● Made · × Missed</span>
                </div>
              </div>

              {/* Compact Shot Entry */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory/70 p-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-charcoal">
                    #{activePlayer?.number ?? '—'} · {shotLocation?.label ?? 'Z1 L-Paint'}
                  </span>
                  {([2, 3, 1] as const).map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setShotPoints(pts)}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        shotPoints === pts
                          ? 'border-coral bg-coral-soft text-coral-dark'
                          : 'border-charcoal/15 bg-white text-charcoal'
                      }`}
                    >
                      {pts === 1 ? 'FT' : `${pts}PT`}
                    </button>
                  ))}
                  {(['made', 'missed', 'blocked'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setOutcome(o)}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold capitalize ${
                        outcome === o
                          ? 'border-charcoal bg-charcoal text-white'
                          : 'border-charcoal/15 bg-white text-charcoal'
                      }`}
                    >
                      {o}
                    </button>
                  ))}
                  {outcome === 'made' && shotPoints > 1 && (
                    <select
                      value={assistById}
                      onChange={(e) => setAssistById(e.target.value)}
                      className="rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="">No Assist</option>
                      {rosters[selected.teamId]
                        .filter((p) => p.id !== activePlayer?.id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            Ast #{p.number}
                          </option>
                        ))}
                    </select>
                  )}
                  {outcome === 'blocked' && (
                    <select
                      value={blockedById}
                      onChange={(e) => setBlockedById(e.target.value)}
                      className="rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="">Blocker...</option>
                      {rosters[oppSide].map((p) => (
                        <option key={p.id} value={p.id}>
                          Blk #{p.number}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <Button onClick={handleLogShot}>+ Log Shot</Button>
              </div>
            </div>
          </Card>

          {/* 4. FOUL PANEL IMMEDIATELY BELOW THE COURT */}
          <Card className="overflow-hidden border-charcoal/15">
            <button
              type="button"
              onClick={() => setFoulsOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between bg-white px-4 py-3 text-left hover:bg-ivory/40"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert size={16} className="text-coral" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-charcoal">
                  Fouls Panel
                </span>
                <span className="text-xs text-charcoal-muted">
                  {periodLabel}: {teams.a.short} {teamAFouls}/{foulBonusLimit} · {teams.b.short}{' '}
                  {teamBFouls}/{foulBonusLimit}
                </span>
                {(teamAFouls >= foulBonusLimit || teamBFouls >= foulBonusLimit) && (
                  <Badge tone="warning">PENALTY</Badge>
                )}
              </div>
              {foulsOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>

            {foulsOpen && (
              <div className="space-y-3 border-t border-charcoal/10 bg-ivory/40 p-4">
                {/* Step 1: Select Team */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase text-charcoal-muted">1. Team:</span>
                  {(['a', 'b'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => {
                        setFoulTeam(side);
                        setFoulPlayerId('');
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-bold ${
                        foulTeam === side
                          ? side === 'a'
                            ? 'border-coral bg-coral text-white'
                            : 'border-steel bg-steel text-white'
                          : 'border-charcoal/15 bg-white text-charcoal'
                      }`}
                    >
                      {teams[side].name} ({computed.teamFoulsByPeriod[side][match.quarter] ?? 0}/{foulBonusLimit})
                    </button>
                  ))}
                </div>

                {/* Step 2: Select Player (with X/Y foul counts & DQ flags) */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase text-charcoal-muted">
                    2. Player (Personal fouls X/{match.rules.playerFoulLimit}):
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {rosters[foulTeam].map((p) => {
                      const ps = computed.playerStats[foulTeam][p.id];
                      const fouls = ps?.fouls ?? 0;
                      const isSel = foulPlayerId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setFoulPlayerId(p.id)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                            isSel
                              ? 'border-coral bg-coral-soft/60 font-bold text-coral-dark'
                              : 'border-charcoal/15 bg-white text-charcoal'
                          }`}
                        >
                          <span className="truncate">#{p.number} {p.name.split(' ')[0]}</span>
                          <span className={`ml-1 text-[10px] font-bold ${ps?.disqualified ? 'text-red-600' : 'text-charcoal-muted'}`}>
                            {fouls}/{match.rules.playerFoulLimit}
                            {ps?.technicalFouls ? ` T${ps.technicalFouls}` : ''}
                            {ps?.unsportsmanlikeFouls ? ` U${ps.unsportsmanlikeFouls}` : ''}
                            {ps?.disqualified ? ' DQ' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Select Foul Type */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase text-charcoal-muted">
                    3. Foul Type ({match.rules.name}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {FOUL_META.map((fm) => (
                      <button
                        key={fm.type}
                        type="button"
                        onClick={() => setFoulType(fm.type)}
                        title={fm.desc}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          foulType === fm.type
                            ? 'ring-2 ring-charcoal ' + fm.tone
                            : fm.tone
                        }`}
                      >
                        <span className="mr-1 rounded bg-black/10 px-1 py-0.5 text-[10px] font-bold">
                          {fm.badge}
                        </span>
                        {fm.type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleRecordFoul}>Record Foul</Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-3 lg:col-span-5">
          {/* 3. TEAM A & TEAM B PLAYER PANELS */}
          {renderTeamPanel('a')}
          {renderTeamPanel('b')}

          {/* Quick Stats Strip */}
          {activePlayer && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-charcoal/10 bg-white px-3 py-2 text-xs">
              <span className="mr-1 font-bold text-charcoal-muted">#{activePlayer.number}:</span>
              <button
                type="button"
                onClick={() => {
                  game.recordStat({ teamId: selected.teamId, playerId: activePlayer.id, playerName: activePlayer.name, statKind: 'reb', reboundType: 'offensive' });
                  flashFeedback(`OREB #${activePlayer.number}`);
                }}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-ivory px-2.5 py-1 font-bold text-charcoal hover:bg-charcoal/10"
              >
                OREB
              </button>
              <button
                type="button"
                onClick={() => {
                  game.recordStat({ teamId: selected.teamId, playerId: activePlayer.id, playerName: activePlayer.name, statKind: 'reb', reboundType: 'defensive' });
                  flashFeedback(`DREB #${activePlayer.number}`);
                }}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-ivory px-2.5 py-1 font-bold text-charcoal hover:bg-charcoal/10"
              >
                DREB
              </button>
              <button
                type="button"
                onClick={() => {
                  game.recordStat({ teamId: selected.teamId, playerId: activePlayer.id, playerName: activePlayer.name, statKind: 'stl' });
                  flashFeedback(`STL #${activePlayer.number}`);
                }}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-ivory px-2.5 py-1 font-bold text-charcoal hover:bg-charcoal/10"
              >
                STL
              </button>
              <button
                type="button"
                onClick={() => {
                  game.recordStat({ teamId: selected.teamId, playerId: activePlayer.id, playerName: activePlayer.name, statKind: 'turnover' });
                  resetPassSequence();
                  flashFeedback(`TO #${activePlayer.number}`);
                }}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-ivory px-2.5 py-1 font-bold text-charcoal hover:bg-charcoal/10"
              >
                TO
              </button>
              <button
                type="button"
                onClick={() => {
                  game.recordTimeout(selected.teamId);
                  flashFeedback(`Timeout ${teams[selected.teamId].short}`);
                }}
                className="cursor-pointer rounded-lg border border-charcoal/15 bg-ivory px-2.5 py-1 font-bold text-charcoal hover:bg-charcoal/10"
              >
                Timeout
              </button>
            </div>
          )}

          {/* 5. VIOLATION PANEL BELOW RIGHT PLAYER PANEL */}
          <Card className="overflow-hidden border-charcoal/15">
            <button
              type="button"
              onClick={() => setViolationsOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between bg-white px-4 py-3 text-left hover:bg-ivory/40"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-steel" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-charcoal">
                  Violations Panel
                </span>
                <span className="text-xs text-charcoal-muted">Traveling, 24s, OOB & more</span>
              </div>
              {violationsOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>

            {violationsOpen && (
              <div className="space-y-3 border-t border-charcoal/10 bg-ivory/40 p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase text-charcoal-muted">1. Team:</span>
                  {(['a', 'b'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => {
                        setViolationTeam(side);
                        setViolationPlayerId('');
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-bold ${
                        violationTeam === side
                          ? side === 'a'
                            ? 'border-coral bg-coral text-white'
                            : 'border-steel bg-steel text-white'
                          : 'border-charcoal/15 bg-white text-charcoal'
                      }`}
                    >
                      {teams[side].short}
                    </button>
                  ))}
                  <select
                    value={violationPlayerId}
                    onChange={(e) => setViolationPlayerId(e.target.value)}
                    className="ml-auto rounded-lg border border-charcoal/15 bg-white px-2 py-1 text-xs"
                  >
                    <option value="">Team Violation</option>
                    {rosters[violationTeam].map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {VIOLATION_TYPES.map((vt) => (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => setSelectedViolation(vt)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        selectedViolation === vt
                          ? 'border-charcoal bg-charcoal text-white'
                          : 'border-charcoal/15 bg-white text-charcoal hover:border-charcoal/40'
                      }`}
                    >
                      {vt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      game.recordJumpBall(violationTeam);
                      flashFeedback(`Jump ball won by ${teams[violationTeam].short}`);
                    }}
                    className="cursor-pointer rounded-lg border border-charcoal/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-charcoal"
                  >
                    Jump Ball ({teams[violationTeam].short})
                  </button>
                  <Button onClick={handleRecordViolation}>Record Violation</Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* RECENT MATCH EVENTS WITH UNDO & EDIT */}
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-bold text-charcoal">Recent match events</h3>
            <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[10px] font-bold uppercase text-charcoal-muted">
              {matchEvents.length} total · Audit preserved
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                const lastActive = [...matchEvents].reverse().find((e) => e.status === 'active');
                if (lastActive?.kind === 'pass') {
                  setPassChain((prev) => prev.slice(0, -1));
                }
                game.undoLast();
              }}
            >
              <Undo2 size={14} /> Undo last
            </Button>
            <Button variant="secondary" onClick={() => setEditMode((v) => !v)}>
              <Pencil size={14} /> {editMode ? 'Done editing' : 'Edit events'}
            </Button>
          </div>
        </div>
        <div className="grid gap-2.5 md:grid-cols-3">
          {[...matchEvents].reverse().slice(0, 6).map((evt) => (
            <div
              key={evt.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                evt.status === 'undone'
                  ? 'border-charcoal/10 bg-charcoal/5 opacity-60'
                  : 'border-charcoal/10 bg-ivory/40'
              }`}
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold text-charcoal-muted">
                  Q{evt.period} · {evt.clock}
                </p>
                <p className="truncate font-semibold text-charcoal">
                  {evt.kind === 'shot'
                    ? `${evt.details.points}PT ${evt.details.made ? 'Made' : evt.details.blocked ? 'Blocked' : 'Missed'}`
                    : evt.kind === 'foul'
                    ? `${evt.details.foulType ?? 'Foul'}`
                    : evt.kind === 'violation'
                    ? `${evt.details.violationType ?? 'Violation'}`
                    : evt.kind === 'pass'
                    ? `Pass → ${evt.details.receiverName ?? ''}`
                    : evt.kind.toUpperCase()}
                  {evt.status === 'undone' ? ' [UNDONE]' : ''}
                </p>
                <p className="truncate text-[11px] text-charcoal-muted">
                  {teams[evt.teamId].short} · {evt.playerName ?? 'Team'}
                </p>
              </div>
              {editMode && (
                <div className="ml-2 flex shrink-0 gap-1">
                  {evt.kind === 'shot' && evt.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(evt);
                        setEditPoints(evt.details.points ?? 2);
                        setEditMade(Boolean(evt.details.made));
                      }}
                      className="cursor-pointer rounded bg-white px-2 py-1 text-[10px] font-semibold text-charcoal shadow-sm"
                    >
                      Edit
                    </button>
                  )}
                  {evt.status === 'undone' && (
                    <button
                      type="button"
                      onClick={() => game.restoreEvent(evt.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-white px-2 py-1 text-[10px] font-semibold text-charcoal shadow-sm"
                    >
                      <RotateCcw size={10} /> Restore
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {matchEvents.length === 0 && (
            <p className="text-xs text-charcoal-muted">No events recorded yet for this match.</p>
          )}
        </div>
      </Card>

      {/* Edit Shot Modal */}
      {editingEvent && (
        <Modal title="Edit Shot Event (Audit Preserved)" onClose={() => setEditingEvent(null)}>
          <div className="space-y-4">
            <p className="text-xs text-charcoal-muted">
              Editing {editingEvent.playerName} (Q{editingEvent.period} {editingEvent.clock}). Original
              values remain in audit history.
            </p>
            <div className="flex gap-2">
              {([1, 2, 3] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setEditPoints(p)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold ${
                    editPoints === p ? 'bg-charcoal text-white' : 'bg-ivory text-charcoal'
                  }`}
                >
                  {p} PT
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={editMade}
                onChange={(e) => setEditMade(e.target.checked)}
                className="accent-coral"
              />
              Shot Made
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditingEvent(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  game.editEvent(
                    editingEvent.id,
                    { points: editPoints, made: editMade },
                    'Scorer shot correction'
                  );
                  setEditingEvent(null);
                  flashFeedback('Shot corrected (audit saved)');
                }}
              >
                Save Correction
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Match End Confirmation Modal */}
      {endModalOpen && (
        <Modal title="End & Finalize Match" onClose={() => setEndModalOpen(false)}>
          <div className="space-y-4">
            <p className="text-sm text-charcoal">
              Final score: <strong>{teams.a.name} {computed.scores.a}</strong> –{' '}
              <strong>{computed.scores.b} {teams.b.name}</strong>
            </p>
            <p className="text-xs text-charcoal-muted">
              Active events: {computed.activeEvents.length}. Confirming will lock this match as{' '}
              <strong>Completed</strong> and show the Match Completed summary with the Final Scoresheet link.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEndModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setCompletedMatchId(match.id);
                  game.setMatchStatus('Completed');
                  setEndModalOpen(false);
                }}
              >
                Confirm Match Completed
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
