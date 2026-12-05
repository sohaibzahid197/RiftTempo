import type { Frame } from '../types'

/** Latest frame at or before t (binary search; frames sorted by t). */
export function frameAt(frames: Frame[], t: number): Frame | null {
  let lo = 0
  let hi = frames.length - 1
  let best: Frame | null = null
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (frames[mid].t <= t) {
      best = frames[mid]
      lo = mid + 1
    } else hi = mid - 1
  }
  return best
}
