import { useEffect, useState } from 'react'

export type Async<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T }

const LOADING = { status: 'loading' } as const

/** Runs fn when deps change. Results are tagged with the deps key they belong to,
 *  so a stale result is never shown and no synchronous setState is needed in the effect. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): Async<T> {
  const key = JSON.stringify(deps)
  const [result, setResult] = useState<{ key: string; value: Async<T> } | null>(null)
  useEffect(() => {
    let live = true
    fn().then(
      (data) => live && setResult({ key, value: { status: 'ready', data } }),
      (e: unknown) => live && setResult({ key, value: { status: 'error', error: e instanceof Error ? e.message : String(e) } }),
    )
    return () => {
      live = false
    }
    // fn is recreated every render; key captures what it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return result && result.key === key ? result.value : LOADING
}
