import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { PlaybookProvider } from '../lib/PlaybookContext'
import type { Finding, GameData, IndexData, ObjectiveWindow, TeamData, TeamReport } from '../types'
import { EvidenceDrawer } from './EvidenceDrawer'
import { FearlessPlanner } from './FearlessPlanner'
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
  }, fearless: {
    byGame: [
      { key: 'g1', label: 'Game 1', record: rate(2, 3), picks: [{ champion: 'Ahri', count: 2, wins: 1 }], bans: [{ champion: 'Bard', count: 3 }] },
      { key: 'g2', label: 'Game 2', record: rate(1, 2), picks: [{ champion: 'Lux', count: 1, wins: 0 }], bans: [{ champion: 'Ahri', count: 1 }] },
      { key: 'g3', label: 'Games 3–5', record: rate(0, 0), picks: [], bans: [] },
    ],
    players: [
      { player: 'p1', name: 'Mid', games: 5, champions: [{ champion: 'Ahri', count: 3, wins: 2 }, { champion: 'Lux', count: 2, wins: 1 }] },
      { player: 'p2', name: 'Support', games: 3, champions: [{ champion: 'Ahri', count: 2, wins: 0 }, { champion: 'Bard', count: 1, wins: 1 }] },
      { player: 'p3', name: 'Top', games: 2, champions: [{ champion: 'Lux', count: 2, wins: 1 }] },
    ],
  } },
  findings: [finding, { ...finding, id: 'T:baron:secure', kind: 'observed', family: 'baron', title: 'Secures 60% of Baron windows', standsOut: false }],
}
const recent: TeamReport = { ...report, games: 6, wins: 1, findings: [], draft: { ...report.draft, bySide: {
  blue: { record: rate(1, 6), league: rate(3, 10), picks: [{ champion: 'Bard', count: 2, wins: 1 }] },
  red: { record: rate(0, 0), league: rate(7, 10), picks: [] },
}, fearless: {
  byGame: [
    { key: 'g1', label: 'Game 1', record: rate(1, 1), picks: [{ champion: 'Bard', count: 1, wins: 1 }], bans: [] },
    { key: 'g2', label: 'Game 2', record: rate(0, 0), picks: [], bans: [] },
    { key: 'g3', label: 'Games 3–5', record: rate(0, 0), picks: [], bans: [] },
  ],
  players: [{ player: 'p2', name: 'Support', games: 1, champions: [{ champion: 'Bard', count: 1, wins: 1 }] }],
} } }
const team: TeamData = {
  teamId: 'T',
  name: 'Test Team',
  matches: [],
  periods: { all: report, recent },
}
const index = {
  teams: [{ teamId: 'T', name: 'Test Team', games: 12, wins: 7, lastPlayed: '' }],
  periods: {
    all: { label: 'All games', league: { crossMap: { baronTradeGames: rate(7, 37), baronNoTradeGames: rate(12, 20) } }, leagueTempo: report.tempo },
    recent: { label: '2026 only', league: { crossMap: { baronTradeGames: rate(1, 5), baronNoTradeGames: rate(2, 5) } }, leagueTempo: report.tempo },
  },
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
  it('opens the match brief, shows its evidence, prints, and follows the selected period', async () => {
    const fullReport: TeamReport = {
      ...report,
      findings: [...report.findings, { ...finding, id: 'T:baronTrade', family: null, title: 'Baron trade', stat: rate(4, 10), league: 0.3 }],
      draft: { ...report.draft, fearless: { ...report.draft.fearless, byGame: [
        { key: 'g1', label: 'Game 1', record: rate(4, 6), picks: [{ champion: 'Ahri', count: 4, wins: 3 }], bans: [] },
        { key: 'g3', label: 'Games 3–5', record: rate(2, 5), picks: [{ champion: 'Lux', count: 3, wins: 1 }], bans: [] },
      ] } },
    }
    mockFetch({ 'teams/B.json': { ...team, periods: { all: fullReport, recent } }, 'index.json': index, 'games/g1.json': game })
    const print = vi.fn()
    vi.stubGlobal('print', print)
    window.location.hash = '#/team/B/findings'
    render(<App />)

    const tab = await screen.findByRole('tab', { name: 'Match brief' })
    expect(tab).toHaveAttribute('href', '#/team/B/brief')
    fireEvent.click(tab)
    expect(await screen.findByRole('heading', { name: 'Match brief: Test Team' })).toBeInTheDocument()
    expect(screen.getByText('No points available for this period.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'All games (12)' }))

    expect(screen.getByText(finding.title)).toBeInTheDocument()
    expect(screen.getByText('Secures 60% of Baron windows')).toBeInTheDocument()
    expect(screen.getAllByText('Stands out').length).toBeGreaterThan(0)
    expect(screen.getByText('Close to league, still worth a look')).toBeInTheDocument()
    expect(screen.getAllByText('League 50%').length).toBeGreaterThan(0)
    expect(screen.getAllByText('n 10–24').length).toBeGreaterThan(0)
    const brief = screen.getByRole('heading', { name: 'Match brief: Test Team' }).closest('article')!
    const question = screen.getByRole('heading', { name: 'Decide before the match' }).closest('section')!
    expect(brief.children[1]).toBe(question)
    expect(question).toHaveClass('card')
    const points = within(brief).getByRole('list')
    expect(within(points).getAllByRole('listitem')).toHaveLength(3)
    within(points).getAllByRole('listitem').forEach((point) => expect(point).toHaveClass('card'))
    const trade = screen.getByRole('heading', { name: 'Baron-for-dragon trade check' }).closest('section')!
    expect(trade).toHaveClass('card')
    expect(trade).toHaveTextContent('Test Team took a dragon within 60 seconds of 4 of 10 enemy Barons')
    expect(trade).toHaveTextContent('after giving up a Baron')
    expect(trade).toHaveTextContent('All teams, games won with the trade: 7 of 37 (19%)')
    expect(trade).toHaveTextContent('All teams, games won without it: 12 of 20 (60%)')
    expect(trade.querySelectorAll('.ratebar')).toHaveLength(1)
    expect(screen.getByText(/Counts only\. This does not show that the trade causes wins or losses\./)).toBeInTheDocument()
    const draft = screen.getByRole('heading', { name: 'Draft point' }).parentElement!
    expect(draft).toHaveClass('card')
    expect(draft.parentElement).toBe(trade.parentElement)
    expect(draft).toHaveTextContent('Game 1: Ahri, picked in 4 of 6 games, won 3')
    expect(draft).toHaveTextContent('Games 3–5: Lux, picked in 3 of 5 games, won 1')
    expect(screen.getByText('Test Team take dragon more often than the league. Do we contest it, or trade for something else on the map?')).toBeInTheDocument()
    expect(screen.getByText('Made by fixed rules from recorded GRID events. No AI text.')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'View evidence' })[0])
    expect(await screen.findByRole('dialog', { name: 'Evidence' })).toHaveTextContent(finding.title)
    expect(screen.getByRole('button', { name: 'Close evidence' })).toHaveFocus()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    const tradeEvidence = within(trade).getByRole('button', { name: 'View evidence' })
    tradeEvidence.focus()
    fireEvent.click(tradeEvidence)
    const tradeDrawer = await screen.findByRole('dialog', { name: 'Evidence' })
    expect(within(tradeDrawer).getByRole('heading', { name: 'Baron trade' })).toBeInTheDocument()
    expect(await within(tradeDrawer).findAllByRole('row')).toHaveLength(3)
    fireEvent.click(within(tradeDrawer).getByRole('button', { name: 'Close evidence' }))
    expect(tradeEvidence).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Print brief' }))
    expect(print).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: '2026 only (6)' }))
    expect(screen.getByText('No points available for this period.')).toBeInTheDocument()
    expect(screen.getByText('Too few cases for a clear question. Which recent games should we watch?')).toBeInTheDocument()
    const recentTrade = screen.getByRole('heading', { name: 'Baron-for-dragon trade check' }).closest('section')!
    expect(within(recentTrade).queryByRole('button', { name: 'View evidence' })).toBeNull()
  })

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

  it('plans the available pool and follows the selected draft period', async () => {
    mockFetch({ 'teams/T.json': team, 'index.json': index })
    render(<PlaybookProvider><TeamView teamId="T" tab="draft" /></PlaybookProvider>)
    expect(await screen.findByRole('heading', { name: 'Fearless Draft' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'All games (12)' }))

    const game1 = screen.getByText('Game 1').closest('.card') as HTMLElement
    const game2 = screen.getByText('Game 2').closest('.card') as HTMLElement
    const game3 = screen.getByText('Games 3–5').closest('.card') as HTMLElement
    expect(within(game1).getByText(/2\/3 · 95% CI/)).toBeInTheDocument()
    expect(game1).toHaveTextContent('n 10–24')
    expect(within(game1).getByText('Ahri').closest('li')).toHaveTextContent('2 · 1–1')
    expect(within(game1).getByText('Bard').closest('li')).toHaveTextContent('3')
    expect(within(game2).getByText(/1\/2 · 95% CI/)).toBeInTheDocument()
    expect(within(game2).getByText('Lux').closest('li')).toHaveTextContent('1 · 0–1')
    expect(within(game3).getByText('No games in this group.')).toBeInTheDocument()

    const input = screen.getByLabelText('Champion already picked in this series')
    const options = document.getElementById(input.getAttribute('list')!)!
    expect([...options.querySelectorAll('option')].map((o) => o.value)).toEqual(['Ahri', 'Bard', 'Lux'])
    const mid = screen.getByRole('heading', { name: 'Mid' }).closest('.card') as HTMLElement
    const support = screen.getByRole('heading', { name: 'Support' }).closest('.card') as HTMLElement
    const top = screen.getByRole('heading', { name: 'Top' }).closest('.card') as HTMLElement
    const open = screen.getByText('Most played and still open').closest('.card') as HTMLElement
    expect(mid).toHaveTextContent('5 games for this team')
    expect(within(support).getByRole('heading').nextElementSibling).toHaveTextContent('3 games for this team')
    expect(within(open).getByText('Ahri').closest('li')).toHaveTextContent('5 · 2–3')
    fireEvent.change(input, { target: { value: '  aHrI  ' } })
    fireEvent.submit(input.closest('form')!)
    expect(screen.getByRole('button', { name: 'Remove Ahri' })).toBeInTheDocument()
    expect(mid).toHaveTextContent('1 of 2 champions left')
    expect(mid).toHaveTextContent('3 of 5 games were on champions now gone')
    expect(within(open).queryByText('Ahri')).toBeNull()
    fireEvent.change(input, { target: { value: 'AHRI' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getAllByRole('button', { name: 'Remove Ahri' })).toHaveLength(1)
    fireEvent.change(input, { target: { value: 'Unknown' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText("Not in this team's champion pool.")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove Unknown' })).toBeNull()
    fireEvent.change(input, { target: { value: 'Lux' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(top).toHaveTextContent('0 of 1 champions left')
    expect(top).toHaveTextContent('No champions left from their recorded pool.')
    expect(top).toHaveTextContent('2 of 2 games were on champions now gone')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ahri' }))
    expect(mid).toHaveTextContent('1 of 2 champions left')
    expect(within(open).getByText('Ahri')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear series' }))
    expect(mid).toHaveTextContent('2 of 2 champions left')
    expect(top).toHaveTextContent('1 of 1 champions left')

    fireEvent.click(screen.getByRole('button', { name: '2026 only (6)' }))
    expect(screen.getByText('Game 1').closest('.card')).toHaveTextContent('1/1')
    expect(screen.queryByRole('heading', { name: 'Mid' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Support' }).closest('.card')).toHaveTextContent('1 of 1 champions left')
    expect(screen.getByRole('heading', { name: 'Support' }).closest('.card')).toHaveTextContent('1 games for this team')
    expect([...document.getElementById(input.getAttribute('list')!)!.querySelectorAll('option')].map((o) => o.value)).toEqual(['Bard'])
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

describe('FearlessPlanner', () => {
  const champions = (names: string[]) => names.map((champion) => ({ champion, count: 1, wins: 0 }))

  it('matches punctuation-insensitive names and unique prefixes without adding duplicates', () => {
    const summary = {
      ...report.draft.fearless,
      players: [{ player: 'p', name: 'Player', games: 3, champions: champions(["K'Sante", 'Jarvan IV', 'Élan 2']) }],
    }
    render(<FearlessPlanner summary={summary} />)
    const input = screen.getByLabelText('Champion already picked in this series')
    const add = (value: string) => {
      fireEvent.change(input, { target: { value } })
      fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    }
    add(' kSante ')
    expect(screen.getByRole('button', { name: "Remove K'Sante" })).toBeInTheDocument()
    add('jarv')
    expect(screen.getByRole('button', { name: 'Remove Jarvan IV' })).toBeInTheDocument()
    add('JARVAN-IV')
    expect(screen.getAllByRole('button', { name: 'Remove Jarvan IV' })).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Jarvan IV' }))
    add('jarvaniv')
    expect(screen.getByRole('button', { name: 'Remove Jarvan IV' })).toBeInTheDocument()
    add('ÉLAN-2')
    expect(screen.getByRole('button', { name: 'Remove Élan 2' })).toBeInTheDocument()
  })

  it('reports ambiguous prefixes, prefers exact matches, and clears errors when typing', () => {
    const summary = {
      ...report.draft.fearless,
      players: [{ player: 'p', name: 'Player', games: 3, champions: champions(['Jarvan', 'Jarvan IV', 'Jarvan V']) }],
    }
    render(<FearlessPlanner summary={summary} />)
    const input = screen.getByLabelText('Champion already picked in this series')
    fireEvent.change(input, { target: { value: 'jarv' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('More than one champion starts with that: Jarvan, Jarvan IV, Jarvan V.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('button', { name: /Remove Jarvan/ })).toBeNull()
    fireEvent.change(input, { target: { value: 'jarvan' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('button', { name: 'Remove Jarvan' })).toBeInTheDocument()
  })

  it('returns focus to the input after removing a champion or clearing the series', () => {
    render(<FearlessPlanner summary={report.draft.fearless} />)
    const input = screen.getByLabelText('Champion already picked in this series')
    fireEvent.change(input, { target: { value: 'Ahri' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    const remove = screen.getByRole('button', { name: 'Remove Ahri' })
    remove.focus()
    fireEvent.click(remove)
    expect(input).toHaveFocus()
    const clear = screen.getByRole('button', { name: 'Clear series' })
    fireEvent.change(input, { target: { value: 'Unknown' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    clear.focus()
    fireEvent.click(clear)
    expect(input).toHaveFocus()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('compares the top five in all three groups only when each has at least five games', () => {
    const group = (key: 'g1' | 'g2' | 'g3', picks: string[], bans: string[], games = 5) => ({
      key, label: key, record: rate(2, games), picks: champions(picks), bans: champions(bans),
    })
    const g1 = group('g1', ['Ahri', 'Lux', 'Bard', 'Diana', 'Ezreal', 'Outside'], ['Ashe', 'Zyra'])
    const g2 = group('g2', ['Ahri', 'Lux', 'Fizz'], ['Ashe', 'Zyra'])
    const g3 = group('g3', ['Ahri', 'Lux', 'Fizz', 'Corki', 'Outside', 'Another'], ['Ashe', 'Zyra'])
    const summary = { ...report.draft.fearless, byGame: [g3, g1, g2] }
    const { rerender } = render(<FearlessPlanner summary={summary} />)
    const card = screen.getByRole('heading', { name: 'Repeats and changes' }).closest('.card') as HTMLElement
    expect(card).toHaveTextContent('Often banned in every group: Ashe, Zyra')
    expect(card).toHaveTextContent('Often picked in every group: Ahri, Lux')
    expect(card).toHaveTextContent('Top picks only in games 3–5: Corki, Outside')
    expect(card).not.toHaveTextContent('Another')
    expect(card).toHaveTextContent('From the top 5 of each group. A small change in counts can move a champion in or out.')

    for (const key of ['g1', 'g2', 'g3']) {
      rerender(<FearlessPlanner summary={{ ...summary, byGame: [g1, g2, g3].map((g) => g.key === key ? { ...g, record: rate(2, 4) } : g) }} />)
      expect(screen.queryByRole('heading', { name: 'Repeats and changes' })).toBeNull()
    }
    rerender(<FearlessPlanner summary={{ ...summary, byGame: [g1, g2] }} />)
    expect(screen.queryByRole('heading', { name: 'Repeats and changes' })).toBeNull()

    rerender(<FearlessPlanner summary={{ ...summary, byGame: [g1, g2, group('g3', ['Ahri', 'Lux'], ['Other'])] }} />)
    const noRepeats = screen.getByRole('heading', { name: 'Repeats and changes' }).closest('.card') as HTMLElement
    expect(noRepeats).toHaveTextContent('No champion is in the top 5 bans of every group.')
    expect(noRepeats).toHaveTextContent('Top picks only in games 3–5: None.')
    rerender(<FearlessPlanner summary={{ ...summary, byGame: [g1, g2, group('g3', ['Other'], [])] }} />)
    expect(screen.getByText('No champion is in the top 5 picks of every group.')).toBeInTheDocument()
  })
})

describe('EvidenceDrawer', () => {
  it('marks exactly the counted rows, shows near counts and holds focus', async () => {
    mockFetch({ 'games/g1.json': game })
    render(<EvidenceDrawer finding={finding} teamId="T" onClose={() => {}} />)
    const rows = (await screen.findAllByRole('row')).slice(1)
    const tableRegion = screen.getByRole('region', { name: 'Evidence table' })
    expect(tableRegion).toHaveClass('table-wrap')
    expect(tableRegion).toHaveAttribute('tabindex', '0')
    expect(within(tableRegion).getByRole('columnheader', { name: 'GRID refs' })).toBeInTheDocument()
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
