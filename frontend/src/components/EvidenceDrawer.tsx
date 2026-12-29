import { useEffect, useMemo, useRef } from 'react'
import { loadGame, splitWindowId } from '../lib/data'
import { clock, shortDate, windowLabel } from '../lib/format'
import { href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import type { Finding, GameData, ObjectiveWindow } from '../types'
import { ErrorState, KindBadge, Loading } from './ui'

type Row = { w: ObjectiveWindow; g: GameData }

/** Lists every objective window behind a finding, each linking to the timeline. */
export function EvidenceDrawer({ finding, teamId, onClose }: { finding: Finding; teamId: string; onClose: () => void }) {
  const ids = finding.evidence
  const gameIds = useMemo(() => [...new Set(ids.map((i) => splitWindowId(i).gameId))], [ids])
  const state = useAsync(() => Promise.all(gameIds.map(loadGame)), [gameIds.join(',')])
  const highlight = new Set(finding.highlight)
  const panel = useRef<HTMLElement>(null)

  // Keep keyboard focus inside the dialog, and give it back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panel.current?.querySelector('button')?.focus()
    return () => before?.focus()
  }, [])
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return
    const items = panel.current.querySelectorAll<HTMLElement>('a[href], button, [tabindex="0"]')
    const edge = e.shiftKey ? items[0] : items[items.length - 1]
    if (document.activeElement !== edge && document.activeElement !== panel.current) return
    e.preventDefault()
    ;(e.shiftKey ? items[items.length - 1] : items[0]).focus()
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onClose])

  let rows: Row[] = []
  if (state.status === 'ready') {
    const byId = new Map(state.data.map((g) => [g.gameId, g]))
    rows = ids
      .map((id) => {
        const { gameId, index } = splitWindowId(id)
        const g = byId.get(gameId)
        return g ? { w: g.windows[index], g } : null
      })
      .filter((r): r is Row => !!r && !!r.w)
      .sort((a, b) => b.g.date.localeCompare(a.g.date) || a.w.t - b.w.t)
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside ref={panel} tabIndex={-1} className="drawer" role="dialog" aria-modal="true" aria-label="Evidence" onClick={(e) => e.stopPropagation()} onKeyDown={trapTab}>
        <header className="drawer-head">
          <div>
            <div className="eyebrow">Evidence inspector</div>
            <h2>{finding.title}</h2>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Close evidence">
            ✕
          </button>
        </header>
        <div className="drawer-body">
          <div className="row gap">
            <KindBadge kind={finding.kind} />
            <span className="muted small">{finding.evidenceTotal ? `${finding.evidence.length} of ${finding.evidenceTotal} objective windows, included as short excerpts in this demo` : `${finding.evidence.length} objective windows`}</span>
          </div>
          <p className="detail">{finding.detail}</p>
          <div className="formula">
            <div className="eyebrow">How this is calculated</div>
            Each row is one objective take (Void Grubs grouped per camp). “Near” means alive and within 2,500 map
            units of where the take happened, read from the latest GRID position snapshot at or before that moment.
            {highlight.size > 0 && ` The ${highlight.size} rows marked ● ${finding.highlightLabel}.`}
          </div>
          {state.status === 'loading' && <Loading label="Loading match evidence" />}
          {state.status === 'error' && <ErrorState message={state.error} />}
          {state.status === 'ready' && (
            <div className="table-wrap" role="region" aria-label="Evidence table" tabIndex={0}>
              <table className="table">
                <thead>
                  <tr>
                    <th />
                    <th>Match</th>
                    <th>Objective</th>
                    <th className="r">Time</th>
                    <th className="r">Near t−30</th>
                    <th>Taken by</th>
                    <th>GRID refs</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ w, g }) => {
                    const opp = Object.keys(g.teams).find((t) => t !== teamId)!
                    const s = w.state['-30']
                    return (
                      <tr key={w.id}>
                        <td>{highlight.has(w.id) ? <span className="dot-hl" title={`These rows ${finding.highlightLabel}`}>●</span> : null}</td>
                        <td>
                          <a href={href({ name: 'game', gameId: g.gameId, focus: teamId, window: Number(w.id.split(':').pop()) })}>
                            vs {g.teams[opp].name}
                          </a>
                          <div className="muted small">
                            {shortDate(g.date)} · G{g.number}
                          </div>
                        </td>
                        <td>{windowLabel(w)}</td>
                        <td className="r num">{clock(w.t)}</td>
                        <td className="r num">{s ? `${s.teams[teamId].near} v ${s.teams[opp].near}` : <span className="muted">n/a</span>}</td>
                        <td>
                          {w.securedBy === teamId ? (
                            <span className="tag tag-focus">{g.teams[teamId].name}</span>
                          ) : w.securedBy ? (
                            <span className="tag tag-opp">{g.teams[w.securedBy].name}</span>
                          ) : (
                            <span className="tag">Split</span>
                          )}
                        </td>
                        <td className="mono small muted">
                          {w.evidence.map((r) => `#${r.seq}`).join(' ')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
