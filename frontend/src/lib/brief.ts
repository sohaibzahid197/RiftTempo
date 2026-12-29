import type { Brief, BriefDraftPick, Finding, PeriodContext, TeamReport } from '../types'
import { FAMILY_NAME } from './format'

const FALLBACK = 'Too few cases for a clear question. Which recent games should we watch?'

function question(finding: Finding | undefined, teamName: string): string {
  if (!finding) return FALLBACK
  const separator = finding.id.indexOf(':')
  if (separator <= 0) return FALLBACK
  const id = finding.id.slice(separator + 1)
  if (id === 'baronTrade') return 'When we take Baron, how do we stop a dragon trade on the other side?'
  if (id === 'soulWins') return `How do we stop ${teamName} reaching Dragon Soul?`
  const match = /^(\w+):(secure|edge|behind|assoc)$/.exec(id)
  if (!match || !Object.hasOwn(FAMILY_NAME, match[1])) return FALLBACK
  const family = match[1]
  const objective = ['baron', 'atakhan', 'herald'].includes(family) ? FAMILY_NAME[family] : FAMILY_NAME[family].toLowerCase()
  if (match[2] === 'assoc') return `${teamName}'s ${objective} takes go together with having more players there. Can we be there first?`
  const value = finding.stat.rate
  if (value === null || finding.league === null || value === finding.league) return FALLBACK
  const direction = value > finding.league ? 'more' : 'less'
  if (match[2] === 'secure') return `${teamName} take ${objective} ${direction} often than the league. ${direction === 'more' ? 'Do we contest it, or trade for something else on the map?' : 'Do we force it early, or expect them to trade for something else?'}`
  if (match[2] === 'edge') return `${teamName} have more players near ${objective} 30 seconds before the take ${direction} often than the league. ${direction === 'more' ? 'Do we arrive earlier, or avoid that fight?' : 'Can we be there first?'}`
  return `When behind in gold, ${teamName} take ${objective} ${direction} often than the league. ${direction === 'more' ? 'When we are ahead, how do we guard it?' : 'When we are ahead, do we force it?'}`
}

function draftPick(report: TeamReport, key: 'g1' | 'g3'): BriefDraftPick | null {
  const group = report.draft.fearless.byGame.find((item) => item.key === key)
  if (!group || group.record.n < 5 || !group.picks.length) return null
  return { ...group.picks[0], games: group.record.n }
}

export function buildBrief(report: TeamReport, ctx: PeriodContext, teamName: string): Brief {
  const seen = new Set<string | null>()
  const eligible = report.findings.filter((finding) => {
    if (finding.league === null || finding.stat.n < 10 || seen.has(finding.family)) return false
    seen.add(finding.family)
    return true
  })
  const points = [...eligible.filter((finding) => finding.standsOut), ...eligible.filter((finding) => !finding.standsOut)]
    .slice(0, 3).map((finding) => ({ finding, standsOut: finding.standsOut }))
  const trade = report.findings.find((finding) => finding.id.endsWith(':baronTrade'))
  const crossMap = ctx.league.crossMap
  const g1 = draftPick(report, 'g1')
  const g3 = draftPick(report, 'g3')
  return {
    points,
    tradeCheck: trade ? { finding: trade, stat: trade.stat, league: trade.league, baronTradeGames: crossMap?.baronTradeGames ?? null, baronNoTradeGames: crossMap?.baronNoTradeGames ?? null } : null,
    draftPoint: g1 && g3 ? { g1, g3 } : null,
    question: question(points[0]?.finding, teamName),
  }
}