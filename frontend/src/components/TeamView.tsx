import { useState } from 'react'
import { loadIndex, loadTeam } from '../lib/data'
import { clock, FAMILY_NAME, FAMILY_ORDER, pct, shortDate, signed } from '../lib/format'
import { addEntry } from '../lib/playbook'
import { usePlaybook } from '../lib/usePlaybook'
import { href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import type { Finding, FindingKind, IndexData, TeamData } from '../types'
import { EvidenceDrawer } from './EvidenceDrawer'
import { Empty, ErrorState, KindBadge, Loading, RateBar, ReliabilityChip } from './ui'

const TABS = [
  ['findings', 'Findings'],
  ['objectives', 'Objective windows'],
  ['tempo', 'Phase tempo'],
  ['draft', 'Draft'],
  ['matches', 'Matches'],
] as const

export function TeamView({ teamId, tab }: { teamId: string; tab: string }) {
  const state = useAsync(() => Promise.all([loadTeam(teamId), loadIndex()]), [teamId])
  if (state.status === 'loading') return <Loading label="Loading team" />
  if (state.status === 'error') return <ErrorState message={state.error} hint="Pick another team from the list." />
  const [team, index] = state.data
  const last = team.matches[0]
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Scouting target</div>
          <h1>{team.name}</h1>
          <div className="meta-row">
            <span>
              <b className="num">{team.games}</b> games
            </span>
            <span>
              <b className="num">
                {team.wins}–{team.games - team.wins}
              </b>{' '}
              record
            </span>
            <span>
              <b className="num">{Object.values(team.profile).reduce((a, p) => a + p.windows.length, 0)}</b> objective windows
            </span>
            {last && <span className="muted">Latest game {shortDate(last.date)}</span>}
          </div>
        </div>
        <a className="btn" href={href({ name: 'playbook', opponent: teamId })}>
          Open playbook →
        </a>
      </header>
      <nav className="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <a key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} href={href({ name: 'team', teamId, tab: id })}>
            {label}
          </a>
        ))}
      </nav>
      {tab === 'findings' && <Findings team={team} />}
      {tab === 'objectives' && <Objectives team={team} index={index} />}
      {tab === 'tempo' && <Tempo team={team} index={index} />}
      {tab === 'draft' && <Draft team={team} />}
      {tab === 'matches' && <Matches team={team} />}
    </div>
  )
}

function Findings({ team }: { team: TeamData }) {
  const [open, setOpen] = useState<Finding | null>(null)
  const [kind, setKind] = useState<FindingKind | 'all'>('all')
  const [family, setFamily] = useState<string>('all')
  const { pb, update } = usePlaybook()
  const saved = new Set(pb.entries.filter((e) => e.opponentId === team.teamId).map((e) => e.title))
  const list = team.findings.filter((f) => (kind === 'all' || f.kind === kind) && (family === 'all' || f.family === family))
  const families = FAMILY_ORDER.filter((f) => team.findings.some((x) => x.family === f))

  if (!team.findings.length)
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
          {list.length} of {team.findings.length} findings · only generated with 5+ cases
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
              <ReliabilityChip r={f.stat.reliability} />
            </div>
            <h3>{f.title}</h3>
            <RateBar r={f.stat} compare={f.compare?.rate} />
            <p className="detail">{f.detail}</p>
            <div className="row gap">
              <button className="btn btn-small" onClick={() => setOpen(f)}>
                View evidence ({f.evidence.length})
              </button>
              <button
                className="btn btn-small btn-ghost"
                disabled={saved.has(f.title)}
                onClick={() =>
                  update((p) =>
                    addEntry(p, {
                      opponentId: team.teamId,
                      opponentName: team.name,
                      type: 'finding',
                      kind: f.kind,
                      title: f.title,
                      evidenceText: f.detail,
                      evidenceIds: f.evidence,
                      note: '',
                    }),
                  )
                }
              >
                {saved.has(f.title) ? 'Saved ✓' : 'Save to playbook'}
              </button>
            </div>
          </article>
        ))}
      </div>
      {open && <EvidenceDrawer finding={open} teamId={team.teamId} onClose={() => setOpen(null)} />}
    </section>
  )
}

function Objectives({ team, index }: { team: TeamData; index: IndexData }) {
  const fams = FAMILY_ORDER.filter((f) => team.profile[f])
  return (
    <section>
      <p className="lede">
        One row per objective type. “Edge” = more of {team.name}'s players alive within 2,500 units of the take location 30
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
              <th className="r">Median near t−30 (own v opp)</th>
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
              const p = team.profile[f]
              const lg = index.league[f]
              return (
                <tr key={f}>
                  <td>
                    <b>{FAMILY_NAME[f]}</b> <ReliabilityChip r={p.secured.reliability} />
                  </td>
                  <td className="r num">{p.windows.length}</td>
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
      <h2 className="section-title">Who is at the pit</h2>
      <p className="lede">
        Share of {team.name}'s secured objectives where each player was alive within 2,500 units of the take location at
        the moment of the take. Player names are GRID in-game names; roles are not in the data and are not inferred.
      </p>
      <div className="bars">
        {team.involvement.slice(0, 8).map((p) => (
          <div className="bar-row" key={p.player}>
            <span className="bar-label">{p.name}</span>
            <RateBar r={p} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Tempo({ team, index }: { team: TeamData; index: IndexData }) {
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
            <div className="muted small">{team.tempo[ph].games} games reached this phase</div>
            {metrics.map(([m, ml]) => {
              const v = team.tempo[ph][m]
              const lg = index.leagueTempo[ph][m]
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

function Draft({ team }: { team: TeamData }) {
  const cols = [
    ['picks', 'Most picked'],
    ['bans', 'Most banned by them'],
    ['bannedAgainst', 'Most banned against them'],
  ] as const
  return (
    <section>
      <p className="lede">
        Draft context from GRID pick and ban events across {team.draft.games} games. Counts only; champion pools change by
        patch, so check the dates in Matches.
      </p>
      <div className="tempo-grid">
        {cols.map(([k, label]) => (
          <div className="card" key={k}>
            <div className="eyebrow">{label}</div>
            {team.draft[k].length === 0 && <div className="muted">No draft events recorded.</div>}
            <ol className="ranked">
              {team.draft[k].map((c) => (
                <li key={c.champion}>
                  <span>{c.champion}</span>
                  <span className="num muted">
                    {c.count} <span className="small">/ {c.games}</span>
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
                  <span className={`side side-${m.side}`}>{m.side}</span>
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
