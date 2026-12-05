import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlaybookProvider } from '../lib/PlaybookContext'
import type { Finding, IndexData, TeamData } from '../types'
import { TeamView } from './TeamView'
import { RateBar } from './ui'

// Synthetic fixtures for UI tests only (not match data).
const rate = (k: number, n: number) => ({ k, n, rate: n ? k / n : null, ci: n ? ([0.4, 0.7] as [number, number]) : null, reliability: 'moderate' as const })
const finding: Finding = {
  id: 'T:dragon:secure',
  kind: 'association',
  family: 'dragon',
  title: 'Dragon take rate: 80% with a numbers edge vs 40% without',
  detail: 'Association only, not cause and effect.',
  stat: rate(8, 10),
  compare: rate(4, 10),
  evidence: ['g1:0', 'g1:1'],
}
const team: TeamData = {
  teamId: 'T',
  name: 'Test Team',
  games: 12,
  wins: 7,
  profile: {},
  involvement: [],
  tempo: { early: { games: 12, killsPerGame: 3, structuresPerGame: 0.1, objectivesPerGame: 2 }, mid: { games: 12, killsPerGame: 5, structuresPerGame: 3, objectivesPerGame: 2 }, late: { games: 6, killsPerGame: 6, structuresPerGame: 4, objectivesPerGame: 1 } },
  draft: { games: 12, picks: [], bans: [], bannedAgainst: [], reliability: 'moderate' },
  findings: [finding],
  matches: [],
}
const index = { teams: [], league: {}, leagueTempo: team.tempo } as unknown as IndexData

function mockFetch(map: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const key = Object.keys(map).find((k) => url.endsWith(k))
      if (!key) return new Response('nope', { status: 404 })
      return new Response(JSON.stringify(map[key]), { headers: { 'content-type': 'application/json' } })
    }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('RateBar', () => {
  it('shows rate, counts and interval', () => {
    render(<RateBar r={rate(8, 10)} />)
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText(/8\/10 · 95% CI 40%–70%/)).toBeInTheDocument()
  })
})

describe('TeamView', () => {
  it('renders findings with their label and saves one to the playbook', async () => {
    mockFetch({ 'teams/T.json': team, 'index.json': index })
    render(
      <PlaybookProvider>
        <TeamView teamId="T" tab="findings" />
      </PlaybookProvider>,
    )
    expect(await screen.findByText(finding.title)).toBeInTheDocument()
    expect(screen.getByTestId('finding')).toHaveTextContent('Association')
    fireEvent.click(screen.getByRole('button', { name: 'Save to playbook' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Saved ✓' })).toBeDisabled())
    expect(JSON.parse(localStorage.getItem('rifttempo.playbook.v1')!).entries[0].title).toBe(finding.title)
  })

  it('shows an error state when the team file is missing', async () => {
    mockFetch({ 'index.json': index })
    render(
      <PlaybookProvider>
        <TeamView teamId="missing" tab="findings" />
      </PlaybookProvider>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 404')
  })
})
