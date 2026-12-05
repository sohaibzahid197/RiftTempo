import type { GameData, IndexData, TeamData } from '../types'

const cache = new Map<string, Promise<unknown>>()

export class DataError extends Error {
  readonly path: string
  constructor(message: string, path: string) {
    super(message)
    this.path = path
  }
}

async function getJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(`${import.meta.env.BASE_URL}data/${path}`).then(async (r) => {
      if (!r.ok) throw new DataError(`Could not load ${path} (HTTP ${r.status})`, path)
      const type = r.headers.get('content-type') ?? ''
      if (!type.includes('json')) throw new DataError(`${path} is missing. Run the data build first.`, path)
      return r.json()
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return cache.get(path) as Promise<T>
}

export const loadIndex = () => getJson<IndexData>('index.json')
export const loadTeam = (id: string) => getJson<TeamData>(`teams/${encodeURIComponent(id)}.json`)
export const loadGame = (id: string) => getJson<GameData>(`games/${encodeURIComponent(id)}.json`)

/** Window ids are "<gameId>:<index>". */
export function splitWindowId(id: string): { gameId: string; index: number } {
  const i = id.lastIndexOf(':')
  return { gameId: id.slice(0, i), index: Number(id.slice(i + 1)) }
}
