import { createContext } from 'react'
import type { Playbook } from '../types'

export type PlaybookCtxValue = { pb: Playbook; update: (fn: (pb: Playbook) => Playbook) => void }
export const PlaybookCtx = createContext<PlaybookCtxValue | null>(null)
