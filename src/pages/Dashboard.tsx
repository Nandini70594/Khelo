import { CalendarDays, Trophy, Users } from 'lucide-react';
import { Badge, Button, Card, PageHeader, Progress, StatCard } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { periodLabel } from '../lib/useLiveGame';
import { navigate } from '../lib/router';

export default function Dashboard() {
  const { matches, teams: leagueTeams } = useLeague();
  const { match, computed, teams } = useLiveGameSession();
  const state = {
    teams: { a: { score: computed.scores.a }, b: { score: computed.scores.b } },
    quarter: match.quarter,
  };
  const recent = matches.filter((m) => m.status === 'Completed').slice(0, 3);
  const standings = [...leagueTeams].sort((a, b) => b.wins - a.wins).slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Matchday 18 · Khelo Premier League · 20 December 2026"
        actions={<Button onClick={() => navigate('main-match')}>Open live match</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Teams" value={String(leagueTeams.length)} icon={<Users size={16} />} delta="+2 this season" />
        <StatCard label="Matches played" value="86" icon={<CalendarDays size={16} />} delta="+4 this week" />
        <StatCard label="Live now" value="1" icon={<Trophy size={16} />} />
        <StatCard label="Avg. points / game" value="81.4" delta="+1.2" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-charcoal">Live scoreboard</h2>
            <Badge tone={match.status === 'Live' ? 'success' : 'neutral'}>{periodLabel(state.quarter)} · {match.status}</Badge>
          </div>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-2xl bg-ivory p-6">
            <div className="text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-coral-soft font-display text-xl font-bold text-coral-dark">{teams.a.short}</span>
              <p className="mt-2 text-sm font-bold text-charcoal">{teams.a.name}</p>
            </div>
            <p className="font-display text-5xl font-bold text-charcoal">
              {state.teams.a.score}<span className="mx-2 text-charcoal-muted/40">:</span>{state.teams.b.score}
            </p>
            <div className="text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-steel-soft font-display text-xl font-bold text-steel-dark">{teams.b.short}</span>
              <p className="mt-2 text-sm font-bold text-charcoal">{teams.b.name}</p>
            </div>
          </div>
          <Button variant="secondary" className="mt-5 w-full" onClick={() => navigate('main-match')}>
            Go to match center
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-charcoal">Standings</h2>
            <button onClick={() => navigate('teams')} className="cursor-pointer text-sm font-semibold text-coral hover:underline">
              View all
            </button>
          </div>
          <div className="mt-5 space-y-4">
            {standings.map((t) => (
              <div key={t.id}>
                <button onClick={() => navigate(`team/${t.id}`)} className="flex w-full cursor-pointer items-center justify-between text-sm">
                  <span className="flex items-center gap-2.5 font-semibold text-charcoal">
                    <span className={`flex h-7 w-9 items-center justify-center rounded-lg text-[10px] font-bold ${t.color === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
                      {t.short}
                    </span>
                    {t.name}
                  </span>
                  <span className="font-bold text-charcoal">{t.wins}–{t.losses}</span>
                </button>
                <div className="mt-2 pl-11">
                  <Progress value={(t.wins / (t.wins + t.losses)) * 100} tone={t.color === 'coral' ? 'coral' : 'steel'} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">Recent results</h2>
          <button onClick={() => navigate('matches')} className="cursor-pointer text-sm font-semibold text-coral hover:underline">
            All matches
          </button>
        </div>
        <div className="mt-5 divide-y divide-charcoal/8">
          {recent.map((m) => (
            <div
              key={m.id}
              onClick={() => navigate(`match/${m.id}`)}
              className="flex cursor-pointer items-center justify-between py-3.5 text-sm transition-colors hover:bg-ivory/60"
            >
              <div className="flex items-center gap-4 font-semibold text-charcoal">
                <span>{m.home}</span>
                <span className="rounded-lg bg-charcoal/5 px-2.5 py-1 font-display font-bold">
                  {m.homeScore} – {m.awayScore}
                </span>
                <span>{m.away}</span>
              </div>
              <span className="text-charcoal-muted">{new Date(m.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
