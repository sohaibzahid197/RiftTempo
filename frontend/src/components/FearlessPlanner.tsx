import { useId, useRef, useState } from 'react'
import type { ChampionRecord, FearlessSummary } from '../types'
import { RateBar, ReliabilityChip } from './ui'

function ChampionList({ champions }: { champions: ChampionRecord[] }) {
  return (
    <ol className="ranked">
      {champions.map((c) => (
        <li key={c.champion}>
          <span>{c.champion}</span>
          <span className="num muted">{c.count} <span className="small">· {c.wins}–{c.count - c.wins}</span></span>
        </li>
      ))}
    </ol>
  )
}

function RepeatsAndChanges({ byGame }: { byGame: FearlessSummary['byGame'] }) {
  const g1 = byGame.find((group) => group.key === 'g1')
  const g2 = byGame.find((group) => group.key === 'g2')
  const g3 = byGame.find((group) => group.key === 'g3')
  if (!g1 || !g2 || !g3 || [g1, g2, g3].some((group) => group.record.n < 5)) return null

  const names = (champions: { champion: string }[]) => champions.slice(0, 5).map((c) => c.champion)
  const picks1 = names(g1.picks), picks2 = names(g2.picks), picks3 = names(g3.picks)
  const bans1 = names(g1.bans), bans2 = names(g2.bans), bans3 = names(g3.bans)
  const repeatedBans = bans1.filter((name) => bans2.includes(name) && bans3.includes(name))
  const repeatedPicks = picks1.filter((name) => picks2.includes(name) && picks3.includes(name))
  const laterPicks = picks3.filter((name) => !picks1.includes(name) && !picks2.includes(name))

  return (
    <article className="card section-title">
      <h3>Repeats and changes</h3>
      <p>{repeatedBans.length ? `Often banned in every group: ${repeatedBans.join(', ')}` : 'No champion is in the top 5 bans of every group.'}</p>
      <p>{repeatedPicks.length ? `Often picked in every group: ${repeatedPicks.join(', ')}` : 'No champion is in the top 5 picks of every group.'}</p>
      <p>Top picks only in games 3–5: {laterPicks.length ? laterPicks.join(', ') : 'None.'}</p>
      <p className="muted small">From the top 5 of each group. A small change in counts can move a champion in or out.</p>
    </article>
  )
}

const normalize = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export function FearlessPlanner({ summary }: { summary: FearlessSummary }) {
  const [input, setInput] = useState('')
  const [gone, setGone] = useState<string[]>([])
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const pool = [...new Set(summary.players.flatMap((p) => p.champions.map((c) => c.champion)))].sort()
  const unavailable = new Set(gone.map((c) => c.toLowerCase()))
  const totals = new Map<string, ChampionRecord>()
  for (const player of summary.players) {
    for (const c of player.champions) {
      const current = totals.get(c.champion) ?? { champion: c.champion, count: 0, wins: 0 }
      totals.set(c.champion, { champion: c.champion, count: current.count + c.count, wins: current.wins + c.wins })
    }
  }
  const open = [...totals.values()]
    .filter((c) => !unavailable.has(c.champion.toLowerCase()))
    .sort((a, b) => b.count - a.count || (a.champion < b.champion ? -1 : a.champion > b.champion ? 1 : 0))
    .slice(0, 5)

  function addChampion() {
    const name = normalize(input)
    if (!name) return
    const exact = pool.find((c) => normalize(c) === name)
    const matches = exact ? [exact] : pool.filter((c) => normalize(c).startsWith(name))
    if (matches.length !== 1) {
      setError(matches.length ? `More than one champion starts with that: ${matches.join(', ')}.` : "Not in this team's champion pool.")
      return
    }
    const champion = matches[0]
    if (!unavailable.has(champion.toLowerCase())) setGone([...gone, champion])
    setInput('')
    setError('')
  }

  return (
    <section className="fearless">
      <h2>Fearless Draft</h2>
      <h3 className="section-title">By game in the series</h3>
      <div className="tempo-grid">
        {summary.byGame.map((group) => (
          <article className="card" key={group.key}>
            <div className="row between"><h3>{group.label}</h3><ReliabilityChip r={group.record.reliability} /></div>
            <RateBar r={group.record} label="Record" />
            {group.record.n === 0 ? <p className="muted">No games in this group.</p> : <>
              <div className="eyebrow">Picks</div>
              <ChampionList champions={group.picks} />
              <div className="eyebrow">Bans</div>
              <ol className="ranked">
                {group.bans.map((c) => <li key={c.champion}><span>{c.champion}</span><span className="num muted">{c.count}</span></li>)}
              </ol>
            </>}
          </article>
        ))}
      </div>
      <RepeatsAndChanges byGame={summary.byGame} />
      <h3 className="section-title">What is left</h3>
      <form className="filters fearless-form" onSubmit={(e) => { e.preventDefault(); addChampion() }}>
        <label>
          Champion already picked in this series
          <input ref={inputRef} list={listId} value={input} onChange={(e) => { setInput(e.target.value); setError('') }} aria-invalid={!!error} />
        </label>
        <datalist id={listId}>{pool.map((champion) => <option key={champion} value={champion} />)}</datalist>
        <button className="btn btn-small" type="submit">Add</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="row gap">
        {gone.map((champion) => (
          <button className="btn btn-small btn-ghost" key={champion} aria-label={`Remove ${champion}`} onClick={() => { setGone(gone.filter((c) => c !== champion)); inputRef.current?.focus() }}>
            {champion} ×
          </button>
        ))}
        <button className="btn btn-small btn-ghost" onClick={() => { setGone([]); setError(''); inputRef.current?.focus() }}>Clear series</button>
      </div>
      <div className="tempo-grid section-title">
        {summary.players.map((player) => {
          const available = player.champions.filter((c) => !unavailable.has(c.champion.toLowerCase()))
          const gamesGone = player.champions.filter((c) => unavailable.has(c.champion.toLowerCase())).reduce((n, c) => n + c.count, 0)
          return (
            <article className="card" key={player.player}>
              <h3>{player.name}</h3>
              <p className="muted small">{player.games} games for this team</p>
              <div>{available.length} of {player.champions.length} champions left</div>
              {available.length ? <ChampionList champions={available.slice(0, 5)} /> : <p className="muted">No champions left from their recorded pool.</p>}
              <p className="muted small">{gamesGone} of {player.games} games were on champions now gone</p>
            </article>
          )
        })}
        <article className="card">
          <h3>Most played and still open</h3>
          <ChampionList champions={open} />
        </article>
      </div>
      <p className="muted small">Counts from recorded games. A champion missing here may still be playable, and patch and opponent affect every result.</p>
    </section>
  )
}