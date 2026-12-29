import type { ObjectiveWindow, Rate } from '../types'

export function clock(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function pct(x: number | null | undefined): string {
  return x === null || x === undefined ? '–' : `${Math.round(x * 100)}%`
}

export function rateText(r: Rate): string {
  return `${r.k}/${r.n}`
}

export function ciText(r: Rate): string {
  return r.ci ? `95% CI ${pct(r.ci[0])}–${pct(r.ci[1])}` : 'no data'
}

export function signed(n: number | null | undefined, unit = ''): string {
  if (n === null || n === undefined) return '–'
  const v = Math.round(n)
  return `${v > 0 ? '+' : ''}${v.toLocaleString('en-US')}${unit}`
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** Objective name, marking the fourth drake that gives a team Dragon Soul. */
export function windowLabel(w: Pick<ObjectiveWindow, 'label' | 'soul'>): string {
  return w.soul ? `${w.label} (Dragon Soul)` : w.label
}

export const FAMILY_NAME: Record<string, string> = {
  dragon: 'Dragon',
  grubs: 'Void Grubs',
  herald: 'Rift Herald',
  baron: 'Baron',
  atakhan: 'Atakhan',
  elder: 'Elder Dragon',
}

export const FAMILY_ORDER = ['grubs', 'dragon', 'herald', 'atakhan', 'baron', 'elder']
