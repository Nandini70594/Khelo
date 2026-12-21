import { ArrowRight, BarChart3, CalendarDays, Shield, Trophy, Users } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import { PublicShell } from '../components/layout/PublicShell';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { clockFmt, periodLabel } from '../lib/useLiveGame';
import { navigate } from '../lib/router';

const features = [
  { icon: Trophy, title: 'Competitions', text: 'Run leagues, cups and showcases with standings that update themselves.' },
  { icon: Users, title: 'Teams & rosters', text: 'Manage squads, positions and player profiles in one place.' },
  { icon: BarChart3, title: 'Live scoring', text: 'Track every point, foul and timeout with a FIBA-style scoresheet.' },
  { icon: CalendarDays, title: 'Scheduling', text: 'Fixtures, venues and results across the whole season.' },
];

export default function Home() {
  const { match, computed, matchEvents, teams } = useLiveGameSession();
  const state = {
    teams: { a: { score: computed.scores.a }, b: { score: computed.scores.b } },
    quarter: match.quarter,
    gameClock: match.clockSeconds,
    feed: [...matchEvents].reverse().slice(0, 4).map((e) => ({
      id: e.id,
      teamId: e.teamId,
      quarter: e.period,
      clock: e.clock,
      text: `${e.playerName ?? 'Team'} · ${e.kind}`,
    })),
  };
  return (
    <PublicShell wide>
      <section className="grid items-center gap-10 py-10 lg:grid-cols-2 lg:py-16">
        <div>
          <Badge tone="coral">Season 2026-27 is live</Badge>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.1] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
            The court, the stats, the season — <span className="text-coral">all in one arena</span>.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-charcoal-muted">
            Khelo Basketball is the command center for your league: live scores, rosters,
            standings and official FIBA scoresheets, built for the people who run the game.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button onClick={() => navigate('register')} className="px-6 py-3">
              Get started <ArrowRight size={16} />
            </Button>
            <Button variant="secondary" onClick={() => navigate('dashboard')} className="px-6 py-3">
              View dashboard
            </Button>
          </div>
          <div className="mt-10 flex items-center gap-8 text-sm">
            {[
              ['6', 'Teams'],
              ['120+', 'Players'],
              ['30', 'Matchdays'],
            ].map(([v, l]) => (
              <div key={l}>
                <p className="font-display text-2xl font-bold text-charcoal">{v}</p>
                <p className="text-charcoal-muted">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <Card className="overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <Badge tone={match.status === 'Live' ? 'success' : 'neutral'}>{match.status}</Badge>
            <span className="text-xs font-semibold text-charcoal-muted">{match.competition}</span>
          </div>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-soft font-display text-lg font-bold text-coral-dark">{teams.a.short}</span>
              <p className="mt-2 text-sm font-bold text-charcoal">{teams.a.name}</p>
            </div>
            <div className="text-center">
              <p className="font-display text-4xl font-bold text-charcoal">
                {state.teams.a.score}<span className="mx-1.5 text-charcoal-muted/50">:</span>{state.teams.b.score}
              </p>
              <p className="mt-1 text-xs font-bold uppercase tracking-wider text-coral">{periodLabel(state.quarter)} · {clockFmt(state.gameClock)}</p>
            </div>
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-steel-soft font-display text-lg font-bold text-steel-dark">{teams.b.short}</span>
              <p className="mt-2 text-sm font-bold text-charcoal">{teams.b.name}</p>
            </div>
          </div>
          <div className="mt-6 space-y-2 border-t border-charcoal/8 pt-5">
            {state.feed.slice(0, 4).map((e) => (
              <div key={e.id} className="flex items-center justify-between text-sm">
                <span className={`flex items-center gap-2 font-semibold ${e.teamId === 'a' ? 'text-coral-dark' : 'text-steel-dark'}`}>
                  <Shield size={13} /> {e.text}
                </span>
                <span className="text-charcoal-muted">{periodLabel(e.quarter)} {e.clock}</span>
              </div>
            ))}
            {state.feed.length === 0 && <p className="text-sm text-charcoal-muted">No plays recorded yet.</p>}
          </div>
          <Button variant="secondary" className="mt-5 w-full" onClick={() => navigate('main-match')}>
            Open live match center
          </Button>
        </Card>
      </section>

      <section className="grid gap-5 pb-8 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-coral-soft text-coral">
              <Icon size={20} />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-charcoal">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">{text}</p>
          </Card>
        ))}
      </section>
    </PublicShell>
  );
}
