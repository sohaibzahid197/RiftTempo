import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlaybookProvider } from '../lib/PlaybookContext'
import type { Finding, GameData, IndexData, ObjectiveWindow, TeamData, TeamReport } from '../types'
import { EvidenceDrawer } from './EvidenceDrawer'
import { GameView } from './GameView'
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
  highlight: ['g1:1'],
  highlightLabel: 'were taken with an edge',
  league: 0.5,
  standsOut: true,
}
const report: TeamReport = {
  games: 12,
  wins: 7,
  profile: {},
  involvement: [],
  tempo: { early: { games: 12, killsPerGame: 3, structuresPerGame: 0.1, objectivesPerGame: 2 }, mid: { games: 12, killsPerGame: 5, structuresPerGame: 3, objectivesPerGame: 2 }, late: { games: 6, killsPerGame: 6, structuresPerGame: 4, objectivesPerGame: 1 } },
  draft: { games: 12, picks: [], bans: [], bannedAgainst: [], reliability: 'moderate', bySide: {
    blue: { record: rate(4, 6), league: rate(12, 20), picks: [{ champion: 'Ahri', count: 3, wins: 2 }] },
    red: { record: rate(3, 6), league: rate(8, 20), picks: [{ champion: 'Lux', count: 2, wins: 1 }] },
  } },
  findings: [finding, { ...finding, id: 'T:baron:secure', kind: 'observed', family: 'baron', title: 'Secures 60% of Baron windows', standsOut: false }],
}
const recent: TeamReport = { ...report, games: 6, wins: 1, findings: [], draft: { ...report.draft, bySide: {
  blue: { record: rate(1, 6), league: rate(3, 10), picks: [{ champion: 'Bard', count: 2, wins: 1 }] },
  red: { record: rate(0, 0), league: rate(7, 10), picks: [] },
} } }
const team: TeamData = {
  teamId: 'T',
  name: 'Test Team',
  matches: [],
  periods: { all: report, recent },
}
const index = {
  teams: [{ teamId: 'T', name: 'Test Team', games: 12, wins: 7, lastPlayed: '' }],
  periods: { all: { label: 'All games', league: {}, leagueTempo: report.tempo }, recent: { label: '2026 only', league: {}, leagueTempo: report.tempo } },
} as unknown as IndexData

const moment = (near: number, oppNear: number, gold: number) => ({
  staleness: 0,
  teams: { T: { near, nearPlayers: [], alive: 5, netWorth: 10000 + gold }, O: { near: oppNear, nearPlayers: [], alive: 4, netWorth: 10000 } },
})
const win = (i: number, over: Partial<ObjectiveWindow>): ObjectiveWindow => ({
  id: `g1:${i}`, gameId: 'g1', seriesId: 's1', family: 'dragon', label: 'Cloud Drake', t: 600, tEnd: 600, location: [10000, 4000],
  takes: { T: 1, O: 0 }, securedBy: 'T', soul: false, state: { '-60': null, '-30': moment(3, 1, -1500), '-15': moment(4, 1, -1500), '0': moment(5, 2, 700) },
  kills: { T: 1, O: 0 }, structures: { T: 0, O: 0 }, evidence: [{ seq: 42 + i, eventId: `e${i}`, at: '' }], contextEvents: [], ...over,
})
const game: GameData = {
  gameId: 'g1', seriesId: 's1', number: 2, event: 'Test Cup', stage: 'Final', date: '2026-01-01T00:00:00Z', rosterSource: 'feed', winner: 'O', duration: 1500,
  teams: { T: { name: 'Test Team', side: 'blue' }, O: { name: 'Other Team', side: 'red' } },
  players: { p1: { name: 'Mid', team: 'T', champion: null, slot: 0 } }, draft: [], events: [],
  windows: [win(0, {}), win(1, { t: 1322, tEnd: 1322, soul: true }), win(2, { t: 1326, tEnd: 1326, family: 'baron', label: 'Baron Nashor', securedBy: 'O' })],
  frames: [{ t: 570, p: { p1: [1000, 2000] }, d: [], n: { T: 1, O: 1 } }, { t: 600, p: { p1: [9000, 4000] }, d: [], n: { T: 1, O: 1 } }],
}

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
  cleanup()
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
    mockFetch({ 'teams/S.json': { ...team, periods: { all: report } }, 'index.json': index })
    render(
      <PlaybookProvider>
        <TeamView teamId="S" tab="findings" />
      </PlaybookProvider>,
    )
    expect(await screen.findByText(finding.title)).toBeInTheDocument()
    const cards = screen.getAllByTestId('finding')
    expect(cards[0]).toHaveTextContent('Association')
    expect(cards[0]).toHaveTextContent('Stands out')
    expect(cards[0]).toHaveTextContent('League 50%')
    expect(cards[1]).not.toHaveTextContent('Stands out')
    fireEvent.click(screen.getAllByRole('button', { name: 'Save to playbook' })[0])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Saved ✓' })).toBeDisabled())
    expect(JSON.parse(localStorage.getItem('rifttempo.playbook.v1')!).entries[0].title).toBe(`${finding.title} (All games)`)
  })

  it('filters findings by type and switches the period', async () => {
    mockFetch({ 'teams/T.json': team, 'index.json': index })
    render(
      <PlaybookProvider>
        <TeamView teamId="T" tab="findings" />
      </PlaybookProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'All games (12)' }))
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'observed' } })
    expect(screen.getAllByTestId('finding').map((x) => x.querySelector('h3')!.textContent)).toEqual(['Secures 60% of Baron windows'])
    expect(screen.getByText('7–5')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '2026 only (6)' }))
    expect(screen.getByText('No findings yet')).toBeInTheDocument()
    expect(screen.getByText('1–5')).toBeInTheDocument()
  })

  it('shows side records and picks for the selected draft period', async () => {
    mockFetch({ 'teams/T.json': team, 'index.json': index })
    render(<PlaybookProvider><TeamView teamId="T" tab="draft" /></PlaybookProvider>)
    expect(await screen.findByText('By map side')).toBeInTheDocument()
    const blue = screen.getByText('Blue side').closest('.card') as HTMLElement
    const red = screen.getByText('Red side').closest('.card') as HTMLElement
    expect(within(blue).getByText(/1\/6 · 95% CI/)).toBeInTheDocument()
    expect(within(blue).getByText('League 30%')).toBeInTheDocument()
    expect(within(blue).getByText('Bard').closest('li')).toHaveTextContent('2 · 1–1')
    expect(within(red).getByText('No games on this side.')).toBeInTheDocument()
    expect(within(red).getByText('League 70%')).toBeInTheDocument()
    expect(screen.getByText('Side, opponent and patch all affect these results, so this is a record, not a reason.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'All games (12)' }))
    expect(within(blue).getByText(/4\/6 · 95% CI/)).toBeInTheDocument()
    expect(within(blue).getByText('League 60%')).toBeInTheDocument()
    expect(within(blue).getByText('Ahri').closest('li')).toHaveTextContent('3 · 2–1')
    expect(within(red).getByText('Lux').closest('li')).toHaveTextContent('2 · 1–1')
    expect(within(red).queryByText('No games on this side.')).toBeNull()
  })

  it('does not show a finding saved from one period as saved in the other', async () => {
    mockFetch({ 'teams/P.json': { ...team, periods: { all: report, recent: report } }, 'index.json': index })
    render(
      <PlaybookProvider>
        <TeamView teamId="P" tab="findings" />
      </PlaybookProvider>,
    )
    fireEvent.click((await screen.findAllByRole('button', { name: 'Save to playbook' }))[0])
    expect(screen.getAllByRole('button', { name: 'Saved ✓' })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'All games (12)' }))
    expect(screen.queryByRole('button', { name: 'Saved ✓' })).toBeNull()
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

describe('EvidenceDrawer', () => {
  it('marks exactly the counted rows, shows near counts and holds focus', async () => {
    mockFetch({ 'games/g1.json': game })
    render(<EvidenceDrawer finding={finding} teamId="T" onClose={() => {}} />)
    const rows = (await screen.findAllByRole('row')).slice(1)
    expect(rows.map((r) => r.textContent!.includes('●'))).toEqual([false, true])
    expect(rows[0]).toHaveTextContent('3 v 1')
    expect(rows[1]).toHaveTextContent('Cloud Drake (Dragon Soul)')
    expect(screen.getByRole('dialog')).toHaveTextContent('The 1 rows marked ● were taken with an edge.')
    expect(screen.getByRole('button', { name: 'Close evidence' })).toHaveFocus()
  })
})

describe('GameView', () => {
  it('shows the window from the chosen side and keeps a note typed after saving', async () => {
    mockFetch({ 'games/g1.json': game, 'index.json': index })
    render(
      <PlaybookProvider>
        <GameView gameId="g1" focus="T" window={0} />
      </PlaybookProvider>,
    )
    const inspector = await screen.findByTestId('window-inspector')
    const row = (name: string) => [...inspector.querySelectorAll('tr')].find((r) => r.textContent!.startsWith(name))!
    expect(row('t-60s')).toHaveTextContent('No snapshot within 10 s')
    expect(row('t-30s')).toHaveTextContent('3 v 15 v 4-1,500')
    expect(row('Take')).toHaveTextContent('5 v 25 v 4+700')
    // map: y grows upward in the game and downward on screen
    expect(inspector.querySelector('.mm-p-focus')!.parentElement).toHaveAttribute('transform', 'translate(1000 13000)')
    fireEvent.click(screen.getByRole('button', { name: 'Take' }))
    expect(inspector.querySelector('.mm-p-focus')!.parentElement).toHaveAttribute('transform', 'translate(9000 11000)')

    fireEvent.click(screen.getByRole('button', { name: /Save to Test Team playbook/ }))
    fireEvent.change(screen.getByLabelText('Coaching note'), { target: { value: 'typed later' } })
    expect(JSON.parse(localStorage.getItem('rifttempo.playbook.v1')!).entries[0].note).toBe('typed later')
  })
})

describe('PlaybookProvider', () => {
  it('warns when the browser refuses to save', async () => {
    mockFetch({ 'teams/S.json': { ...team, periods: { all: report } }, 'index.json': index })
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    })
    render(
      <PlaybookProvider>
        <TeamView teamId="S" tab="findings" />
      </PlaybookProvider>,
    )
    fireEvent.click((await screen.findAllByRole('button', { name: 'Save to playbook' }))[0])
    expect(await screen.findByRole('alert')).toHaveTextContent('refused to save')
  })
})
