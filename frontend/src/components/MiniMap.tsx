import type { Frame, GameData } from '../types'

const SIZE = 15000 // Summoner's Rift coordinates span roughly 0–15,000 on both axes

/**
 * Original schematic of the map (no game artwork): lanes, river and bases as
 * simple strokes, plus each player's recorded position in the chosen frame.
 */
export function MiniMap({
  game,
  frame,
  focus,
  location,
  radius = 2500,
}: {
  game: GameData
  frame: Frame | null
  focus: string
  location: [number, number] | null
  radius?: number
}) {
  const y = (v: number) => SIZE - v // game y grows upward
  return (
    <svg className="minimap" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Player positions on a schematic map">
      <rect x="0" y="0" width={SIZE} height={SIZE} rx="500" className="mm-bg" />
      <path d={`M 1200 ${y(1200)} L 1200 ${y(13600)} L 13600 ${y(13600)}`} className="mm-lane" />
      <path d={`M 1200 ${y(1200)} L 13600 ${y(1200)} L 13600 ${y(13600)}`} className="mm-lane" />
      <path d={`M 1200 ${y(1200)} L 13600 ${y(13600)}`} className="mm-lane" />
      <path d={`M 1800 ${y(13000)} Q 7500 ${y(7500)} 13000 ${y(1800)}`} className="mm-river" />
      <circle cx="900" cy={y(900)} r="1100" className="mm-base mm-base-blue" />
      <circle cx="14100" cy={y(14100)} r="1100" className="mm-base mm-base-red" />
      {location && (
        <g>
          <circle cx={location[0]} cy={y(location[1])} r={radius} className="mm-zone" />
          <circle cx={location[0]} cy={y(location[1])} r="260" className="mm-obj" />
        </g>
      )}
      {frame &&
        Object.entries(frame.p).map(([pid, [px, py]]) => {
          const pl = game.players[pid]
          if (!pl) return null
          const dead = frame.d.includes(pid)
          const isFocus = pl.team === focus
          return (
            <g key={pid} transform={`translate(${px} ${y(py)})`} opacity={dead ? 0.35 : 1}>
              {/* names sit above one team and below the other, so clusters stay readable */}
              <circle r="380" className={isFocus ? 'mm-p-focus' : 'mm-p-opp'} strokeDasharray={dead ? '120 90' : undefined} />
              <text className="mm-label" y={isFocus ? -520 : 900} textAnchor="middle">
                {pl.name.slice(0, 8)}
              </text>
              <title>
                {pl.name}
                {pl.champion ? ` (${pl.champion})` : ''}
                {dead ? ' — dead' : ''}
              </title>
            </g>
          )
        })}
    </svg>
  )
}
