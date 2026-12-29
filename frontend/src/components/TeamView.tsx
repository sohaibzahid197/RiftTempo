import { useState } from 'react'
import { loadIndex, loadTeam } from '../lib/data'
import { clock, FAMILY_NAME, FAMILY_ORDER, pct, shortDate, signed } from '../lib/format'
import { addEntry } from '../lib/playbook'
import { usePlaybook } from '../lib/usePlaybook'
import { href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import type { FamilyProfile, Finding, FindingKind, PeriodContext, PeriodKey, TeamData, TeamReport } from '../types'
import { EvidenceDrawer } from './EvidenceDrawer'
import { FearlessPlanner } from './FearlessPlanner'
import { MatchBrief } from './MatchBrief'
import { Empty, ErrorState, EvidenceButton, KindBadge, Loading, RateBar, ReliabilityChip } from './ui'

const TABS = [
  ['findings', 'Findings'],
  ['brief', 'Match brief'],
  ['objectives', 'Objective windows'],
  ['tempo', 'Phase tempo'],
  ['draft', 'Draft'],
  ['matches', 'Matches'],
] as const

export function TeamView({ teamId, tab: requested }: { teamId: string; tab: string }) {
  const [period, setPeriod] = useState<PeriodKey>('recent') // coaches prepare on current games
  const state = useAsync(() => Promise.all([loadTeam(teamId), loadIndex()]), [teamId])
  if (state.status === 'loading') return <Loading label="Loading team" />
  if (state.status === 'error') return <ErrorState message={state.error} hint="Pick another team from the list." />
  const [team, index] = state.data
  const tabs = TABS.filter(([id]) => id !== 'matches' || !index.demo) // the hosted demo has no match list
  const tab = tabs.some(([id]) => id === requested) ? requested : 'findings'
  const lastPlayed = team.matches[0]?.date ?? index.teams.find((t) => t.teamId === teamId)?.lastPlayed
  const key = tab !== 'matches' && team.periods[period] ? period : 'all' // Matches lists every game
  const report = team.periods[key] ?? team.periods.all
  const ctx = index.periods[key]
  return (
    <div className={`page ${tab === 'brief' ? 'brief-page' : ''}`}>
      <header className="page-head">
        <div>
          <div className="eyebrow">Scouting target</div>
          <h1>{team.name}</h1>
          <div className="meta-row">
            <span>
              <b className="num">{report.games}</b> games
            </span>
            <span>
              <b className="num">
                {report.wins}–{report.games - report.wins}
              </b>{' '}
              record
            </span>
            <span>
              <b className="num">{Object.values(report.profile).reduce((a, p) => a + windowCount(p), 0)}</b> objective windows
            </span>
            {lastPlayed && <span className="muted">Latest game {shortDate(lastPlayed)}</span>}
          </div>
        </div>
        <a className="btn" href={href({ name: 'playbook', opponent: teamId })}>
          Open playbook →
        </a>
      </header>
      <nav className="tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <a key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} href={href({ name: 'team', teamId, tab: id })}>
            {label}
          </a>
        ))}
      </nav>
      {tab !== 'matches' && team.periods.recent && (
        <div className="seg" role="group" aria-label="Games included">
          {(['all', 'recent'] as const).map((p) => (
            <button key={p} aria-pressed={key === p} className={`seg-btn ${key === p ? 'on' : ''}`} onClick={() => setPeriod(p)}>
              {index.periods[p].label} ({team.periods[p]?.games})
            </button>
          ))}
        </div>
      )}
      {tab === 'findings' && <Findings key={key} team={team} report={report} ctx={ctx} />}
      {tab === 'brief' && <MatchBrief key={key} team={team} report={report} ctx={ctx} />}
      {tab === 'objectives' && <Objectives team={team} report={report} ctx={ctx} />}
      {tab === 'tempo' && <Tempo team={team} report={report} ctx={ctx} />}
      {tab === 'draft' && <Draft report={report} />}
      {tab === 'matches' && <Matches team={team} />}
    </div>
  )
}

const windowCount = (p: FamilyProfile) => p.windowTotal ?? p.windows.length

type TabProps = { team: TeamData; report: TeamReport; ctx: PeriodContext }

function Findings({ team, report, ctx }: TabProps) {
  const [open, setOpen] = useState<Finding | null>(null)
  const [kind, setKind] = useState<FindingKind | 'all'>('all')
  const [family, setFamily] = useState<string>('all')
  const { pb, update } = usePlaybook()
  const saved = new Set(pb.entries.filter((e) => e.opponentId === team.teamId).map((e) => e.title))
  // The same sentence can appear in both periods with different evidence, so the period is part of the saved title.
  const savedTitle = (f: Finding) => `${f.title} (${ctx.label})`
  const list = report.findings.filter((f) => (kind === 'all' || f.kind === kind) && (family === 'all' || f.family === family))
  const families = FAMILY_ORDER.filter((f) => report.findings.some((x) => x.family === f))

  if (!report.findings.length)
    return <Empty title="No findings yet">This team has too few objective windows (fewer than 5 per type) for any finding.</Empty>
  return (
    <section>
      <div className="filters">
        <label>
          Type
          <select value={kind} onChange={(e) => setKind(e.target.value as FindingKind | 'all')}>
            <option value="all">All</option>
            <option value="observed">Observed</option>
            <option value="calculated">Calculated</option>
            <option value="association">Association</option>
          </select>
        </label>
        <label>
          Objective
          <select value={family} onChange={(e) => setFamily(e.target.value)}>
            <option value="all">All</option>
            {families.map((f) => (
              <option key={f} value={f}>
                {FAMILY_NAME[f]}
              </option>
            ))}
          </select>
        </label>
        <span className="muted small">
          {list.length} of {report.findings.length} findings · 5+ cases each · what stands out first
        </span>
      </div>
      {list.length === 0 && <Empty title="No findings match these filters" />}
      <div className="cards">
        {list.map((f) => (
          <article className="card finding" key={f.id} data-testid="finding">
            <div className="row between">
              <div className="row gap">
                <KindBadge kind={f.kind} />
                {f.family && <span className="tag">{FAMILY_NAME[f.family]}</span>}
              </div>
              <div className="row gap">
                {f.standsOut && (
                  <span className="tag tag-standout" title="The league value lies outside this team's 95% interval (25+ cases)">
                    Stands out
                  </span>
                )}
                <ReliabilityChip r={f.stat.reliability} />
              </div>
            </div>
            <h3>{f.title}</h3>
            <RateBar r={f.stat} compare={f.compare?.rate} league={f.league} />
            <p className="detail">{f.detail}</p>
            <div className="row gap">
              <EvidenceButton finding={f} showCount onOpen={() => setOpen(f)} />
              <button
                className="btn btn-small btn-ghost"
                disabled={saved.has(savedTitle(f))}
                onClick={() =>
                  update((p) =>
                    addEntry(p, {
                      opponentId: team.teamId,
                      opponentName: team.name,
                      type: 'finding',
                      kind: f.kind,
                      title: savedTitle(f),
                      evidenceText: `${report.games} games. ${f.detail}${f.league !== null ? ` League: ${pct(f.league)}.` : ''}`,
                      evidenceIds: f.evidence,
                      note: '',
                    }),
                  )
                }
              >
                {saved.has(savedTitle(f)) ? 'Saved ✓' : 'Save to playbook'}
              </button>
            </div>
          </article>
        ))}
      </div>
      {open && <EvidenceDrawer finding={open} teamId={team.teamId} onClose={() => setOpen(null)} />}
    </section>
  )
}

function Objectives({ team, report, ctx }: TabProps) {
  const fams = FAMILY_ORDER.filter((f) => report.profile[f])
  return (
    <section>
      <p className="lede">
        One row per objective type. “Near t−30” = median players near, own v
        opponent. “Edge” = more of {team.name}'s players alive within 2,500 units of the take location 30
        seconds before it. League range = spread of per-team secure rates across teams with 10+ windows.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Objective</th>
              <th className="r">Windows</th>
              <th style={{ width: '22%' }}>Secured</th>
              <th className="r">League range</th>
              <th className="r">Near t−30</th>
              <th className="r">Edge at t−30</th>
              <th className="r">Taken with edge</th>
              <th className="r">Taken without</th>
              <th className="r">Gold at t−60</th>
              <th className="r">Kills in window</th>
              <th className="r">Median 1st take</th>
            </tr>
          </thead>
          <tbody>
            {fams.map((f) => {
              const p = report.profile[f]
              const lg = ctx.league[f]
              return (
                <tr key={f}>
                  <td>
                    <b>{FAMILY_NAME[f]}</b> <ReliabilityChip r={p.secured.reliability} />
                  </td>
                  <td className="r num">{windowCount(p)}</td>
                  <td>
                    <RateBar r={p.secured} />
                  </td>
                  <td className="r num muted">{lg?.teamSecureRange ? `${pct(lg.teamSecureRange[0])}–${pct(lg.teamSecureRange[1])}` : '–'}</td>
                  <td className="r num">
                    {p.medianNearOwn ?? '–'} v {p.medianNearOpp ?? '–'}
                  </td>
                  <td className="r num">{pct(p.setupEdge.rate)}</td>
                  <td className="r num">
                    {pct(p.secureWithEdge.rate)} <span className="muted small">({p.secureWithEdge.n})</span>
                  </td>
                  <td className="r num">
                    {pct(p.secureWithoutEdge.rate)} <span className="muted small">({p.secureWithoutEdge.n})</span>
                  </td>
                  <td className="r num">{signed(p.medianGoldDiff)}</td>
                  <td className="r num">
                    {p.killsFor}–{p.killsAgainst}
                  </td>
                  <td className="r num">
                    {p.medianFirstTake !== null ? clock(p.medianFirstTake) : '–'}
                    {lg?.medianFirstTake != null && <div className="muted small">league {clock(lg.medianFirstTake)}</div>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <h2 className="section-title">Who sets up at the pit</h2>
      <p className="lede">
        Share of {team.name}'s secured objectives, in games each player played, where they were already alive within 2,500
        units of the take location 30 seconds before. Latest lineup first. Player names are GRID in-game names; roles are not in the data and are not inferred.
      </p>
      <div className="bars">
        {report.involvement.slice(0, 8).map((p) => (
          <div className="bar-row" key={p.player}>
            <span className="bar-label">
              {p.name}
              {!p.current && <span className="muted small"> not in latest game</span>}
            </span>
            <RateBar r={p} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Tempo({ team, report, ctx }: TabProps) {
  const phases = [
    ['early', 'Early · 0:00–14:00'],
    ['mid', 'Mid · 14:00–25:00'],
    ['late', 'Late · 25:00+'],
  ] as const
  const metrics = [
    ['killsPerGame', 'Kills'],
    ['structuresPerGame', 'Towers + inhibitors'],
    ['objectivesPerGame', 'Epic objective takes'],
  ] as const
  return (
    <section>
      <p className="lede">
        Per-game averages by phase, counted only in games that reached the phase. League = average of all teams with 5+
        games in this dataset. These describe what happened, not why.
      </p>
      <div className="tempo-grid">
        {phases.map(([ph, label]) => (
          <div className="card" key={ph}>
            <div className="eyebrow">{label}</div>
            <div className="muted small">{report.tempo[ph].games} games reached this phase</div>
            {metrics.map(([m, ml]) => {
              const v = report.tempo[ph][m]
              const lg = ctx.leagueTempo[ph][m]
              const max = Math.max(v ?? 0, lg ?? 0, 0.01) * 1.15
              return (
                <div className="tempo-metric" key={m}>
                  <div className="row between">
                    <span>{ml}</span>
                    <span className="num">
                      {v?.toFixed(2) ?? '–'} <span className="muted small">vs {lg?.toFixed(2) ?? '–'}</span>
                    </span>
                  </div>
                  <div className="dual">
                    <div className="dual-focus" style={{ width: `${((v ?? 0) / max) * 100}%` }} />
                    <div className="dual-league" style={{ width: `${((lg ?? 0) / max) * 100}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="legend">
        <span className="sw sw-focus" /> {team.name} <span className="sw sw-league" /> League average
      </div>
    </section>
  )
}

function Draft({ report }: { report: TeamReport }) {
  const cols = [
    ['picks', 'Most picked'],
    ['bans', 'Most banned by them'],
    ['bannedAgainst', 'Most banned against them'],
  ] as const
  return (
    <section>
      <FearlessPlanner summary={report.draft.fearless} />
      <p className="lede">
        Draft context from GRID pick and ban events across {report.draft.games} games. Champion pools change by patch, so
        use the most recent games for draft preparation. W–L is the record when they picked that champion, not a reason they won.
      </p>
      <h2>By map side</h2>
      <div className="tempo-grid">
        {(['blue', 'red'] as const).map((side) => {
          const data = report.draft.bySide[side]
          return (
            <div className="card" key={side}>
              <div className="eyebrow">{side === 'blue' ? 'Blue side' : 'Red side'}</div>
              <RateBar r={data.record} league={data.league.rate} />
              {data.record.n === 0 && <div className="muted">No games on this side.</div>}
              <ol className="ranked">
                {data.picks.map((c) => (
                  <li key={c.champion}>
                    <span>{c.champion}</span>
                    <span className="num muted">{c.count} <span className="small">· {c.wins}–{c.count - c.wins}</span></span>
                  </li>
                ))}
              </ol>
            </div>
          )
        })}
      </div>
      <p className="muted small">Side, opponent and patch all affect these results, so this is a record, not a reason.</p>
      <div className="tempo-grid">
        {cols.map(([k, label]) => (
          <div className="card" key={k}>
            <div className="eyebrow">{label}</div>
            {report.draft[k].length === 0 && <div className="muted">No draft events recorded.</div>}
            <ol className="ranked">
              {report.draft[k].map((c) => (
                <li key={c.champion}>
                  <span>{c.champion}</span>
                  <span className="num muted">
                    {c.count} <span className="small">/ {c.games}</span>
                    {c.wins !== undefined && <span className="small"> · {c.wins}–{c.count - c.wins}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}

function Matches({ team }: { team: TeamData }) {
  const [q, setQ] = useState('')
  const list = team.matches.filter((m) => (m.opponentName + m.event).toLowerCase().includes(q.toLowerCase()))
  return (
    <section>
      <div className="filters">
        <label>
          Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Opponent or event" />
        </label>
        <span className="muted small">{list.length} games</span>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Event</th>
              <th>Opponent</th>
              <th>Side</th>
              <th>Result</th>
              <th className="r">Length</th>
              <th className="r">Objective windows</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((m) => (
              <tr key={m.gameId}>
                <td className="num">{shortDate(m.date)}</td>
                <td>
                  {m.event} <span className="muted small">· {m.stage} · G{m.number}</span>
                </td>
                <td>{m.opponentName}</td>
                <td>
                  <span className={`map-side map-side-${m.side}`}>{m.side}</span>
                </td>
                <td>{m.won ? <span className="win">Win</span> : <span className="loss">Loss</span>}</td>
                <td className="r num">{clock(m.duration)}</td>
                <td className="r num">{m.windows}</td>
                <td className="r">
                  <a className="btn btn-small" href={href({ name: 'game', gameId: m.gameId, focus: team.teamId })}>
                    Timeline →
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
