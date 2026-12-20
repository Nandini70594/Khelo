import { historySeasons } from '../data/mockData';
import { Card, PageHeader } from '../components/ui';

export default function History() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="History" subtitle="Past champions, finals and MVPs" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {historySeasons.map((h, i) => (
          <Card key={h.id} className={`p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift ${i === 0 ? 'ring-2 ring-coral/30' : ''}`}>
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-bold text-charcoal">{h.season}</p>
              {i === 0 && <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-xs font-bold text-coral-dark">Reigning</span>}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">Champion</p>
            <p className="mt-1 font-display text-xl font-bold text-coral-dark">{h.champion}</p>
            <div className="mt-4 space-y-1.5 text-sm">
              <p className="text-charcoal-muted">Runner-up <span className="font-semibold text-steel-dark">{h.runnerUp}</span></p>
              <p className="text-charcoal-muted">Final <span className="font-semibold text-charcoal">{h.finalScore}</span></p>
              <p className="text-charcoal-muted">MVP <span className="font-semibold text-charcoal">{h.mvp}</span></p>
              <p className="text-charcoal-muted">Games played <span className="font-semibold text-charcoal">{h.gamesPlayed}</span></p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
