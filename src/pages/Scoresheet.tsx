import { useMemo } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { computeMatchState } from '../lib/eventEngine';
import { useLeague } from '../lib/leagueStore';

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Scoresheet() {
  const { matches, events, activeMatchId, setActiveMatchId } = useLeague();

  const match = useMemo(
    () => matches.find((m) => m.id === activeMatchId) ?? matches[0],
    [matches, activeMatchId]
  );

  const computed = useMemo(
    () => (match ? computeMatchState(match, events) : null),
    [match, events]
  );

  if (!match || !computed) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader title="Scoresheet" subtitle="No matches available" />
      </div>
    );
  }

  const exportCsv = () => {
    const rows = [
      ['Team', 'Jersey', 'Player', 'Pos', 'PTS', 'FGM', 'FGA', '3PM', '3PA', 'FTM', 'FTA', 'REB', 'AST', 'STL', 'BLK', 'TO', 'PF'],
    ];
    (['a', 'b'] as const).forEach((side) => {
      const teamName = match.teamSnapshots[side].name;
      Object.values(computed.playerStats[side]).forEach((ps) => {
        rows.push([
          teamName,
          String(ps.number),
          ps.name,
          ps.position,
          String(ps.pts),
          String(ps.fgm),
          String(ps.fga),
          String(ps.tpm),
          String(ps.tpa),
          String(ps.ftm),
          String(ps.fta),
          String(ps.reb),
          String(ps.ast),
          String(ps.stl),
          String(ps.blk),
          String(ps.turnover),
          String(ps.fouls),
        ]);
      });
    });
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(`khelo-scoresheet-${match.id}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const exportExcel = () => {
    const tableRows = (['a', 'b'] as const)
      .flatMap((side) =>
        Object.values(computed.playerStats[side]).map(
          (ps) =>
            `<tr><td>${match.teamSnapshots[side].name}</td><td>#${ps.number}</td><td>${ps.name}</td><td>${ps.pts}</td><td>${ps.fgm}/${ps.fga}</td><td>${ps.reb}</td><td>${ps.ast}</td><td>${ps.fouls}</td></tr>`
        )
      )
      .join('');
    const html = `<html><head><meta charset="utf-8" /></head><body>
      <h2>${match.competition} — ${match.teamSnapshots.a.name} (${computed.scores.a}) vs ${match.teamSnapshots.b.name} (${computed.scores.b})</h2>
      <p>Date: ${match.date} | Venue: ${match.venue}</p>
      <table border="1"><thead><tr><th>Team</th><th>No.</th><th>Player</th><th>PTS</th><th>FG</th><th>REB</th><th>AST</th><th>PF</th></tr></thead><tbody>${tableRows}</tbody></table>
    </body></html>`;
    downloadFile(`khelo-scoresheet-${match.id}.xls`, html, 'application/vnd.ms-excel');
  };

  const exportPdf = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Scoresheet"
        subtitle="Generated from saved match events · Aadhaar and private identifiers are excluded"
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <select
              value={match.id}
              onChange={(e) => setActiveMatchId(e.target.value)}
              className="cursor-pointer rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-semibold text-charcoal"
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.home} vs {m.away} ({m.date})
                </option>
              ))}
            </select>
            <Button variant="secondary" onClick={exportCsv}><Download size={14} /> CSV</Button>
            <Button variant="secondary" onClick={exportExcel}><FileSpreadsheet size={14} /> Excel</Button>
            <Button onClick={exportPdf}><Printer size={14} /> PDF / Print</Button>
          </div>
        }
      />

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold text-charcoal">
                {match.teamSnapshots.a.name} vs {match.teamSnapshots.b.name}
              </h2>
              <Badge tone="neutral">Official-Format (Unverified Draft)</Badge>
            </div>
            <p className="mt-1 text-xs text-charcoal-muted">
              {match.competition} · {match.date} {match.time} · {match.venue} · Rules: {match.rules.name}
            </p>
          </div>
          <div className="text-right font-display text-2xl font-extrabold text-charcoal">
            {computed.scores.a} – {computed.scores.b}
          </div>
        </div>

        {/* Officials */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-ivory/70 p-3 text-xs text-charcoal-muted sm:grid-cols-3">
          <span><strong>Crew Chief:</strong> {match.officials.crewChief || '—'}</span>
          <span><strong>Umpire 1:</strong> {match.officials.umpire1 || '—'}</span>
          <span><strong>Umpire 2:</strong> {match.officials.umpire2 || '—'}</span>
          <span><strong>Scorer:</strong> {match.officials.scorer || '—'}</span>
          <span><strong>Timer:</strong> {match.officials.timer || '—'}</span>
          <span><strong>Shot Clock:</strong> {match.officials.shotClockOperator || '—'}</span>
        </div>

        {/* Box Scores */}
        {(['a', 'b'] as const).map((side) => (
          <div key={side} className="mb-6 last:mb-0">
            <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-charcoal">
              {match.teamSnapshots[side].name} ({match.teamSnapshots[side].collegeOrAcademy}) · Coach: {match.teamSnapshots[side].coach}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-charcoal/10 text-charcoal-muted">
                    <th className="py-2">No.</th>
                    <th className="py-2">Player</th>
                    <th className="px-2 py-2 text-right">PTS</th>
                    <th className="px-2 py-2 text-right">FG</th>
                    <th className="px-2 py-2 text-right">3PT</th>
                    <th className="px-2 py-2 text-right">FT</th>
                    <th className="px-2 py-2 text-right">REB</th>
                    <th className="px-2 py-2 text-right">AST</th>
                    <th className="px-2 py-2 text-right">STL</th>
                    <th className="px-2 py-2 text-right">BLK</th>
                    <th className="px-2 py-2 text-right">TO</th>
                    <th className="px-2 py-2 text-right">PF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/6">
                  {Object.values(computed.playerStats[side]).map((ps) => (
                    <tr key={ps.playerId}>
                      <td className="py-1.5 font-bold">#{ps.number}</td>
                      <td className="py-1.5 font-semibold text-charcoal">{ps.name}</td>
                      <td className="px-2 py-1.5 text-right font-bold">{ps.pts}</td>
                      <td className="px-2 py-1.5 text-right">{ps.fgm}/{ps.fga}</td>
                      <td className="px-2 py-1.5 text-right">{ps.tpm}/{ps.tpa}</td>
                      <td className="px-2 py-1.5 text-right">{ps.ftm}/{ps.fta}</td>
                      <td className="px-2 py-1.5 text-right">{ps.reb}</td>
                      <td className="px-2 py-1.5 text-right">{ps.ast}</td>
                      <td className="px-2 py-1.5 text-right">{ps.stl}</td>
                      <td className="px-2 py-1.5 text-right">{ps.blk}</td>
                      <td className="px-2 py-1.5 text-right">{ps.turnover}</td>
                      <td className="px-2 py-1.5 text-right">{ps.fouls}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      </Card>
    </div>
  );
}
