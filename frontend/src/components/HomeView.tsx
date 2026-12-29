import { loadIndex } from '../lib/data'
import { shortDate } from '../lib/format'
import { href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import { ErrorState, Loading } from './ui'

export function HomeView() {
  const idx = useAsync(loadIndex, [])
  if (idx.status === 'loading') return <Loading />
  if (idx.status === 'error')
    return (
      <ErrorState
        message={idx.error}
        hint={
          <>
            Build the local dataset first: <code>npm run data</code> (see README → Data setup).
          </>
        }
      />
    )
  const d = idx.data
  return (
    <div className="page">
      <header className="hero">
        <div className="eyebrow">Macro scouting for League of Legends coaching staff</div>
        <h1>How does your next opponent play the map, and draft?</h1>
        <p className="lede">
          RiftTempo reads GRID event data for every game and rebuilds each epic objective as a window: who was near, who was
          alive, the gold state, and the fights and towers around it. It then counts what repeats across a team's games, with
          sample sizes and the source events behind every number, and shows how their draft changes through a Fearless series.
        </p>
      </header>
      <div className="stats">
        <div className="stat">
          <b className="num">{d.gamesIncluded}</b>
          <span>games analysed</span>
        </div>
        <div className="stat">
          <b className="num">{d.windows.toLocaleString('en-US')}</b>
          <span>objective windows</span>
        </div>
        <div className="stat">
          <b className="num">{d.teams.length}</b>
          <span>teams with 5+ games</span>
        </div>
        <div className="stat">
          <b className="num">{d.skipped.length}</b>
          <span>games excluded (see Method)</span>
        </div>
      </div>
      <h2 className="section-title">Choose a team to scout</h2>
      <div className="team-grid">
        {d.teams.map((t) => (
          <a key={t.teamId} className="team-card" href={href({ name: 'team', teamId: t.teamId, tab: 'findings' })} data-testid="team-card">
            <span className="team-name">{t.name}</span>
            <span className="muted small">
              {t.games} games · {t.wins}–{t.games - t.wins} · last {shortDate(t.lastPlayed)}
            </span>
          </a>
        ))}
      </div>
      <p className="muted small foot">
        Data: {d.events.join(', ')} · {d.seriesProcessed} series · built {shortDate(d.generatedAt)}{d.demo ? '' : ` in ${d.buildSeconds}s on this machine`}. Match data provided by GRID. RiftTempo isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
      </p>
    </div>
  )
}
