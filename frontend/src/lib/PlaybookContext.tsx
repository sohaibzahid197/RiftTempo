import { useEffect, useState, type ReactNode } from 'react'
import type { Playbook } from '../types'
import { loadPlaybook, savePlaybook } from './playbook'
import { PlaybookCtx } from './playbookCtx'

export function PlaybookProvider({ children }: { children: ReactNode }) {
  const [pb, setPb] = useState<Playbook>(() => loadPlaybook())
  useEffect(() => savePlaybook(pb), [pb])
  return <PlaybookCtx.Provider value={{ pb, update: (fn) => setPb((p) => fn(p)) }}>{children}</PlaybookCtx.Provider>
}
