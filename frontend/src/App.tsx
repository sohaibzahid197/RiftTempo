import { useState } from 'react'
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
          <a className={route.name === 'home' ? 'on' : ''} href={href({ name: 'home' })}>
            Overview
          </a>
          <a className={route.name === 'playbook' ? 'on' : ''} href={href({ name: 'playbook' })}>
            Playbook {pb.entries.length > 0 && <span className="count">{pb.entries.length}</span>}
          </a>
          <a className={route.name === 'method' ? 'on' : ''} href={href({ name: 'method' })}>
            Method & limits
          </a>
        </nav>
        <div className="side-label">Teams</div>
        <input className="side-search" placeholder="Filter teams" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter teams" />
        <nav className="nav teams">
          {teams.map((t) => (
            <a key={t.teamId} className={activeTeam === t.teamId ? 'on' : ''} href={href({ name: 'team', teamId: t.teamId, tab: 'findings' })}>
              <span>{t.name}</span>
              <span className="muted num small">{t.games}</span>
            </a>
          ))}
        </nav>
      </aside>
      <main className="main">
        {route.name === 'home' && <HomeView />}
        {route.name === 'team' && <TeamView key={route.teamId} teamId={route.teamId} tab={route.tab} />}
        {route.name === 'game' && <GameView gameId={route.gameId} focus={route.focus} window={route.window} />}
        {route.name === 'playbook' && <PlaybookView opponent={route.opponent} />}
        {route.name === 'method' && <MethodView />}
      </main>
    </div>
  )
}
