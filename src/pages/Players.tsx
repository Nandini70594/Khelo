import { useMemo, useState } from 'react';
import { Avatar, Card, PageHeader } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { navigate } from '../lib/router';

export default function Players() {
  const { players, teams } = useLeague();
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('All');

  const filtered = useMemo(
    () =>
      players
        .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || String(p.number).includes(query))
        .filter((p) => teamFilter === 'all' || p.teamId === teamFilter)
        .filter((p) => positionFilter === 'All' || p.position === positionFilter),
    [players, query, teamFilter, positionFilter]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Players"
        subtitle={`${players.length} players across the league · click a row for full details`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search players or jersey number"
          className="min-w-56 flex-1 rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20"
        />
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal focus:border-coral focus:outline-none"
        >
          <option value="all">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <div className="flex gap-2">
          {['All', 'PG', 'SG', 'SF', 'PF', 'C'].map((pos) => (
            <button
              key={pos}
              onClick={() => setPositionFilter(pos)}
              className={`cursor-pointer rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                positionFilter === pos ? 'bg-charcoal text-white' : 'bg-white border border-charcoal/10 text-charcoal-soft hover:border-charcoal/25'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="scrollbar-slim overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/8 text-xs uppercase tracking-wider text-charcoal-muted">
                <th className="px-6 py-4 font-semibold">Player</th>
                <th className="px-4 py-4 font-semibold">Team</th>
                <th className="px-4 py-4 font-semibold">No.</th>
                <th className="px-4 py-4 font-semibold">Pos</th>
                <th className="px-4 py-4 font-semibold">PPG</th>
                <th className="px-4 py-4 font-semibold">RPG</th>
                <th className="px-4 py-4 font-semibold">APG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/6">
              {filtered.map((p) => {
                const team = teams.find((t) => t.id === p.teamId);
                const tone = team?.color === 'steel' ? 'steel' : 'coral';
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`player/${p.id}`)}
                    className="cursor-pointer transition-colors hover:bg-ivory/70"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name} tone={tone} />
                        <div>
                          <p className="font-semibold text-charcoal">{p.name}</p>
                          <p className="text-xs text-charcoal-muted">{p.age} yrs · {p.height}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-charcoal-soft">{team?.short ?? '—'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${tone === 'coral' ? 'bg-coral-soft text-coral-dark' : 'bg-steel-soft text-steel-dark'}`}>
                        {p.number}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-charcoal-soft">{p.position}</td>
                    <td className="px-4 py-3.5 font-display font-bold text-charcoal">{p.ppg.toFixed(1)}</td>
                    <td className="px-4 py-3.5 text-charcoal-soft">{p.rpg.toFixed(1)}</td>
                    <td className="px-4 py-3.5 text-charcoal-soft">{p.apg.toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="p-10 text-center text-sm text-charcoal-muted">No players match your filters.</p>
        )}
      </Card>
    </div>
  );
}
