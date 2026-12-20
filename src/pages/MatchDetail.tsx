import { ArrowLeft, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, Field, Modal, PageHeader } from '../components/ui';
import { useLeague } from '../lib/leagueStore';
import { useLiveGameSession } from '../lib/useLiveGameSession';
import { navigate } from '../lib/router';
import { periodLabel } from '../lib/useLiveGame';

export default function MatchDetail({ matchId }: { matchId: string }) {
  const { matches, teams, updateMatch } = useLeague();
  const liveGame = useLiveGameSession();
  const match = matches.find((m) => m.id === matchId);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ date: '', time: '', venue: '', competition: '' });
  const [error, setError] = useState('');

  if (!match) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button variant="secondary" onClick={() => navigate('matches')}><ArrowLeft size={16} /> Back to matches</Button>
        <Card className="p-10 text-center text-sm text-charcoal-muted">This match no longer exists.</Card>
      </div>
    );
  }

  const home = teams.find((t) => t.name === match.home);
  const away = teams.find((t) => t.name === match.away);
  const isLiveGame = match.id === liveGame.match.id;
  const homeScore = isLiveGame ? liveGame.state.teams.a.score : match.homeScore;
  const awayScore = isLiveGame ? liveGame.state.teams.b.score : match.awayScore;
  const toneFor = (status: string): 'success' | 'warning' | 'neutral' =>
    status === 'Live' ? 'success' : status === 'Scheduled' ? 'warning' : 'neutral';

  const openEdit = () => {
    setForm({ date: match.date, time: match.time, venue: match.venue, competition: match.competition });
    setError('');
    setModal(true);
  };

  const submit = () => {
    if (!form.date || !form.time || !form.venue.trim()) {
      setError('Date, time and venue are required.');
      return;
    }
    updateMatch(match.id, { ...form, venue: form.venue.trim(), competition: form.competition || match.competition });
    setModal(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" onClick={() => navigate('matches')} className="px-2"><ArrowLeft size={16} /> All matches</Button>

      <PageHeader
        title={`${match.home} vs ${match.away}`}
        subtitle={match.competition}
        actions={<Badge tone={toneFor(match.status)}>{match.status === 'Scheduled' ? 'Scheduled' : match.status}</Badge>}
      />

      <Card className="p-8">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="text-center">
            <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-bold ${home?.color === 'steel' ? 'bg-steel-soft text-steel-dark' : 'bg-coral-soft text-coral-dark'}`}>
              {home?.short ?? match.home.slice(0, 3).toUpperCase()}
            </span>
            <p className="mt-2 text-sm font-bold text-charcoal">{match.home}</p>
            <p className="text-xs text-charcoal-muted">Home</p>
          </div>
          <p className="font-display text-5xl font-bold text-charcoal">
            {match.status === 'Scheduled' ? 'vs' : `${homeScore}:${awayScore}`}
          </p>
          <div className="text-center">
            <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-bold ${away?.color === 'steel' ? 'bg-steel-soft text-steel-dark' : 'bg-coral-soft text-coral-dark'}`}>
              {away?.short ?? match.away.slice(0, 3).toUpperCase()}
            </span>
            <p className="mt-2 text-sm font-bold text-charcoal">{match.away}</p>
            <p className="text-xs text-charcoal-muted">Away</p>
          </div>
        </div>
        {match.status === 'Live' && (
          <Button className="mt-6 w-full py-3" onClick={() => navigate('main-match')}>
            Open live match center
          </Button>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-charcoal">Match information</h2>
          <Button variant="secondary" onClick={openEdit}><Pencil size={15} /> Reschedule</Button>
        </div>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <p className="text-charcoal-muted">Date <span className="font-semibold text-charcoal">{new Date(match.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
          <p className="text-charcoal-muted">Tip-off <span className="font-semibold text-charcoal">{match.time}</span></p>
          <p className="text-charcoal-muted">Venue <span className="font-semibold text-charcoal">{match.venue}</span></p>
          <p className="text-charcoal-muted">Competition <span className="font-semibold text-charcoal">{match.competition}</span></p>
          <p className="text-charcoal-muted">Status <span className="font-semibold text-charcoal">{match.status}</span></p>
          <p className="text-charcoal-muted">Quarter <span className="font-semibold text-charcoal">{isLiveGame ? periodLabel(liveGame.state.quarter) : match.quarter > 0 ? periodLabel(match.quarter) : 'Not started'}</span></p>
        </div>
      </Card>

      {modal && (
        <Modal title="Reschedule match" onClose={() => setModal(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date" type="date" value={form.date} onChange={(v) => setForm((f) => ({ ...f, date: v }))} />
              <Field label="Tip-off time" type="time" value={form.time} onChange={(v) => setForm((f) => ({ ...f, time: v }))} />
            </div>
            <Field label="Venue" value={form.venue} onChange={(v) => setForm((f) => ({ ...f, venue: v }))} />
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
