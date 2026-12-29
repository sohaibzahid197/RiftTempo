export type Reliability = 'insufficient' | 'low' | 'moderate' | 'solid'

export interface Rate {
  k: number
  n: number
  rate: number | null
  ci: [number, number] | null
  reliability: Reliability
}

export interface EventRef { seq: number; eventId: string; at: string }

export interface TeamInfo { name: string; side: 'blue' | 'red' }
export interface PlayerInfo { name: string; team: string; champion: string | null; slot: number }

export type EventKind = 'kill' | 'tower' | 'inhibitor' | 'objective'
export interface GameEvent {
  t: number
  kind: EventKind
  team: string | null
  player?: string | null
  victim?: string
  family?: string
  label?: string
  structure?: string
  pos?: [number, number] | null
  ref: EventRef
}

export interface TeamWindowState { near: number; nearPlayers: string[]; alive: number; netWorth: number | null }
export interface OffsetState { staleness: number; teams: Record<string, TeamWindowState> }

export interface ObjectiveWindow {
  id: string
  gameId: string
  seriesId: string
  family: string
  label: string
  t: number
  tEnd: number
  location: [number, number] | null
  takes: Record<string, number>
  securedBy: string | null
  soul: boolean
  state: Record<string, OffsetState | null>
  kills: Record<string, number>
  structures: Record<string, number>
  evidence: EventRef[]
  contextEvents: string[]
}

export interface Frame { t: number; p: Record<string, [number, number]>; d: string[]; n: Record<string, number> }

export interface GameData {
  /** Hosted demo only: the part of the match that is included, in game seconds. */
  excerpt?: { from: number; to: number }
  gameId: string
  seriesId: string
  number: number
  event: string
  stage: string
  date: string
  teams: Record<string, TeamInfo>
  players: Record<string, PlayerInfo>
  rosterSource: string
  winner: string
  duration: number
  draft: { team: string; action: 'pick' | 'ban'; champion: string }[]
  events: GameEvent[]
  windows: ObjectiveWindow[]
  frames: Frame[]
}

export type FindingKind = 'observed' | 'calculated' | 'association'
export interface Finding {
  id: string
  kind: FindingKind
  family: string | null
  title: string
  detail: string
  stat: Rate
  compare?: Rate
  evidence: string[]
  /** Hosted demo only: how many windows the full version lists. */
  evidenceTotal?: number
  highlight: string[]
  highlightLabel: string
  league: number | null
  standsOut: boolean
}

export interface FamilyProfile {
  windows: string[]
  /** Hosted demo only: the window ids are left out, so the count is stored. */
  windowTotal?: number
  secured: Rate
  setupEdge: Rate
  secureWithEdge: Rate
  secureWithoutEdge: Rate
  securedWhileBehind: Rate
  medianNearOwn: number | null
  medianNearOpp: number | null
  medianFirstTake: number | null
  medianGoldDiff: number | null
  killsFor: number
  killsAgainst: number
}

export interface PhaseTempo { games: number; killsPerGame: number | null; structuresPerGame: number | null; objectivesPerGame: number | null }

export interface MatchSummary {
  gameId: string
  seriesId: string
  number: number
  date: string
  event: string
  stage: string
  opponent: string
  opponentName: string
  side: 'blue' | 'red'
  won: boolean
  duration: number
  windows: number
}

export interface DraftCount { champion: string; count: number; games: number; wins?: number }
export interface ChampionCount { champion: string; count: number }
export interface ChampionRecord extends ChampionCount { wins: number }
export interface DraftSide { record: Rate; league: Rate; picks: ChampionRecord[] }
export interface FearlessSummary {
  byGame: { key: 'g1' | 'g2' | 'g3'; label: string; record: Rate; picks: ChampionRecord[]; bans: ChampionCount[] }[]
  players: { player: string; name: string; games: number; champions: ChampionRecord[] }[]
}

export type PeriodKey = 'all' | 'recent'

/** One team's report for a set of games. */
export interface TeamReport {
  games: number
  wins: number
  profile: Record<string, FamilyProfile>
  involvement: (Rate & { player: string; name: string; current: boolean })[]
  tempo: Record<'early' | 'mid' | 'late', PhaseTempo>
  draft: { games: number; picks: DraftCount[]; bans: DraftCount[]; bannedAgainst: DraftCount[]; reliability: Reliability; bySide: Record<'blue' | 'red', DraftSide>; fearless: FearlessSummary }
  findings: Finding[]
}

export interface TeamData {
  teamId: string
  name: string
  matches: MatchSummary[]
  periods: { all: TeamReport; recent?: TeamReport }
}

export interface LeagueCrossMap {
  baronTrade: Rate
  baronTradeGames: Rate
  baronNoTradeGames: Rate
  soulWins: Rate
  medianFirstTake?: never
  teamSecureRange?: never
}

export interface LeagueFamilyContext { windows: number; medianFirstTake: number | null; teamSecureRange?: [number, number]; teamsCompared?: number }

export interface PeriodContext {
  label: string
  games: number
  league: Record<string, LeagueFamilyContext | LeagueCrossMap> & { crossMap: LeagueCrossMap }
  leagueTempo: Record<'early' | 'mid' | 'late', { killsPerGame: number | null; structuresPerGame: number | null; objectivesPerGame: number | null }>
}

export interface BriefPoint { finding: Finding; standsOut: boolean }
export interface BriefTradeCheck { finding: Finding; stat: Rate; league: number | null; baronTradeGames: Rate | null; baronNoTradeGames: Rate | null }
export interface BriefDraftPick extends ChampionRecord { games: number }
export interface BriefDraftPoint { g1: BriefDraftPick; g3: BriefDraftPick }
export interface Brief {
  points: BriefPoint[]
  tradeCheck: BriefTradeCheck | null
  draftPoint: BriefDraftPoint | null
  question: string
}

export interface IndexData {
  /** Set only in the hosted demo (scripts/build_demo.py): how many match excerpts it holds. */
  demo?: { games: number }
  generatedAt: string
  source: string
  events: string[]
  seriesProcessed: number
  gamesIncluded: number
  skipped: { series: string; game?: string; reason: string }[]
  windows: number
  periods: Record<PeriodKey, PeriodContext>
  teams: { teamId: string; name: string; games: number; wins: number; lastPlayed: string }[]
  buildSeconds: number
}

export interface PlaybookEntry {
  id: string
  createdAt: string
  opponentId: string
  opponentName: string
  type: 'finding' | 'window' | 'note'
  title: string
  evidenceText: string
  evidenceIds: string[]
  kind?: FindingKind
  note: string
}

export interface Playbook {
  entries: PlaybookEntry[]
  checklist: Record<string, { id: string; text: string; done: boolean }[]>
}
