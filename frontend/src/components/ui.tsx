import type { ReactNode } from 'react'
import type { Finding, FindingKind, Rate, Reliability } from '../types'
import { ciText, pct, rateText } from '../lib/format'

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden /> {label}…
    </div>
  )
}

export function ErrorState({ message, hint }: { message: string; hint?: ReactNode }) {
  return (
    <div className="state state-error" role="alert">
      <strong>Something went wrong.</strong> {message}
      {hint && <div className="muted small">{hint}</div>}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {children && <div className="muted">{children}</div>}
    </div>
  )
}

const KIND_TEXT: Record<FindingKind, string> = {
  observed: 'Observed',
  calculated: 'Calculated',
  association: 'Association',
}
const KIND_TIP: Record<FindingKind, string> = {
  observed: 'A count of recorded GRID events.',
  calculated: 'A metric from a documented formula over recorded events.',
  association: 'Two measures that move together. Not evidence of cause and effect.',
}
export function KindBadge({ kind }: { kind: FindingKind }) {
  return (
    <span className={`badge badge-${kind}`} title={KIND_TIP[kind]}>
      {KIND_TEXT[kind]}
    </span>
  )
}

const REL_TIP: Record<Reliability, string> = {
  insufficient: 'Fewer than 5 cases: not enough to describe a tendency.',
  low: '5–9 cases: treat as a lead to check, not a tendency.',
  moderate: '10–24 cases.',
  solid: '25 or more cases.',
}
export function ReliabilityChip({ r }: { r: Reliability }) {
  return (
    <span className={`rel rel-${r}`} title={REL_TIP[r]}>
      n {r === 'solid' ? '≥25' : r === 'moderate' ? '10–24' : r === 'low' ? '5–9' : '<5'}
    </span>
  )
}

/** Opens a finding's evidence. The hosted demo holds only a few moments, so it says what is missing instead of opening an empty list. */
export function EvidenceButton({ finding, onOpen, showCount, className = 'btn btn-small' }: { finding: Finding; onOpen: () => void; showCount?: boolean; className?: string }) {
  const shown = finding.evidence.length
  const total = finding.evidenceTotal ?? shown
  if (shown === 0 && total > 0) return <span className="muted small no-print">{total} cases · listed in the full version</span>
  return (
    <button className={className} onClick={onOpen}>
      View evidence{shown < total ? ` (${shown} of ${total})` : showCount ? ` (${total})` : ''}
    </button>
  )
}

/** Proportion with its 95% interval drawn as a band. */
export function RateBar({ r, label, compare, league }: { r: Rate; label?: string; compare?: number | null; league?: number | null }) {
  const w = (r.rate ?? 0) * 100
  return (
    <div className="ratebar" aria-label={`${label ?? 'rate'} ${pct(r.rate)}, ${rateText(r)}, ${ciText(r)}`}>
      <div className="ratebar-track">
        {r.ci && (
          <div className="ratebar-ci" style={{ left: `${r.ci[0] * 100}%`, width: `${(r.ci[1] - r.ci[0]) * 100}%` }} />
        )}
        <div className="ratebar-fill" style={{ width: `${w}%` }} />
        {compare !== undefined && compare !== null && (
          <div className="ratebar-compare" style={{ left: `${compare * 100}%` }} title={`Comparison ${pct(compare)}`} />
        )}
      </div>
      <div className="ratebar-meta">
        <span className="num">{pct(r.rate)}</span>
        <span className="muted">
          {rateText(r)} · {ciText(r)}
        </span>
        {league != null && <span className="ratebar-league">League {pct(league)}</span>}
      </div>
    </div>
  )
}
