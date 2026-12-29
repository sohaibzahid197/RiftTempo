import { useMemo } from 'react'
import { clock, windowLabel } from '../lib/format'
import type { EventKind, GameData } from '../types'

const W = 1000
const PAD_L = 92
const PAD_R = 12
const ROW = 34

export type KindFilter = Record<EventKind, boolean>

/**
 * Macro Decision Timeline: one SVG with a gold-difference track, each team's
 * kills and structures, and every epic objective take. Objective windows are
 * drawn as bands; clicking one selects it.
 */
export function Timeline({
  game,
  focus,
  filter,
  selected,
  onSelect,
  cursor,
}: {
  game: GameData
  focus: string
  filter: KindFilter
  selected: number | null
  onSelect: (i: number) => void
  cursor: number | null
}) {
  const opp = Object.keys(game.teams).find((t) => t !== focus)!
  const from = game.excerpt?.from ?? 0
  const dur = game.excerpt?.to ?? Math.max(game.duration, ...game.events.map((e) => e.t), 60)
  const x = (t: number) => PAD_L + ((Math.min(dur, Math.max(from, t)) - from) / (dur - from)) * (W - PAD_L - PAD_R)
  const rows = { gold: 0, focus: 1, opp: 2, obj: 3 }
  const top = 22
  const goldH = 56
  const y = (r: number) => (r === 0 ? top : top + goldH + 8 + (r - 1) * ROW)
  const height = y(4) + 26

  const gold = useMemo(() => {
    const pts = game.frames.filter((_, i) => game.excerpt || i % 3 === 0).map((f) => [f.t, (f.n[focus] ?? 0) - (f.n[opp] ?? 0)] as const)
    const max = Math.max(2000, ...pts.map(([, d]) => Math.abs(d)))
    const mid = top + goldH / 2
    const gy = (d: number) => mid - (d / max) * (goldH / 2 - 2)
    const line = pts.map(([t, d], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${gy(d).toFixed(1)}`).join(' ')
    return { line, mid, max }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, focus])

  // Takes only seconds apart would sit on top of each other: stagger them vertically.
  const lift: number[] = game.windows.map(() => 0)
  for (let i = 1; i < game.windows.length; i++) {
    if (x(game.windows[i].t) - x(game.windows[i - 1].t) < 14) {
      if (lift[i - 1] === 0) lift[i - 1] = -8
      lift[i] = -lift[i - 1]
    }
  }

  const ticks = []
  const step = game.excerpt ? 30 : 300
  for (let t = Math.ceil(from / step) * step; t <= dur; t += step) ticks.push(t)

  return (
    <svg className="timeline" viewBox={`0 0 ${W} ${height}`} role="group" aria-label="Macro decision timeline">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 6} y2={height - 20} className="tl-grid" />
          <text x={x(t)} y={height - 6} className="tl-tick" textAnchor="middle">
            {clock(t)}
          </text>
        </g>
      ))}
      {game.windows.map((w, i) => (
        <rect
          key={w.id}
          x={x(w.t - 90)}
          width={Math.max(2, x(w.tEnd + 30) - x(w.t - 90))}
          y={top - 6}
          height={height - top - 14}
          className={`tl-band ${selected === i ? 'on' : ''}`}
          onClick={() => onSelect(i)}
        />
      ))}
      <text x={8} y={gold.mid + 4} className="tl-label">
        Gold diff
      </text>
      <line x1={PAD_L} x2={W - PAD_R} y1={gold.mid} y2={gold.mid} className="tl-zero" />
      <path d={gold.line} className="tl-gold" />
      <text x={PAD_L - 4} y={top + 8} className="tl-tick" textAnchor="end">
        +{Math.round(gold.max / 1000)}k
      </text>
      <text x={PAD_L - 4} y={top + goldH} className="tl-tick" textAnchor="end">
        −{Math.round(gold.max / 1000)}k
      </text>
      {(
        [
          [rows.focus, focus, game.teams[focus].name, 'focus'],
          [rows.opp, opp, game.teams[opp].name, 'opp'],
        ] as const
      ).map(([r, tid, name, cls]) => (
        <g key={tid}>
          <text x={8} y={y(r) + ROW / 2 + 4} className={`tl-label tl-${cls}`}>
            {name.length > 12 ? name.slice(0, 11) + '…' : name}
          </text>
          <line x1={PAD_L} x2={W - PAD_R} y1={y(r) + ROW / 2} y2={y(r) + ROW / 2} className="tl-lane" />
          {game.events
            .filter((e) => e.team === tid && e.kind !== 'objective' && filter[e.kind])
            .map((e) =>
              e.kind === 'kill' ? (
                <circle key={e.ref.eventId} cx={x(e.t)} cy={y(r) + ROW / 2} r={3.4} className={`tl-kill tl-${cls}`}>
                  <title>
                    {clock(e.t)} {game.players[e.player ?? '']?.name ?? 'Unknown'} killed {game.players[e.victim ?? '']?.name ?? '?'}
                  </title>
                </circle>
              ) : (
                <rect key={e.ref.eventId} x={x(e.t) - 3.5} y={y(r) + ROW / 2 - 3.5} width={7} height={7} className={`tl-struct tl-${cls}`} transform={`rotate(45 ${x(e.t)} ${y(r) + ROW / 2})`}>
                  <title>
                    {clock(e.t)} {e.kind === 'inhibitor' ? 'Inhibitor' : 'Tower'} {e.structure}
                  </title>
                </rect>
              ),
            )}
        </g>
      ))}
      <text x={8} y={y(rows.obj) + ROW / 2 + 4} className="tl-label">
        Objectives
      </text>
      <line x1={PAD_L} x2={W - PAD_R} y1={y(rows.obj) + ROW / 2} y2={y(rows.obj) + ROW / 2} className="tl-lane" />
      {cursor !== null && <line x1={x(cursor)} x2={x(cursor)} y1={top - 8} y2={height - 18} className="tl-cursor" />}
      {filter.objective &&
        game.windows.map((w, i) => (
          <g key={w.id} className="tl-obj" onClick={() => onSelect(i)} role="button" tabIndex={0} aria-label={`${windowLabel(w)} at ${clock(w.t)}, ${w.securedBy ? `taken by ${game.teams[w.securedBy].name}` : 'split'}`} onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            onSelect(i)
          }}>
            <circle
              cx={x(w.t)}
              cy={y(rows.obj) + ROW / 2 + lift[i]}
              r={selected === i ? 8 : 6}
              className={w.securedBy === focus ? 'tl-focus-fill' : w.securedBy ? 'tl-opp-fill' : 'tl-split-fill'}
            />
            <text x={x(w.t)} y={y(rows.obj) + ROW / 2 + 3 + lift[i]} textAnchor="middle" className="tl-obj-glyph">
              {glyph(w.family)}
            </text>
            <title>
              {clock(w.t)} {windowLabel(w)} — {w.securedBy ? game.teams[w.securedBy].name : 'split'}
            </title>
          </g>
        ))}
    </svg>
  )
}

function glyph(f: string): string {
  return ({ dragon: 'D', grubs: 'G', herald: 'H', baron: 'B', atakhan: 'A', elder: 'E' } as Record<string, string>)[f] ?? '?'
}
