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
  highlight: string[]
  highlightLabel: string
  league: number | null
  standsOut: boolean
}

export interface FamilyProfile {
  windows: string[]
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
export interface DraftSide { record: Rate; league: Rate; picks: { champion: string; count: number; wins: number }[] }

export type PeriodKey = 'all' | 'recent'

/** One team's report for a set of games. */
export interface TeamReport {
  games: number
  wins: number
  profile: Record<string, FamilyProfile>
  involvement: (Rate & { player: string; name: string; current: boolean })[]
  tempo: Record<'early' | 'mid' | 'late', PhaseTempo>
  draft: { games: number; picks: DraftCount[]; bans: DraftCount[]; bannedAgainst: DraftCount[]; reliability: Reliability; bySide: Record<'blue' | 'red', DraftSide> }
  findings: Finding[]
}

export interface TeamData {
  teamId: string
  name: string
  matches: MatchSummary[]
  periods: { all: TeamReport; recent?: TeamReport }
}

export interface PeriodContext {
  label: string
  games: number
  league: Record<string, { windows: number; medianFirstTake: number | null; teamSecureRange?: [number, number]; teamsCompared?: number }>
  leagueTempo: Record<'early' | 'mid' | 'late', { killsPerGame: number | null; structuresPerGame: number | null; objectivesPerGame: number | null }>
}

export interface IndexData {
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
