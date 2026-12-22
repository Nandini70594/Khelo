import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Match, MatchStatus, Player, Team, TeamId } from '../data/types';
import { computeMatchState } from './eventEngine';
import { useLeague } from './leagueStore';
import { LiveGameContext, type LiveGameSession } from './liveGameContext';
import { classifyShotZone, formatClockSeconds, getShotClockReset } from './rules';

export function LiveGameProvider({ children }: { children: ReactNode }) {
  const {
    matches,
    teams: leagueTeams,
    events,
    activeMatchId,
    updateMatch,
    addEvent,
    undoLastEvent,
    editEvent,
    restoreEvent,
  } = useLeague();

  const match: Match = useMemo(() => {
    return (
      matches.find((m) => m.id === activeMatchId && m.status !== 'Completed' && m.status !== 'Abandoned') ??
      matches.find((m) => m.status === 'Live') ??
      matches.find((m) => m.status === 'Ready') ??
      matches.find((m) => m.status !== 'Completed' && m.status !== 'Abandoned') ??
      matches[0]
    );
  }, [matches, activeMatchId]);

  const [clockRunning, setClockRunning] = useState(false);

  useEffect(() => {
    setClockRunning(false);
  }, [match?.id]);

  useEffect(() => {
    if (!clockRunning || !match) return;
    const id = window.setInterval(() => {
      const nextClock = Math.max(0, match.clockSeconds - 1);
      const nextShot = nextClock === 0 ? 0 : Math.max(0, match.shotClockSeconds - 1);
      updateMatch(match.id, { clockSeconds: nextClock, shotClockSeconds: nextShot });
      if (nextClock === 0) setClockRunning(false);
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, match, updateMatch]);

  const teams: Record<TeamId, Team> = useMemo(() => {
    const snapA = match.teamSnapshots.a;
    const snapB = match.teamSnapshots.b;
    const liveA = leagueTeams.find((t) => t.id === snapA.teamId);
    const liveB = leagueTeams.find((t) => t.id === snapB.teamId);
    return {
      a: {
        ...(liveA ?? {
          id: snapA.teamId,
          wins: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          founded: 2020,
        }),
        name: snapA.name,
        short: snapA.short,
        color: snapA.color,
        collegeOrAcademy: snapA.collegeOrAcademy,
        coach: snapA.coach,
        coachContact: snapA.coachContact,
      },
      b: {
        ...(liveB ?? {
          id: snapB.teamId,
          wins: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          founded: 2020,
        }),
        name: snapB.name,
        short: snapB.short,
        color: snapB.color,
        collegeOrAcademy: snapB.collegeOrAcademy,
        coach: snapB.coach,
        coachContact: snapB.coachContact,
      },
    };
  }, [match, leagueTeams]);

  const rosters: Record<TeamId, Player[]> = useMemo(() => {
    const mapSnap = (teamId: string, snaps: Match['rosters']['a']): Player[] =>
      snaps.map((s) => ({
        id: s.playerId,
        name: s.name,
        teamId,
        number: s.number,
        position: s.position,
        dob: '',
        age: 0,
        gender: 'Other',
        collegeIdNumber: s.collegeIdNumber,
        contact: '',
        height: '',
        weight: '',
        ppg: 0,
        rpg: 0,
        apg: 0,
      }));
    return {
      a: mapSnap(match.homeTeamId, match.rosters.a),
      b: mapSnap(match.awayTeamId, match.rosters.b),
    };
  }, [match]);

  const computed = useMemo(() => computeMatchState(match, events), [match, events]);

  const matchEvents = useMemo(
    () => events.filter((e) => e.matchId === match.id),
    [events, match.id]
  );

  const session: LiveGameSession = useMemo(
    () => ({
      match,
      teams,
      rosters,
      computed,
      matchEvents,
      clockRunning,
      toggleClock: () => setClockRunning((r) => !r),
      resetGameClock: () =>
        updateMatch(match.id, {
          clockSeconds:
            match.quarter > match.rules.quartersCount
              ? match.rules.overtimeDurationSeconds
              : match.rules.quarterDurationSeconds,
        }),
      adjustGameClock: (deltaSeconds: number) =>
        updateMatch(match.id, {
          clockSeconds: Math.max(0, match.clockSeconds + deltaSeconds),
        }),
      resetShotClock: (seconds?: number) =>
        updateMatch(match.id, {
          shotClockSeconds: seconds ?? match.rules.shotClockSeconds,
        }),
      setQuarter: (q: number) =>
        updateMatch(match.id, {
          quarter: q,
          clockSeconds:
            q > match.rules.quartersCount
              ? match.rules.overtimeDurationSeconds
              : match.rules.quarterDurationSeconds,
          shotClockSeconds: match.rules.shotClockSeconds,
        }),
      setMatchStatus: (status: MatchStatus) => updateMatch(match.id, { status }),
      setPossession: (teamId: TeamId) => updateMatch(match.id, { possession: teamId }),
      recordShot: ({
        teamId,
        playerId,
        playerName,
        points,
        made,
        blocked,
        blockedById,
        blockedByName,
        x,
        y,
        zoneId,
        assistById,
        assistName,
      }) => {
        const nextPoss: TeamId = made ? (teamId === 'a' ? 'b' : 'a') : match.possession;
        addEvent({
          matchId: match.id,
          kind: 'shot',
          teamId,
          playerId,
          playerName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: {
            points,
            made,
            blocked,
            blockedById,
            blockedByName,
            x,
            y,
            zoneId,
            shotZone: classifyShotZone(points, x, y),
            assistById,
            assistName,
            possessionAfter: nextPoss,
          },
        });
        updateMatch(match.id, {
          possession: nextPoss,
          shotClockSeconds: match.rules.shotClockSeconds,
        });
      },
      recordPass: ({ teamId, passerId, passerName, receiverId, receiverName, origin, destination }) => {
        addEvent({
          matchId: match.id,
          kind: 'pass',
          teamId,
          playerId: passerId,
          playerName: passerName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: {
            receiverId,
            receiverName,
            passOrigin: origin,
            passDestination: destination,
            possessionAfter: teamId,
          },
        });
      },
      recordFoul: ({ teamId, playerId, playerName, foulType, attribution }) => {
        setClockRunning(false);
        addEvent({
          matchId: match.id,
          kind: 'foul',
          teamId,
          playerId,
          playerName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: {
            foulType,
            foulAttribution: attribution,
            possessionAfter: teamId === 'a' ? 'b' : 'a',
          },
        });
      },
      recordViolation: ({ teamId, playerId, playerName, violationType }) => {
        setClockRunning(false);
        const nextPoss: TeamId = teamId === 'a' ? 'b' : 'a';
        addEvent({
          matchId: match.id,
          kind: 'violation',
          teamId,
          playerId,
          playerName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: {
            violationType,
            possessionAfter: nextPoss,
          },
        });
        updateMatch(match.id, { possession: nextPoss, shotClockSeconds: match.rules.shotClockSeconds });
      },
      recordStat: ({ teamId, playerId, playerName, statKind, reboundType }) => {
        addEvent({
          matchId: match.id,
          kind: 'stat',
          teamId,
          playerId,
          playerName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: { statKind, reboundType, possessionAfter: match.possession },
        });
        if (statKind === 'reb' && reboundType === 'offensive') {
          updateMatch(match.id, {
            shotClockSeconds: getShotClockReset(
              match.rules,
              'offensive_rebound',
              match.shotClockSeconds
            ),
          });
        } else if (statKind === 'reb' && reboundType === 'defensive') {
          updateMatch(match.id, { possession: teamId, shotClockSeconds: match.rules.shotClockSeconds });
        } else if (statKind === 'turnover') {
          updateMatch(match.id, { possession: teamId === 'a' ? 'b' : 'a', shotClockSeconds: match.rules.shotClockSeconds });
        }
      },
      recordSubstitution: ({ teamId, playerOutId, playerOutName, playerInId, playerInName }) => {
        addEvent({
          matchId: match.id,
          kind: 'substitution',
          teamId,
          playerId: playerInId,
          playerName: playerInName,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: {
            playerOutId,
            playerOutName,
            playerInId,
            playerInName,
            possessionAfter: match.possession,
          },
        });
      },
      recordTimeout: (teamId: TeamId) => {
        setClockRunning(false);
        addEvent({
          matchId: match.id,
          kind: 'timeout',
          teamId,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: { possessionAfter: match.possession },
        });
      },
      recordJumpBall: (winnerTeamId: TeamId) => {
        addEvent({
          matchId: match.id,
          kind: 'jump_ball',
          teamId: winnerTeamId,
          period: match.quarter || 1,
          clock: formatClockSeconds(match.clockSeconds),
          clockSeconds: match.clockSeconds,
          details: { possessionAfter: winnerTeamId },
        });
        updateMatch(match.id, { possession: winnerTeamId, shotClockSeconds: match.rules.shotClockSeconds });
      },
      undoLast: () => {
        undoLastEvent(match.id);
      },
      editEvent,
      restoreEvent,
    }),
    [
      match,
      teams,
      rosters,
      computed,
      matchEvents,
      clockRunning,
      updateMatch,
      addEvent,
      undoLastEvent,
      editEvent,
      restoreEvent,
    ]
  );

  return <LiveGameContext.Provider value={session}>{children}</LiveGameContext.Provider>;
}
