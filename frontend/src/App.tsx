import { useEffect, useState } from 'react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { GameView } from './components/GameView'
import { HomeView } from './components/HomeView'
import { MethodView } from './components/MethodView'
import { PlaybookView } from './components/PlaybookView'
import { TeamView } from './components/TeamView'
import { loadIndex } from './lib/data'
import { PlaybookProvider } from './lib/PlaybookContext'
import { usePlaybook } from './lib/usePlaybook'
import { href, useRoute } from './lib/router'
import { useAsync } from './lib/useAsync'

export default function App() {
  return (
    <PlaybookProvider>
      <Shell />
    </PlaybookProvider>
  )
}

function Shell() {
  const route = useRoute()
  const idx = useAsync(loadIndex, [])
  const { pb } = usePlaybook()
  const [q, setQ] = useState('')
  const activeTeam = route.name === 'team' ? route.teamId : route.name === 'game' ? route.focus : undefined
  const teams = idx.status === 'ready' ? idx.data.teams.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())) : []
  const teamName = idx.status === 'ready' ? idx.data.teams.find((t) => t.teamId === activeTeam)?.name : undefined
  const pageName = { home: 'Overview', team: teamName, game: teamName && `${teamName} match timeline`, playbook: 'Playbook', method: 'Method & limits' }[route.name]
  useEffect(() => {
    document.title = pageName ? `${pageName} · RiftTempo` : 'RiftTempo'
  }, [pageName])
  return (
    <div className="shell">
      <aside className="side">
        <a className="brand" href={href({ name: 'home' })}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <path d="M3 18 L9 10 L13 14 L21 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="21" cy="5" r="2.2" fill="currentColor" />
          </svg>
          RiftTempo
        </a>
        <nav className="nav">
          <a aria-current={route.name === 'home' ? 'page' : undefined} className={route.name === 'home' ? 'on' : ''} href={href({ name: 'home' })}>
            Overview
          </a>
          <a aria-current={route.name === 'playbook' ? 'page' : undefined} className={route.name === 'playbook' ? 'on' : ''} href={href({ name: 'playbook' })}>
            Playbook {pb.entries.length > 0 && <span className="count">{pb.entries.length}</span>}
          </a>
          <a aria-current={route.name === 'method' ? 'page' : undefined} className={route.name === 'method' ? 'on' : ''} href={href({ name: 'method' })}>
            Method & limits
          </a>
        </nav>
        <div className="side-label">Teams</div>
        <input className="side-search" placeholder="Filter teams" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter teams" />
        <nav className="nav teams">
          {teams.map((t) => (
            <a key={t.teamId} aria-current={activeTeam === t.teamId ? 'true' : undefined} className={activeTeam === t.teamId ? 'on' : ''} href={href({ name: 'team', teamId: t.teamId, tab: 'findings' })}>
              <span>{t.name}</span>
              <span className="muted num small">{t.games}</span>
            </a>
          ))}
        </nav>
      </aside>
      <main className="main">
        {idx.status === 'ready' && idx.data.demo && (
          <p className="demo-note">
            <b>Live demo.</b> Statistics from {idx.data.gamesIncluded} real pro games, with {idx.data.demo.games} short match excerpts.{' '}
            <a href={href({ name: 'team', teamId: '47351', tab: 'brief' })}>Start with the Cloud9 Kia brief</a> ·{' '}
            <a href="https://github.com/sohaibzahid197/RiftTempo">Full version on GitHub</a>
          </p>
        )}
        <ErrorBoundary resetKey={JSON.stringify(route)}>
        {route.name === 'home' && <HomeView />}
        {route.name === 'team' && <TeamView key={route.teamId} teamId={route.teamId} tab={route.tab} />}
        {route.name === 'game' && <GameView gameId={route.gameId} focus={route.focus} window={route.window} />}
        {route.name === 'playbook' && <PlaybookView opponent={route.opponent} />}
        {route.name === 'method' && <MethodView />}
        </ErrorBoundary>
      </main>
    </div>
  )
}
