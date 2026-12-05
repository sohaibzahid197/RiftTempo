import { useContext } from 'react'
import { PlaybookCtx, type PlaybookCtxValue } from './playbookCtx'

export function usePlaybook(): PlaybookCtxValue {
  const c = useContext(PlaybookCtx)
  if (!c) throw new Error('usePlaybook outside provider')
  return c
}
