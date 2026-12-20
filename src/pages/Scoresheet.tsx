import { players, teamA, teamB } from '../data/mockData';
import { Badge, PageHeader } from '../components/ui';

function TeamSection({ title, tone }: { title: string; tone: 'coral' | 'steel' }) {
  const roster = players.filter((p) => (tone === 'coral' ? 't1' : 't2') === p.teamId);
  const head = tone === 'coral' ? 'bg-coral text-white' : 'bg-steel text-white';
  return (
    <div className="print-flat rounded-2xl bg-white shadow-card border border-charcoal/5 overflow-hidden">
      <div className={`flex items-center justify-between px-5 py-3 ${head}`}>
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">{title}</h2>
        <span className="text-xs font-semibold opacity-80">Head coach: {tone === 'coral' ? 'Daniel Okafor' : 'Marta Silva'}</span>
      </div>
      <div className="scrollbar-slim overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-charcoal/8 text-[11px] uppercase tracking-wider text-charcoal-muted">
              <th className="px-4 py-3 font-semibold">No.</th>
              <th className="px-4 py-3 font-semibold">Player</th>
              <th className="px-3 py-3 font-semibold text-center">1</th>
              <th className="px-3 py-3 font-semibold text-center">2</th>
              <th className="px-3 py-3 font-semibold text-center">3</th>
              <th className="px-3 py-3 font-semibold text-center">4</th>
              <th className="px-3 py-3 font-semibold text-center">Pts</th>
              <th className="px-3 py-3 font-semibold text-center">Fouls</th>
              <th className="px-3 py-3 font-semibold text-center">Min</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal/6">
            {roster.map((p, i) => (
              <tr key={p.id} className="hover:bg-ivory/60">
                <td className="px-4 py-2.5 font-bold text-charcoal">#{p.number}</td>
                <td className="px-4 py-2.5 font-semibold text-charcoal">{p.name}</td>
                {[1, 2, 3, 4].map((q) => (
                  <td key={q} className="px-3 py-2.5 text-center text-charcoal-soft tabular-nums">
                    {q <= 3 ? String((i + q) * 2 % 9) : '–'}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-center font-display font-bold text-charcoal">{p.ppg | 0}</td>
                <td className="px-3 py-2.5 text-center text-charcoal-soft">{i % 4}</td>
                <td className="px-3 py-2.5 text-center text-charcoal-soft tabular-nums">{24 + i * 3}</td>
              </tr>
            ))}
            <tr className="bg-ivory font-bold">
              <td className="px-4 py-2.5" colSpan={2}>Totals</td>
              <td className="px-3 py-2.5" colSpan={4} />
              <td className="px-3 py-2.5 text-center font-display text-charcoal">{tone === 'coral' ? '78' : '74'}</td>
              <td className="px-3 py-2.5 text-center text-charcoal">7</td>
              <td className="px-3 py-2.5" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Scoresheet() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="no-print">
        <PageHeader
          title="FIBA Scoresheet"
          subtitle="Official match record · Khelo Premier League · Matchday 18"
          actions={<Badge tone="success">Provisional</Badge>}
        />
        <p className="mt-3 text-sm text-charcoal-muted">Use your browser's print function to produce the official paper sheet.</p>
      </div>
      <div className="print-flat rounded-2xl bg-white p-6 shadow-card border border-charcoal/5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 pb-5">
          <div>
            <p className="font-display text-lg font-bold text-charcoal">{teamA} vs {teamB}</p>
            <p className="text-sm text-charcoal-muted">20 December 2026 · 19:30 · Metro Arena · Commissioner: Ava Kim</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold text-charcoal">78 : 74</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Final score · Q3 7:12</p>
          </div>
        </div>
        <div className="grid gap-4 pt-5 text-sm sm:grid-cols-3">
          {[
            ['Game officials', 'R. Duarte, S. Kimani'],
            ['Scorekeeper', 'A. Novak'],
            ['Shot clock operator', 'L. Brandt'],
          ].map(([l, v]) => (
            <div key={l}>
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">{l}</p>
              <p className="mt-0.5 font-semibold text-charcoal">{v}</p>
            </div>
          ))}
        </div>
      </div>
      <TeamSection title={teamA} tone="coral" />
      <TeamSection title={teamB} tone="steel" />
    </div>
  );
}
