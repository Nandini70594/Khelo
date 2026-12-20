import { useState } from 'react';
import { analyticsQuarters, analyticsScoring } from '../data/mockData';
import { Card, PageHeader } from '../components/ui';
import { teamA, teamB } from '../data/mockData';

function ScoringTrend() {
  const max = Math.max(...analyticsScoring.teamA, ...analyticsScoring.teamB);
  const w = 640;
  const h = 220;
  const pad = 28;
  const step = (w - pad * 2) / (analyticsScoring.labels.length - 1);
  const line = (data: number[]) =>
    data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${pad + i * step} ${h - pad - (v / max) * (h - pad * 2)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <line key={t} x1={pad} x2={w - pad} y1={pad + t * (h - pad * 2)} y2={pad + t * (h - pad * 2)} stroke="#1F2328" strokeOpacity={0.07} />
      ))}
      <path d={line(analyticsScoring.teamA)} fill="none" stroke="#FF704F" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={line(analyticsScoring.teamB)} fill="none" stroke="#477FAF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {analyticsScoring.teamA.map((v, i) => (
        <circle key={`a${i}`} cx={pad + i * step} cy={h - pad - (v / max) * (h - pad * 2)} r={4} fill="#FF704F" />
      ))}
      {analyticsScoring.teamB.map((v, i) => (
        <circle key={`b${i}`} cx={pad + i * step} cy={h - pad - (v / max) * (h - pad * 2)} r={4} fill="#477FAF" />
      ))}
      {analyticsScoring.labels.map((l, i) => (
        <text key={l} x={pad + i * step} y={h - 6} textAnchor="middle" fontSize={11} fill="#6B7280" fontWeight={600}>
          {l}
        </text>
      ))}
    </svg>
  );
}

function QuarterBars() {
  const max = Math.max(...analyticsQuarters.map((q) => Math.max(q.a, q.b)));
  return (
    <div className="flex h-56 items-end gap-6 px-2">
      {analyticsQuarters.map((q) => (
        <div key={q.label} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex h-full w-full items-end justify-center gap-1.5">
            <div className="flex w-1/3 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-bold text-coral-dark">{q.a}</span>
              <div className="w-full rounded-t-lg bg-coral transition-all duration-500" style={{ height: `${(q.a / max) * 100}%` }} />
            </div>
            <div className="flex w-1/3 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-bold text-steel-dark">{q.b}</span>
              <div className="w-full rounded-t-lg bg-steel transition-all duration-500" style={{ height: `${(q.b / max) * 100}%` }} />
            </div>
          </div>
          <span className="text-xs font-bold text-charcoal-muted">{q.label}</span>
        </div>
      ))}
    </div>
  );
}

const tabs = ['Scoring trend', 'By quarter', 'Shooting'] as const;

export default function Analytics() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Scoring trend');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Analytics" subtitle="Head-to-head scoring, last 7 games" />

      <div className="flex items-center gap-2">
        <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-coral-dark shadow-card border border-charcoal/5">
          <span className="h-2.5 w-2.5 rounded-full bg-coral" /> {teamA}
        </span>
        <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-steel-dark shadow-card border border-charcoal/5">
          <span className="h-2.5 w-2.5 rounded-full bg-steel" /> {teamB}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t ? 'bg-charcoal text-white' : 'bg-white border border-charcoal/10 text-charcoal-soft hover:border-charcoal/25'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <Card className="p-6">
        {tab === 'Scoring trend' && <ScoringTrend />}
        {tab === 'By quarter' && <QuarterBars />}
        {tab === 'Shooting' && (
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              ['Field goal %', 47, 44],
              ['Three point %', 38, 41],
            ].map(([label, a, b]) => (
              <div key={label as string} className="rounded-2xl bg-ivory p-5">
                <p className="text-sm font-bold text-charcoal">{label as string}</p>
                <div className="mt-4 space-y-3">
                  {[
                    ['a', a as number],
                    ['b', b as number],
                  ].map(([who, v]) => (
                    <div key={who as string} className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${who === 'a' ? 'bg-coral' : 'bg-steel'}`} />
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-charcoal/8">
                        <div className={`h-full rounded-full ${who === 'a' ? 'bg-coral' : 'bg-steel'}`} style={{ width: `${v}%` }} />
                      </div>
                      <span className="w-10 text-right font-display text-sm font-bold text-charcoal">{v}%</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
