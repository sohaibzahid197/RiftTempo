import { describe, expect, it } from 'vitest'
import { clock, pct, signed } from './format'
import { splitWindowId } from './data'
import { frameAt } from './frames'
import { href, parseHash } from './router'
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
