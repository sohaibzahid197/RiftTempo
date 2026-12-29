import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'team'; teamId: string; tab: string }
  | { name: 'game'; gameId: string; focus?: string; window?: number }
  | { name: 'playbook'; opponent?: string }
  | { name: 'method' }

function decode(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return part // malformed %-escape typed by hand
  }
}

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const q = new URLSearchParams(query)
  const parts = path.split('/').filter(Boolean).map(decode)
  if (parts[0] === 'team' && parts[1]) return { name: 'team', teamId: parts[1], tab: parts[2] ?? 'findings' }
  if (parts[0] === 'game' && parts[1]) {
    const w = q.get('w')
    return { name: 'game', gameId: parts[1], focus: q.get('focus') ?? undefined, window: w === null ? undefined : Number(w) }
  }
  if (parts[0] === 'playbook') return { name: 'playbook', opponent: parts[1] }
  if (parts[0] === 'method') return { name: 'method' }
  return { name: 'home' }
}

export function href(r: Route): string {
  switch (r.name) {
    case 'home':
      return '#/'
    case 'team':
      return `#/team/${encodeURIComponent(r.teamId)}/${r.tab}`
    case 'game': {
      const q = new URLSearchParams()
      if (r.focus) q.set('focus', r.focus)
      if (r.window !== undefined) q.set('w', String(r.window))
      const qs = q.toString()
      return `#/game/${encodeURIComponent(r.gameId)}${qs ? `?${qs}` : ''}`
    }
    case 'playbook':
      return r.opponent ? `#/playbook/${encodeURIComponent(r.opponent)}` : '#/playbook'
    case 'method':
      return '#/method'
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function go(r: Route): void {
  window.location.hash = href(r)
}
