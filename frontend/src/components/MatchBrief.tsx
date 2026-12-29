import { useState } from 'react'
import { buildBrief } from '../lib/brief'
import { pct } from '../lib/format'
import type { Finding, PeriodContext, Rate, TeamData, TeamReport } from '../types'
import { EvidenceDrawer } from './EvidenceDrawer'
import { EvidenceButton, RateBar, ReliabilityChip } from './ui'

function WinRecord({ label, record }: { label: string; record: Rate | null }) {
  return (
    <div>
      <strong>{label}:</strong> {record && record.n > 0 ? `${record.k} of ${record.n} (${pct(record.rate)})` : '–'}
    </div>
  )
}

export function MatchBrief({ team, report, ctx }: { team: TeamData; report: TeamReport; ctx: PeriodContext }) {
  const [open, setOpen] = useState<Finding | null>(null)
  const brief = buildBrief(report, ctx, team.name)
  return (
    <article className="match-brief">
      <header className="brief-head">
        <div>
          <h1>Match brief: {team.name}</h1>
          <div className="muted">{ctx.label} · {report.games} games</div>
        </div>
        <button className="btn" onClick={() => window.print()}>Print brief</button>
      </header>
      <section className="card brief-question">
        <h2>Decide before the match</h2>
        <p>{brief.question}</p>
      </section>
      {brief.points.length ? (
        <ol className="brief-points">
          {brief.points.map(({ finding, standsOut }) => (
            <li className="card" key={finding.id}>
              <h3>{finding.title}</h3>
              <div className="row gap">
                <ReliabilityChip r={finding.stat.reliability} />
                <span className={`tag ${standsOut ? 'tag-standout' : ''}`}>{standsOut ? 'Stands out' : 'Close to league, still worth a look'}</span>
              </div>
              <RateBar r={finding.stat} league={finding.league} />
              <EvidenceButton finding={finding} className="btn btn-ghost btn-small" onOpen={() => setOpen(finding)} />
            </li>
          ))}
        </ol>
      ) : <p>No points available for this period.</p>}
      <div className="brief-details">
        <section className="card brief-section">
          <h2>Baron-for-dragon trade check</h2>
          {brief.tradeCheck ? (
            <>
              <p>{team.name} took a dragon within 60 seconds of {brief.tradeCheck.stat.k} of {brief.tradeCheck.stat.n} enemy Barons</p>
              <RateBar r={brief.tradeCheck.stat} league={brief.tradeCheck.league} />
              {brief.tradeCheck.league === null && <span className="muted">League –</span>}
              <EvidenceButton finding={brief.tradeCheck.finding} className="btn btn-ghost btn-small" onOpen={() => setOpen(brief.tradeCheck!.finding)} />
              <p>All teams, after giving up a Baron:</p>
              <WinRecord label="All teams, games won with the trade" record={brief.tradeCheck.baronTradeGames} />
              <WinRecord label="All teams, games won without it" record={brief.tradeCheck.baronNoTradeGames} />
            </>
          ) : <p>–</p>}
          <p>Counts only. This does not show that the trade causes wins or losses.</p>
        </section>
        <section className="card brief-section">
          <h2>Draft point</h2>
          {brief.draftPoint ? (['g1', 'g3'] as const).map((key) => {
            const pick = brief.draftPoint![key]
            return <p key={key}>{key === 'g1' ? 'Game 1' : 'Games 3–5'}: {pick.champion}, picked in {pick.count} of {pick.games} games, won {pick.wins}</p>
          }) : <p>–</p>}
        </section>
      </div>
      <p className="small muted">Made by fixed rules from recorded GRID events. No AI text.</p>
      {open && <EvidenceDrawer finding={open} teamId={team.teamId} onClose={() => setOpen(null)} />}
    </article>
  )
}