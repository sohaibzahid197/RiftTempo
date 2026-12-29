import { useEffect, useRef, useState } from 'react'
import { loadGame, loadIndex } from '../lib/data'
import { clock, FAMILY_NAME, shortDate, signed, windowLabel } from '../lib/format'
import { addEntry, updateNote } from '../lib/playbook'
import { usePlaybook } from '../lib/usePlaybook'
import { go, href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import type { GameData, ObjectiveWindow } from '../types'
import { frameAt } from '../lib/frames'
import { MiniMap } from './MiniMap'
import { Timeline, type KindFilter } from './Timeline'
import { Empty, ErrorState, Loading } from './ui'

const OFFSETS = [-60, -30, -15, 0] as const

export function GameView({ gameId, focus, window: wIdx }: { gameId: string; focus?: string; window?: number }) {
  const state = useAsync(() => loadGame(gameId), [gameId])
  if (state.status === 'loading') return <Loading label="Loading match timeline" />
  if (state.status === 'error') return <ErrorState message={state.error} />
  const game = state.data
  const f = focus && Object.hasOwn(game.teams, focus) ? focus : Object.keys(game.teams)[0]
  return <GameInner game={game} focus={f} selected={wIdx ?? null} />
}

function GameInner({ game, focus, selected }: { game: GameData; focus: string; selected: number | null }) {
  const opp = Object.keys(game.teams).find((t) => t !== focus)!
  const [filter, setFilter] = useState<KindFilter>({ kill: true, tower: true, inhibitor: true, objective: true })
  const [familyFilter, setFamilyFilter] = useState('all')
  const select = (i: number | null) => go({ name: 'game', gameId: game.gameId, focus, window: i ?? undefined })
  const w = selected !== null ? game.windows[selected] : null
  const winner = game.teams[game.winner]?.name
  const idx = useAsync(loadIndex, [])
  const hasTeamPage = idx.status === 'ready' && idx.data.teams.some((t) => t.teamId === focus)

  const visibleWindows = game.windows
    .map((x, i) => [x, i] as const)
    .filter(([x]) => familyFilter === 'all' || x.family === familyFilter)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">
            {hasTeamPage && (
              <>
                <a href={href({ name: 'team', teamId: focus, tab: idx.data.demo ? 'findings' : 'matches' })}>← {game.teams[focus].name}</a> ·{' '}
              </>
            )}
            Macro Decision Timeline
          </div>
          <h1>
            {game.teams[focus].name} <span className="muted">vs</span> {game.teams[opp].name}
          </h1>
          <div className="meta-row">
            <span>
              {game.event} · {game.stage} · Game {game.number}
            </span>
            <span>{shortDate(game.date)}</span>
            <span className="num">{clock(game.duration)}</span>
            <span>
              Winner <b>{winner}</b>
            </span>
            <a className="btn btn-small btn-ghost" href={href({ name: 'game', gameId: game.gameId, focus: opp, window: selected ?? undefined })}>
              Swap perspective
            </a>
          </div>
        </div>
      </header>

      <div className="card">
        <div className="filters">
          {(['kill', 'tower', 'inhibitor', 'objective'] as const).map((k) => (
            <label key={k} className="check">
              <input type="checkbox" checked={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.checked })} />
              {k === 'kill' ? 'Kills' : k === 'tower' ? 'Towers' : k === 'inhibitor' ? 'Inhibitors' : 'Objectives'}
            </label>
          ))}
          <span className="legend">
            <span className="sw sw-focus" /> {game.teams[focus].name} <span className="sw sw-opp" /> {game.teams[opp].name}
          </span>
        </div>
        <div className="timeline-scroll">
          <Timeline game={game} focus={focus} filter={filter} selected={selected} onSelect={select} cursor={w ? w.t : null} />
        </div>
        <div className="muted small">
          {game.excerpt && <b>Demo excerpt: {clock(game.excerpt.from)}–{clock(game.excerpt.to)} of a {clock(game.duration)} game. </b>}
          Shaded bands are objective windows (90 s before to 30 s after each take). Click an objective to inspect it. Gold diff
          is {game.teams[focus].name}'s team net worth minus the opponent's.
        </div>
      </div>

      <div className="split">
        <div className="card window-list">
          <div className="row between">
            <h2 className="section-title">Objective windows</h2>
            <select value={familyFilter} onChange={(e) => setFamilyFilter(e.target.value)} aria-label="Filter objective type">
              <option value="all">All types</option>
              {[...new Set(game.windows.map((x) => x.family))].map((fam) => (
                <option key={fam} value={fam}>
                  {FAMILY_NAME[fam]}
                </option>
              ))}
            </select>
          </div>
          {visibleWindows.length === 0 && <Empty title="No objective takes recorded" />}
          <ul className="wlist">
            {visibleWindows.map(([x, i]) => (
              <li key={x.id}>
                <button className={`wbtn ${selected === i ? 'on' : ''}`} onClick={() => select(i)}>
                  <span className="num">{clock(x.t)}</span>
                  <span>{windowLabel(x)}</span>
                  <span className={x.securedBy === focus ? 'tag tag-focus' : x.securedBy ? 'tag tag-opp' : 'tag'}>
                    {x.securedBy ? game.teams[x.securedBy].name : 'Split'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {w ? (
          <WindowInspector key={w.id} game={game} w={w} focus={focus} opp={opp} />
        ) : (
          <div className="card">
            <Empty title="Select an objective window">
              Choose an objective on the timeline or in the list to see who was near it, what happened around it and the GRID
              events behind it.
            </Empty>
          </div>
        )}
      </div>
    </div>
  )
}

function WindowInspector({ game, w, focus, opp }: { game: GameData; w: ObjectiveWindow; focus: string; opp: string }) {
  const [offset, setOffset] = useState<number>(-30)
  const [note, setNote] = useState('')
  const { pb, update } = usePlaybook()
  const st = w.state[String(offset)]
  const frame = frameAt(game.frames, w.t + offset)
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    card.current?.scrollIntoView?.({ block: 'nearest' }) // newer browsers return a promise: do not return it
  }, [])
  const label = windowLabel(w)
  const title = `${label} at ${clock(w.t)} — ${game.teams[focus].name} vs ${game.teams[opp].name} (${shortDate(game.date)}, G${game.number})`
  const saved = pb.entries.find((e) => e.title === title && e.opponentId === focus)
  const ctx = game.events.filter((e) => w.contextEvents.includes(e.ref.eventId))

  const s30 = w.state['-30']
  const summary = [
    `${label} taken at ${clock(w.t)} by ${w.securedBy ? game.teams[w.securedBy].name : 'both teams (split camp)'}.`,
    s30
      ? `30 s before: ${s30.teams[focus].near} ${game.teams[focus].name} vs ${s30.teams[opp].near} ${game.teams[opp].name} players alive within 2,500 units.`
      : '30 s before: no position snapshot within 10 s, so proximity is not reported.',
    `Kills in window: ${w.kills[focus]}–${w.kills[opp]}. Structures: ${w.structures[focus]}–${w.structures[opp]}.`,
  ].join(' ')

  return (
    <div className="card inspector" ref={card} data-testid="window-inspector">
      <div className="eyebrow">Objective window</div>
      <h2>
        {label} <span className="muted num">{clock(w.t)}</span>
      </h2>
      <p className="detail">{summary}</p>
      <div className="inspector-grid">
        <div>
          <div className="seg" role="group" aria-label="Moment">
            {OFFSETS.map((o) => (
              <button key={o} aria-pressed={offset === o} className={`seg-btn ${offset === o ? 'on' : ''}`} onClick={() => setOffset(o)}>
                {o === 0 ? 'Take' : `t${o}s`}
              </button>
            ))}
          </div>
          <MiniMap game={game} frame={frame} focus={focus} location={w.location} />
          <div className="muted small">
            {frame ? `Positions recorded at ${clock(frame.t)}` : 'No position frame'} · ring = 2,500-unit “near” radius around
            the take location · dashed = dead
          </div>
        </div>
        <div>
          <table className="table compact">
            <thead>
              <tr>
                <th>Moment</th>
                <th className="r">Near</th>
                <th className="r">Alive</th>
                <th className="r">Gold diff</th>
              </tr>
            </thead>
            <tbody>
              {OFFSETS.map((o) => {
                const s = w.state[String(o)]
                return (
                  <tr key={o} className={o === offset ? 'hl' : ''}>
                    <td>{o === 0 ? 'Take' : `t${o}s`}</td>
                    {s ? (
                      <>
                        <td className="r num">
                          <span className="c-focus">{s.teams[focus].near}</span> v <span className="c-opp">{s.teams[opp].near}</span>
                        </td>
                        <td className="r num">
                          {s.teams[focus].alive} v {s.teams[opp].alive}
                        </td>
                        <td className="r num">
                          {s.teams[focus].netWorth !== null && s.teams[opp].netWorth !== null
                            ? signed((s.teams[focus].netWorth ?? 0) - (s.teams[opp].netWorth ?? 0))
                            : '–'}
                        </td>
                      </>
                    ) : (
                      <td colSpan={3} className="muted">
                        No snapshot within 10 s
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          {st && (
            <div className="small">
              <span className="muted">Near at this moment: </span>
              {[...st.teams[focus].nearPlayers.map((p) => [p, 'c-focus']), ...st.teams[opp].nearPlayers.map((p) => [p, 'c-opp'])].map(
                ([p, c]) => (
                  <span key={p} className={`chip ${c}`}>
                    {game.players[p]?.name ?? p}
                  </span>
                ),
              )}
            </div>
          )}
          <h3 className="section-title">Events in window</h3>
          <ul className="events">
            {ctx.length === 0 && <li className="muted">No kills or structures in this window.</li>}
            {ctx.map((e) => (
              <li key={e.ref.eventId}>
                <span className="num">{clock(e.t)}</span>
                <span className={e.team === focus ? 'c-focus' : 'c-opp'}>●</span>
                <span>
                  {e.kind === 'kill'
                    ? `${game.players[e.player ?? '']?.name ?? '?'} killed ${game.players[e.victim ?? '']?.name ?? '?'}`
                    : e.kind === 'objective'
                      ? `${game.players[e.player ?? '']?.name ?? '?'} took ${e.label}`
                      : `${e.kind === 'tower' ? 'Tower' : 'Inhibitor'} ${e.structure}`}
                </span>
                <span className="mono muted small">#{e.ref.seq}</span>
              </li>
            ))}
          </ul>
          <details className="refs">
            <summary>GRID source references</summary>
            <div className="mono small">
              series {game.seriesId} · game {game.gameId}
              {w.evidence.map((r) => (
                <div key={r.eventId}>
                  seq #{r.seq} · event {r.eventId} · {r.at}
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
      <div className="save-row">
        <textarea value={saved ? saved.note : note} onChange={(e) => (saved ? update((p) => updateNote(p, saved.id, e.target.value)) : setNote(e.target.value))} placeholder="Coaching note (optional): what should the team look for?" rows={2} aria-label="Coaching note" />
        <button
          className="btn"
          disabled={!!saved}
          onClick={() =>
            update((p) =>
              addEntry(p, {
                opponentId: focus,
                opponentName: game.teams[focus].name,
                type: 'window',
                title,
                evidenceText: summary,
                evidenceIds: [w.id],
                kind: 'observed',
                note,
              }),
            )
          }
        >
          {saved ? 'Saved to playbook ✓' : `Save to ${game.teams[focus].name} playbook`}
        </button>
      </div>
    </div>
  )
}
