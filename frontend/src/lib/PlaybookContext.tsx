import { useEffect, useState, type ReactNode } from 'react'
import type { Playbook } from '../types'
import { KEY, loadPlaybook, savePlaybook } from './playbook'
import { PlaybookCtx } from './playbookCtx'

export function PlaybookProvider({ children }: { children: ReactNode }) {
  const [pb, setPb] = useState<Playbook>(() => loadPlaybook())
  const [saveFailed, setSaveFailed] = useState(false)

  // Another tab saved: take its version so this tab cannot overwrite it with a stale copy.
  useEffect(() => {
    const on = (e: StorageEvent) => (e.key === KEY || e.key === null) && setPb(loadPlaybook())
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  const update = (fn: (p: Playbook) => Playbook) => {
    const next = fn(pb)
    setPb(next)
    setSaveFailed(!savePlaybook(next))
  }
  return (
    <PlaybookCtx.Provider value={{ pb, update }}>
      {saveFailed && (
        <div className="save-warning" role="alert">
          This browser refused to save your playbook. Export the report before closing the page.
        </div>
      )}
      {children}
    </PlaybookCtx.Provider>
  )
}
