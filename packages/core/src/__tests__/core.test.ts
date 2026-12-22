import { describe, expect, it } from 'vitest';
import {
  NBA_DEFAULT_RULES,
  FIBA_PRESET_RULES,
  computeMatchState,
  computeAnalytics,
  createMatchEvent,
  undoLastMatchEvent,
  editMatchEvent,
  restoreMatchEvent,
  createPassChainState,
  selectZoneInPassChain,
  commitPassInChain,
  cancelPendingPass,
  undoLastPassInChain,
  isTeamInPenalty,
  evaluatePlayerDisqualification,
  getShotClockReset,
  getFreeThrowCountForFoul,
  getTimeoutAllowanceForPeriod,
  getTimeoutRulesForPeriod,
  getFoulClassification,
  getFreeThrowSequenceForFoul,
  validateFreeThrowSequence,
  resolveCompetitionRules,
  type Match,
  type MatchEvent,
  type RuleSet,
} from '../index';

function makeTestMatch(rules: RuleSet = NBA_DEFAULT_RULES, overrides: Partial<Match> = {}): Match {
  return {
    id: 'm-test-1',
    sportType: 'basketball',
    competitionId: 'c1',
    competition: 'Khelo NBA Test',
    homeTeamId: 't1',
    awayTeamId: 't2',
    home: 'Home Team',
    away: 'Away Team',
    homeScore: 0,
    awayScore: 0,
    date: '2026-12-22',
    time: '19:30',
    venue: 'Arena',
    status: 'Live',
    quarter: 1,
    clockSeconds: rules.quarterDurationSeconds,
    shotClockSeconds: rules.shotClockSeconds,
    possession: 'a',
    rules,
    officials: { crewChief: '', umpire1: '', umpire2: '', scorer: '', timer: '', shotClockOperator: '' },
    teamSnapshots: {
      a: { teamId: 't1', name: 'Home Team', short: 'HOM', color: 'coral', collegeOrAcademy: '', coach: '', coachContact: '' },
      b: { teamId: 't2', name: 'Away Team', short: 'AWY', color: 'steel', collegeOrAcademy: '', coach: '', coachContact: '' },
    },
    rosters: {
      a: [
        { playerId: 'a1', name: 'A One', number: 1, position: 'PG', collegeIdNumber: '1', isStarter: true },
        { playerId: 'a2', name: 'A Two', number: 2, position: 'SG', collegeIdNumber: '2', isStarter: true },
        { playerId: 'a3', name: 'A Three', number: 3, position: 'SF', collegeIdNumber: '3', isStarter: true },
        { playerId: 'a4', name: 'A Four', number: 4, position: 'PF', collegeIdNumber: '4', isStarter: true },
        { playerId: 'a5', name: 'A Five', number: 5, position: 'C', collegeIdNumber: '5', isStarter: true },
        { playerId: 'a6', name: 'A Six', number: 6, position: 'PG', collegeIdNumber: '6', isStarter: false },
      ],
      b: [
        { playerId: 'b1', name: 'B One', number: 10, position: 'PG', collegeIdNumber: '10', isStarter: true },
        { playerId: 'b2', name: 'B Two', number: 11, position: 'C', collegeIdNumber: '11', isStarter: true },
      ],
    },
    startingFive: {
      a: ['a1', 'a2', 'a3', 'a4', 'a5'],
      b: ['b1', 'b2'],
    },
    ...overrides,
  };
}

describe('NBA Default Rules', () => {
  it('configures official NBA regulation/overtime/foul/clock constants', () => {
    expect(NBA_DEFAULT_RULES.standard).toBe('NBA');
    expect(NBA_DEFAULT_RULES.quartersCount).toBe(4);
    expect(NBA_DEFAULT_RULES.quarterDurationSeconds).toBe(720);
    expect(NBA_DEFAULT_RULES.overtimeDurationSeconds).toBe(300);
    expect(NBA_DEFAULT_RULES.playerFoulLimit).toBe(6);
    expect(NBA_DEFAULT_RULES.teamFoulBonusLimit).toBe(5);
    expect(NBA_DEFAULT_RULES.shotClockSeconds).toBe(24);
    expect(NBA_DEFAULT_RULES.offensiveReboundShotClockSeconds).toBe(14);
    expect(NBA_DEFAULT_RULES.timeoutsTotalRegulation).toBe(7);
    expect(NBA_DEFAULT_RULES.timeoutsOvertime).toBe(2);
    expect(NBA_DEFAULT_RULES.timeoutLongCount).toBe(4);
    expect(NBA_DEFAULT_RULES.timeoutShortCount).toBe(3);
    expect(NBA_DEFAULT_RULES.timeoutFourthQuarterLimit).toBe(4);
    expect(NBA_DEFAULT_RULES.timeoutLastThreeMinutesLimit).toBe(2);
    expect(getTimeoutAllowanceForPeriod(NBA_DEFAULT_RULES, 1)).toBe(7);
    expect(getTimeoutAllowanceForPeriod(NBA_DEFAULT_RULES, 5)).toBe(2);
    expect(getTimeoutRulesForPeriod(NBA_DEFAULT_RULES, 4)).toMatchObject({
      totalAllowed: 7,
      longTimeoutCount: 4,
      shortTimeoutCount: 3,
      longTimeoutDurationSeconds: 75,
      shortTimeoutDurationSeconds: 20,
      fourthQuarterLimit: 4,
      lastThreeMinutesLimit: 2,
      lastThreeMinutesSeconds: 180,
    });
  });

  it('evaluates NBA penalty on 5th foul and last-2-minute 2nd foul rule', () => {
    expect(isTeamInPenalty(NBA_DEFAULT_RULES, 4, 0, 300).inPenalty).toBe(false);
    expect(isTeamInPenalty(NBA_DEFAULT_RULES, 5, 0, 300)).toEqual({
      inPenalty: true,
      reason: 'team_foul_limit',
    });
    expect(isTeamInPenalty(NBA_DEFAULT_RULES, 3, 2, 110)).toEqual({
      inPenalty: true,
      reason: 'last_two_minutes',
    });
    expect(isTeamInPenalty(NBA_DEFAULT_RULES, 3, 2, 150).inPenalty).toBe(false);
  });

  it('evaluates shot-clock resets per NBA rules', () => {
    expect(getShotClockReset(NBA_DEFAULT_RULES, 'new_possession')).toBe(24);
    expect(getShotClockReset(NBA_DEFAULT_RULES, 'offensive_rebound')).toBe(14);
    expect(getShotClockReset(NBA_DEFAULT_RULES, 'defensive_foul_frontcourt', 9)).toBe(14);
    expect(getShotClockReset(NBA_DEFAULT_RULES, 'defensive_foul_frontcourt', 18)).toBe(18);
  });

  it('awards correct free throws for shooting, bonus, technical, flagrant, and offensive fouls', () => {
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Offensive', teamInPenalty: true }).attempts).toBe(0);
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Technical', teamInPenalty: false })).toEqual({
      attempts: 1,
      keepPossessionAfter: true,
    });
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Flagrant 1', teamInPenalty: false })).toEqual({
      attempts: 2,
      keepPossessionAfter: true,
    });
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Shooting', shootingFoulPoints: 3, shotMadeOnFoul: false, teamInPenalty: false }).attempts).toBe(3);
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Shooting', shootingFoulPoints: 2, shotMadeOnFoul: true, teamInPenalty: false }).attempts).toBe(1);
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Personal', teamInPenalty: true }).attempts).toBe(2);
    expect(getFreeThrowCountForFoul(NBA_DEFAULT_RULES, { foulType: 'Personal', teamInPenalty: false }).attempts).toBe(0);
  });

  it('builds and validates complete free-throw sequences', () => {
    const sequence = getFreeThrowSequenceForFoul(
      NBA_DEFAULT_RULES,
      'ft-sequence-1',
      {
        foulType: 'Shooting',
        shootingFoulPoints: 3,
        shotMadeOnFoul: false,
        teamInPenalty: false,
      }
    );
    expect(sequence.attempts).toEqual([
      { index: 1, total: 3, points: 1 },
      { index: 2, total: 3, points: 1 },
      { index: 3, total: 3, points: 1 },
    ]);

    const events = sequence.attempts.slice(0, 2).map((attempt) =>
      createMatchEvent({
        matchId: 'm-ft',
        kind: 'shot',
        teamId: 'a',
        period: 1,
        clock: '10:00',
        clockSeconds: 600,
        details: {
          points: 1,
          made: true,
          freeThrowSequenceId: sequence.sequenceId,
          freeThrowIndex: attempt.index,
          freeThrowTotal: attempt.total,
        },
      }, `ft-${attempt.index}`)
    );
    expect(validateFreeThrowSequence(events, sequence.sequenceId, 3)).toEqual({
      complete: false,
      attempted: 2,
      expected: 3,
      missingIndices: [3],
    });
    events.push(createMatchEvent({
      matchId: 'm-ft',
      kind: 'shot',
      teamId: 'a',
      period: 1,
      clock: '10:00',
      clockSeconds: 600,
      details: {
        points: 1,
        made: false,
        freeThrowSequenceId: sequence.sequenceId,
        freeThrowIndex: 3,
        freeThrowTotal: 3,
      },
    }, 'ft-3'));
    expect(validateFreeThrowSequence(events, sequence.sequenceId, 3).complete).toBe(true);
  });
});

describe('Scoring, Rebounds, Assists, Blocks & Disqualification', () => {
  it('computes 2PT, 3PT, FT, assists on made FGs only, and linked blocks', () => {
    const match = makeTestMatch(NBA_DEFAULT_RULES, { clockSeconds: 600 });
    const events: MatchEvent[] = [
      createMatchEvent({
        matchId: match.id, kind: 'shot', teamId: 'a', playerId: 'a1', playerName: 'A One',
        period: 1, clock: '11:30', clockSeconds: 690,
        details: { points: 3, made: true, assistById: 'a2', assistName: 'A Two' },
      }, 'e1'),
      createMatchEvent({
        matchId: match.id, kind: 'shot', teamId: 'a', playerId: 'a2', playerName: 'A Two',
        period: 1, clock: '11:00', clockSeconds: 660,
        details: { points: 2, made: false, blocked: true, blockedById: 'b2', blockedByName: 'B Two' },
      }, 'e2'),
      createMatchEvent({
        matchId: match.id, kind: 'shot', teamId: 'a', playerId: 'a1', playerName: 'A One',
        period: 1, clock: '10:30', clockSeconds: 630,
        details: { points: 1, made: true, assistById: 'a2' }, // FT should NOT award assist
      }, 'e3'),
      createMatchEvent({
        matchId: match.id, kind: 'stat', teamId: 'a', playerId: 'a5', playerName: 'A Five',
        period: 1, clock: '10:55', clockSeconds: 655,
        details: { statKind: 'reb', reboundType: 'offensive' },
      }, 'e4'),
      createMatchEvent({
        matchId: match.id, kind: 'stat', teamId: 'b', playerId: 'b2', playerName: 'B Two',
        period: 1, clock: '10:15', clockSeconds: 615,
        details: { statKind: 'reb', reboundType: 'defensive' },
      }, 'e5'),
    ];

    const state = computeMatchState(match, events);
    expect(state.scores).toEqual({ a: 4, b: 0 });
    expect(state.quarterScores.a[0]).toBe(4);
    expect(state.playerStats.a.a1.pts).toBe(4);
    expect(state.playerStats.a.a1.tpm).toBe(1);
    expect(state.playerStats.a.a1.ftm).toBe(1);
    expect(state.playerStats.a.a2.ast).toBe(1); // only the 3PT FG, not the FT
    expect(state.playerStats.b.b2.blk).toBe(1);
    expect(state.playerStats.a.a5.offensiveReb).toBe(1);
    expect(state.playerStats.b.b2.defensiveReb).toBe(1);
  });

  it('enforces NBA disqualification rules (6 PF, 2T, 2F1, 1F2)', () => {
    expect(evaluatePlayerDisqualification(NBA_DEFAULT_RULES, {
      personalFouls: 5, technicalFouls: 0, flagrant1Fouls: 0, flagrant2Fouls: 0, unsportsmanlikeFouls: 0, disqualifyingFoul: false,
    })).toBe(false);
    expect(evaluatePlayerDisqualification(NBA_DEFAULT_RULES, {
      personalFouls: 6, technicalFouls: 0, flagrant1Fouls: 0, flagrant2Fouls: 0, unsportsmanlikeFouls: 0, disqualifyingFoul: false,
    })).toBe(true);
    expect(evaluatePlayerDisqualification(NBA_DEFAULT_RULES, {
      personalFouls: 0, technicalFouls: 2, flagrant1Fouls: 0, flagrant2Fouls: 0, unsportsmanlikeFouls: 0, disqualifyingFoul: false,
    })).toBe(true);
    expect(evaluatePlayerDisqualification(NBA_DEFAULT_RULES, {
      personalFouls: 0, technicalFouls: 0, flagrant1Fouls: 2, flagrant2Fouls: 0, unsportsmanlikeFouls: 0, disqualifyingFoul: false,
    })).toBe(true);
    expect(evaluatePlayerDisqualification(NBA_DEFAULT_RULES, {
      personalFouls: 0, technicalFouls: 0, flagrant1Fouls: 0, flagrant2Fouls: 1, unsportsmanlikeFouls: 0, disqualifyingFoul: false,
    })).toBe(true);
  });

  it('classifies offensive fouls as personal/team fouls but technical fouls as neither', () => {
    expect(getFoulClassification(NBA_DEFAULT_RULES, 'Offensive')).toEqual({
      teamFoul: true,
      personalFoul: true,
      technicalFoul: false,
      disqualifyingFoul: false,
    });
    expect(getFoulClassification(NBA_DEFAULT_RULES, 'Technical')).toEqual({
      teamFoul: false,
      personalFoul: false,
      technicalFoul: true,
      disqualifyingFoul: false,
    });
  });

  it('counts offensive fouls toward the team-foul total', () => {
    const match = makeTestMatch(NBA_DEFAULT_RULES);
    const offensive = createMatchEvent({
      matchId: match.id,
      kind: 'foul',
      teamId: 'a',
      playerId: 'a1',
      playerName: 'A One',
      period: 1,
      clock: '10:00',
      clockSeconds: 600,
      details: { foulType: 'Offensive' },
    }, 'offensive-foul');
    const state = computeMatchState(match, [offensive]);
    expect(state.teamFoulsByPeriod.a[1]).toBe(1);
    expect(state.playerStats.a.a1.fouls).toBe(1);
  });
});

describe('Substitutions & Player Minutes', () => {
  it('calculates actual secondsPlayed accurately across substitutions', () => {
    const match = makeTestMatch(NBA_DEFAULT_RULES, { quarter: 1, clockSeconds: 420 }); // 5:00 elapsed (720 -> 420)
    const sub = createMatchEvent({
      matchId: match.id,
      kind: 'substitution',
      teamId: 'a',
      period: 1,
      clock: '09:00',
      clockSeconds: 540, // 3:00 (180s) elapsed when a1 exits and a6 enters
      details: { playerOutId: 'a1', playerOutName: 'A One', playerInId: 'a6', playerInName: 'A Six' },
    }, 'sub1');

    const state = computeMatchState(match, [sub]);
    expect(state.playerStats.a.a1.secondsPlayed).toBe(180);
    expect(state.playerStats.a.a6.secondsPlayed).toBe(120);
    expect(state.playerStats.a.a2.secondsPlayed).toBe(300);
    expect(state.playerStats.a.a1.onCourt).toBe(false);
    expect(state.playerStats.a.a6.onCourt).toBe(true);
  });
});

describe('Sequential Pass Chain', () => {
  it('forces selecting a new origin zone for the receiver after logging a pass', () => {
    let chain = createPassChainState();
    chain = selectZoneInPassChain(chain, 'a', 'a1', 1).state;
    chain = selectZoneInPassChain(chain, 'a', 'a5', 4).state;
    chain = commitPassInChain(chain, {
      id: 'p1', passerId: 'a1', passerNum: 1, receiverId: 'a5', receiverNum: 5,
      from: { x: 14, y: 50 }, to: { x: 39, y: 50 },
    });

    expect(chain.chain).toHaveLength(1);
    expect(chain.ballHolder).toEqual({ teamId: 'a', playerId: 'a5' });
    expect(chain.source).toBeNull();
    expect(chain.target).toBeNull();

    // Selecting another player before setting ball holder's new origin zone should error
    const wrong = selectZoneInPassChain(chain, 'a', 'a3', 5);
    expect(wrong.error).toBeTruthy();

    // Setting a5's new zone works and allows passing to a3
    chain = selectZoneInPassChain(chain, 'a', 'a5', 2).state;
    chain = selectZoneInPassChain(chain, 'a', 'a3', 5).state;
    chain = commitPassInChain(chain, {
      id: 'p2', passerId: 'a5', passerNum: 5, receiverId: 'a3', receiverNum: 3,
      from: { x: 26, y: 20 }, to: { x: 14, y: 10 },
    });
    expect(chain.chain).toHaveLength(2);
    expect(chain.chain[0].destZoneId).toBe(4);
    expect(chain.chain[1].originZoneId).toBe(2);

    const cancelled = cancelPendingPass(chain);
    expect(cancelled.target).toBeNull();
    const undone = undoLastPassInChain(chain);
    expect(undone.chain).toHaveLength(1);
    expect(undone.ballHolder).toEqual({ teamId: 'a', playerId: 'a5' });
  });
});

describe('Undo, Edit, Restore & Audit History', () => {
  it('preserves audit history and recalculates scores correctly', () => {
    const match = makeTestMatch(NBA_DEFAULT_RULES);
    let events: MatchEvent[] = [
      createMatchEvent({
        matchId: match.id, kind: 'shot', teamId: 'a', playerId: 'a1', playerName: 'A One',
        period: 1, clock: '11:00', clockSeconds: 660,
        details: { points: 2, made: true },
      }, 's1', '2026-12-22T10:00:00.000Z'),
    ];

    events = editMatchEvent(events, 's1', { points: 3 }, 'Upgraded to 3PT', '2026-12-22T10:01:00.000Z');
    expect(computeMatchState(match, events).scores.a).toBe(3);
    expect(events[0].auditHistory).toHaveLength(2);
    expect(events[0].auditHistory[1].previousDetails).toEqual({ points: 2, made: true });

    const undoRes = undoLastMatchEvent(events, match.id, '2026-12-22T10:02:00.000Z');
    events = undoRes.events;
    expect(computeMatchState(match, events).scores.a).toBe(0);
    expect(events[0].status).toBe('undone');
    expect(events[0].auditHistory).toHaveLength(3);

    events = restoreMatchEvent(events, 's1', '2026-12-22T10:03:00.000Z');
    expect(computeMatchState(match, events).scores.a).toBe(3);
    expect(events[0].status).toBe('active');
    expect(events[0].auditHistory).toHaveLength(4);
  });
});

describe('Historical Match Ruleset Preservation & Analytics', () => {
  it('does not count a self-assist in analytics', () => {
    const event = createMatchEvent({
      matchId: 'm-analytics',
      kind: 'shot',
      teamId: 'a',
      playerId: 'a1',
      playerName: 'A One',
      period: 1,
      clock: '11:00',
      clockSeconds: 660,
      details: { points: 2, made: true, assistById: 'a1' },
    }, 'self-assist');
    expect(computeAnalytics([event]).ast).toBe(0);
  });

  it('preserves FIBA rules on historical matches while defaulting new competitions to NBA', () => {
    const fibaMatch = makeTestMatch(FIBA_PRESET_RULES);
    const fouls = Array.from({ length: 5 }, (_, i) =>
      createMatchEvent({
        matchId: fibaMatch.id, kind: 'foul', teamId: 'a', playerId: 'a1', playerName: 'A One',
        period: 1, clock: '05:00', clockSeconds: 300 - i,
        details: { foulType: 'Personal' },
      }, `f${i}`)
    );

    const fibaState = computeMatchState(fibaMatch, fouls);
    expect(fibaState.playerStats.a.a1.disqualified).toBe(true); // 5 fouls disqualifies in FIBA
    expect(fibaState.penaltyByTeam.a.inPenalty).toBe(true); // 4 team fouls penalty in FIBA

    const nbaMatch = makeTestMatch(NBA_DEFAULT_RULES);
    const nbaFouls = fouls.map((f, i) => ({ ...f, id: `nf${i}`, matchId: nbaMatch.id }));
    const nbaState = computeMatchState(nbaMatch, nbaFouls);
    expect(nbaState.playerStats.a.a1.disqualified).toBe(false); // 6 fouls required in NBA!

    expect(resolveCompetitionRules(undefined).standard).toBe('NBA');
    expect(computeAnalytics(fouls).foulsByType.Personal).toBe(5);
  });
});
