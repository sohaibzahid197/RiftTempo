import { describe, expect, it } from 'vitest'
import { clock, pct, signed } from './format'
import { splitWindowId } from './data'
import { frameAt } from './frames'
import { href, parseHash } from './router'
import { buildBrief } from './brief'
import type { Finding, PeriodContext, Rate, TeamReport } from '../types'
import {
  addChecklistItem,
  addEntry,
  emptyPlaybook,
  loadPlaybook,
  removeEntry,
  savePlaybook,
  toggleChecklistItem,
  toMarkdown,
  updateNote,
} from './playbook'

describe('format', () => {
  it('formats game clock', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(1535)).toBe('25:35')
    expect(clock(-4)).toBe('0:00')
  })
  it('formats percentages and signed numbers', () => {
    expect(pct(0.583)).toBe('58%')
    expect(pct(null)).toBe('–')
    expect(signed(2190)).toBe('+2,190')
    expect(signed(-50)).toBe('-50')
    expect(signed(null)).toBe('–')
  })
})

describe('router', () => {
  it('round-trips every route', () => {
    const routes = [
      { name: 'home' },
      { name: 'team', teamId: '47351', tab: 'objectives' },
      { name: 'game', gameId: 'abc-1', focus: '47351', window: 3 },
      { name: 'game', gameId: 'abc-1' },
      { name: 'playbook', opponent: '340' },
      { name: 'method' },
    ] as const
    for (const r of routes) expect(parseHash(href(r))).toEqual({ ...r, ...(r.name === 'game' && !('focus' in r) ? { focus: undefined, window: undefined } : {}) })
  })
  it('defaults the team tab and falls back to home', () => {
    expect(parseHash('#/team/1')).toEqual({ name: 'team', teamId: '1', tab: 'findings' })
    expect(parseHash('#/nonsense')).toEqual({ name: 'home' })
    expect(parseHash('#/team/%')).toEqual({ name: 'team', teamId: '%', tab: 'findings' })
  })
})

describe('frameAt', () => {
  const frames = [10, 13, 16].map((t) => ({ t, p: {}, d: [], n: {} }))
  it('uses the latest frame at or before the moment, never a later one', () => {
    expect([9, 10, 12, 13, 99].map((t) => frameAt(frames, t)?.t)).toEqual([undefined, 10, 10, 13, 16])
  })
})

describe('window ids', () => {
  it('splits on the last colon', () => {
    expect(splitWindowId('8b80f87e-97e0:12')).toEqual({ gameId: '8b80f87e-97e0', index: 12 })
  })
})

describe('match brief', () => {
  const rate = (k: number, n: number): Rate => ({ k, n, rate: n ? k / n : null, ci: n ? [0.2, 0.8] : null, reliability: 'moderate' })
  const finding = (family: string | null, kind: string, overrides: Partial<Finding> = {}): Finding => ({
    id: family ? `T:${family}:${kind}` : `T:${kind}`, kind: 'observed', family, title: kind, detail: '',
    stat: rate(7, 10), evidence: ['synthetic:0'], highlight: [], highlightLabel: '', league: 0.5, standsOut: false, ...overrides,
  })
  const group = (key: 'g1' | 'g2' | 'g3', games: number, champion: string) => ({
    key, label: key, record: rate(3, games), picks: [{ champion, count: 4, wins: 3 }], bans: [],
  })
  const report: TeamReport = {
    games: 12, wins: 7, profile: {}, involvement: [],
    tempo: { early: { games: 0, killsPerGame: null, structuresPerGame: null, objectivesPerGame: null }, mid: { games: 0, killsPerGame: null, structuresPerGame: null, objectivesPerGame: null }, late: { games: 0, killsPerGame: null, structuresPerGame: null, objectivesPerGame: null } },
    draft: { games: 12, picks: [], bans: [], bannedAgainst: [], reliability: 'moderate', bySide: {
      blue: { record: rate(0, 0), league: rate(0, 0), picks: [] }, red: { record: rate(0, 0), league: rate(0, 0), picks: [] },
    }, fearless: { byGame: [group('g1', 5, 'Ahri'), group('g2', 7, 'Lux'), group('g3', 6, 'Bard')], players: [] } },
    findings: [],
  }
  const tradeGames = rate(7, 37)
  const noTradeGames = rate(4, 20)
  const ctx: PeriodContext = {
    label: 'Synthetic period', games: 12,
    league: { crossMap: { baronTrade: rate(2, 10), baronTradeGames: tradeGames, baronNoTradeGames: noTradeGames, soulWins: rate(2, 5) } },
    leagueTempo: { early: { killsPerGame: null, structuresPerGame: null, objectivesPerGame: null }, mid: { killsPerGame: null, structuresPerGame: null, objectivesPerGame: null }, late: { killsPerGame: null, structuresPerGame: null, objectivesPerGame: null } },
  }
  const brief = (findings: Finding[]) => buildBrief({ ...report, findings }, ctx, 'Example Team')
  const fallback = 'Too few cases for a clear question. Which recent games should we watch?'

  it('filters before selecting the first eligible finding per family, then prioritizes standouts and fills in stored order', () => {
    const findings = [
      finding('dragon', 'secure', { league: null }), finding('baron', 'secure', { stat: rate(4, 9) }),
      finding('dragon', 'edge'), finding('dragon', 'secure', { standsOut: true }),
      finding(null, 'first'), finding(null, 'second', { standsOut: true }),
      finding('herald', 'secure', { standsOut: true }), finding('baron', 'secure', { standsOut: true }),
      finding('grubs', 'secure'),
    ]
    const result = brief(findings)
    expect(result.points).toEqual([
      { finding: findings[6], standsOut: true }, { finding: findings[7], standsOut: true }, { finding: findings[2], standsOut: false },
    ])
    expect(findings[2].standsOut).toBe(false)
  })

  it('treats null as one family and keeps stable order within each priority', () => {
    const findings = [finding(null, 'a'), finding(null, 'b'), finding('dragon', 'secure'), finding('baron', 'secure')]
    expect(brief(findings).points.map((p) => p.finding.id)).toEqual(['T:a', 'T:dragon:secure', 'T:baron:secure'])
    expect(brief([]).points).toEqual([])
  })

  it('limits standout points to three, without mutating its inputs', () => {
    const findings = ['dragon', 'baron', 'herald', 'grubs'].map((family) => finding(family, 'secure', { standsOut: true }))
    const input = { ...report, findings }
    const before = JSON.stringify({ input, ctx })
    expect(buildBrief(input, ctx, 'Example Team').points.map((p) => p.finding.family)).toEqual(['dragon', 'baron', 'herald'])
    expect(JSON.stringify({ input, ctx })).toBe(before)
  })

  it('returns the trade finding independently of point eligibility, with both league game records', () => {
    const trade = finding('baron', 'unused', { id: 'T:baronTrade', stat: rate(1, 5), league: null })
    expect(brief([trade]).tradeCheck).toEqual({ finding: trade, stat: trade.stat, league: null, baronTradeGames: tradeGames, baronNoTradeGames: noTradeGames })
    expect(brief([]).tradeCheck).toBeNull()
  })

  it('does not invent league game records if cross-map context is unavailable', () => {
    const trade = finding('baron', 'unused', { id: 'T:baronTrade' })
    const withoutCrossMap = { ...ctx, league: {} as PeriodContext['league'] }
    expect(buildBrief({ ...report, findings: [trade] }, withoutCrossMap, 'Example Team').tradeCheck).toEqual({
      finding: trade, stat: trade.stat, league: trade.league, baronTradeGames: null, baronNoTradeGames: null,
    })
  })

  it('uses the first g1 and g3 picks and the group game counts', () => {
    const [g1, g2, g3] = report.draft.fearless.byGame
    const byGame = [{ ...g3, picks: [...g3.picks, { champion: 'Zed', count: 2, wins: 1 }] }, g2, { ...g1, picks: [...g1.picks, { champion: 'Lux', count: 2, wins: 1 }] }]
    const draft = { ...report.draft, fearless: { ...report.draft.fearless, byGame } }
    expect(buildBrief({ ...report, draft }, ctx, 'Example Team').draftPoint).toEqual({
      g1: { champion: 'Ahri', count: 4, wins: 3, games: 5 },
      g3: { champion: 'Bard', count: 4, wins: 3, games: 6 },
    })
  })

  it('omits the draft point if either group is missing, below five games, or has no picks', () => {
    const groups = report.draft.fearless.byGame
    for (const byGame of [
      groups.filter((g) => g.key !== 'g1'), groups.filter((g) => g.key !== 'g3'),
      [{ ...groups[0], record: rate(2, 4) }, groups[2]], [groups[0], { ...groups[2], record: rate(2, 4) }],
      [{ ...groups[0], picks: [] }, groups[2]], [groups[0], { ...groups[2], picks: [] }],
    ]) {
      expect(buildBrief({ ...report, draft: { ...report.draft, fearless: { ...report.draft.fearless, byGame } } }, ctx, 'Example Team').draftPoint).toBeNull()
    }
  })

  it.each([
    ['dragon', 'secure', 0.7, 'Example Team take dragon more often than the league. Do we contest it, or trade for something else on the map?'],
    ['grubs', 'secure', 0.3, 'Example Team take void grubs less often than the league. Do we force it early, or expect them to trade for something else?'],
    ['baron', 'edge', 0.7, 'Example Team have more players near Baron 30 seconds before the take more often than the league. Do we arrive earlier, or avoid that fight?'],
    ['atakhan', 'edge', 0.3, 'Example Team have more players near Atakhan 30 seconds before the take less often than the league. Can we be there first?'],
    ['herald', 'behind', 0.7, 'When behind in gold, Example Team take Rift Herald more often than the league. When we are ahead, how do we guard it?'],
    ['elder', 'behind', 0.3, 'When behind in gold, Example Team take elder dragon less often than the league. When we are ahead, do we force it?'],
    ['dragon', 'assoc', 0.7, "Example Team's dragon takes go together with having more players there. Can we be there first?"],
  ])('builds the %s %s question', (family, kind, value, expected) => {
    expect(brief([finding(family, kind, { stat: rate(value * 10, 10) })]).question).toBe(expected)
  })

  it('uses the two special questions and only the first selected point', () => {
    expect(brief([finding('baron', 'x', { id: 'T:baronTrade' })]).question).toBe('When we take Baron, how do we stop a dragon trade on the other side?')
    expect(brief([finding('dragon', 'x', { id: 'T:soulWins' })]).question).toBe('How do we stop Example Team reaching Dragon Soul?')
    expect(brief([finding(null, 'involvement'), finding('dragon', 'secure')]).question).toBe(fallback)
    expect(brief([finding('dragon', 'secure'), finding('baron', 'secure', { standsOut: true })]).question).toBe('Example Team take Baron more often than the league. Do we contest it, or trade for something else on the map?')
  })

  it('uses the fallback for no point, unrecognized ids, unknown objectives, equal or unavailable rates', () => {
    expect(brief([]).question).toBe(fallback)
    for (const f of [finding('dragon', 'unknown'), finding('dragon', 'unknown', { id: 'baronTrade' }), finding('unknown', 'secure'), finding('dragon', 'secure', { stat: rate(5, 10) }), finding('dragon', 'secure', { stat: { ...rate(0, 10), rate: null } })]) {
      expect(brief([f]).question).toBe(fallback)
    }
  })
})

describe('playbook', () => {
  const base = { opponentId: 't1', opponentName: 'Team One', type: 'finding' as const, title: 'Secures 58%', evidenceText: 'x of y', evidenceIds: ['g:1'], kind: 'calculated' as const, note: '' }

  it('adds, deduplicates, edits and removes entries', () => {
    let pb = addEntry(emptyPlaybook(), base)
    pb = addEntry(pb, base)
    expect(pb.entries).toHaveLength(1)
    pb = updateNote(pb, pb.entries[0].id, 'Ward their raptor side')
    expect(pb.entries[0].note).toBe('Ward their raptor side')
    pb = removeEntry(pb, pb.entries[0].id)
    expect(pb.entries).toHaveLength(0)
  })

  it('manages a checklist and ignores blank items', () => {
    let pb = addChecklistItem(emptyPlaybook(), 't1', '   ')
    expect(pb.checklist.t1).toBeUndefined()
    pb = addChecklistItem(pb, 't1', 'Review Baron setups')
    pb = toggleChecklistItem(pb, 't1', pb.checklist.t1[0].id)
    expect(pb.checklist.t1[0].done).toBe(true)
  })

  it('exports a Markdown report with labels, evidence and notes', () => {
    let pb = addEntry(emptyPlaybook(), { ...base, kind: 'association', note: 'Check draft too' })
    pb = addChecklistItem(pb, 't1', 'Review Baron setups')
    pb = addEntry(pb, { ...base, opponentId: 't2', opponentName: 'Team Two', title: 'Other team finding' })
    const md = toMarkdown(pb, 't1', 'Team One', new Date('2026-12-05T00:00:00Z'))
    expect(md).toContain('# Preparation report: Team One')
    expect(md).toContain('2026-12-05')
    expect(md).toContain('Association (not causal)')
    expect(md).toContain('Evidence: 1 objective window(s) — g:1')
    expect(md).toContain('**Coach note:** Check draft too')
    expect(md).toContain('- [ ] Review Baron setups')
    expect(md).not.toContain('Other team finding')
  })

  it('persists to storage and survives corrupt data', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as unknown as Storage
    const pb = addEntry(emptyPlaybook(), base)
    savePlaybook(pb, storage)
    expect(loadPlaybook(storage).entries[0].title).toBe('Secures 58%')
    for (const bad of ['{not json', 'null', '{"entries":[],"checklist":null}']) {
      store.set('rifttempo.playbook.v1', bad)
      expect(loadPlaybook(storage)).toEqual(emptyPlaybook())
    }
    store.set('rifttempo.playbook.v1', JSON.stringify({ entries: [null, { id: 'a', opponentId: 't1', title: 'Kept' }], checklist: { t1: 'x' } }))
    expect(loadPlaybook(storage)).toEqual({ entries: [expect.objectContaining({ title: 'Kept', note: '', evidenceIds: [] })], checklist: {} })
  })
})
