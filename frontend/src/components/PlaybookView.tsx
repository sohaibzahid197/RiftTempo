import { useState } from 'react'
import { loadIndex } from '../lib/data'
import {
  addChecklistItem,
  addEntry,
  removeChecklistItem,
  removeEntry,
  toggleChecklistItem,
  toMarkdown,
  updateNote,
} from '../lib/playbook'
import { usePlaybook } from '../lib/usePlaybook'
import { go, href } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import { Empty, ErrorState, KindBadge, Loading } from './ui'

export function PlaybookView({ opponent }: { opponent?: string }) {
  const idx = useAsync(loadIndex, [])
  const { pb, update } = usePlaybook()
  const [item, setItem] = useState('')
  const [freeNote, setFreeNote] = useState('')
  const [copied, setCopied] = useState<{ md: string; ok: boolean } | null>(null)
  if (idx.status === 'loading') return <Loading />
  if (idx.status === 'error') return <ErrorState message={idx.error} />
  const withEntries = new Set(pb.entries.map((e) => e.opponentId))
  // Teams with too few games for their own page can still have saved windows.
  const listed = new Set(idx.data.teams.map((t) => t.teamId))
  const extra = new Map(pb.entries.filter((e) => !listed.has(e.opponentId)).map((e) => [e.opponentId, e.opponentName]))
  for (const [id, items] of Object.entries(pb.checklist)) if (items.length && !listed.has(id) && !extra.has(id)) extra.set(id, 'Unlisted team')
  const teams = [...idx.data.teams, ...[...extra].map(([teamId, name]) => ({ teamId, name }))]
  const opp = opponent ?? teams.find((t) => withEntries.has(t.teamId))?.teamId ?? teams[0]?.teamId
  const oppName = teams.find((t) => t.teamId === opp)?.name
  if (!oppName) return <ErrorState message="That team is not in this dataset." hint={<a href={href({ name: 'playbook' })}>Open the playbook</a>} />
  const entries = pb.entries.filter((e) => e.opponentId === opp)
  const list = pb.checklist[opp] ?? []
  const md = toMarkdown(pb, opp, oppName)

  const download = () => {
    const blob = new Blob([md], { type: 'text/markdown' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `rifttempo-${oppName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-prep.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Coaching playbook</div>
          <h1>{oppName}</h1>
          <div className="meta-row">
            <label>
              Opponent{' '}
              <select value={opp} onChange={(e) => go({ name: 'playbook', opponent: e.target.value })} aria-label="Opponent">
                {teams.map((t) => (
                  <option key={t.teamId} value={t.teamId}>
                    {t.name}
                    {withEntries.has(t.teamId) ? ` (${pb.entries.filter((e) => e.opponentId === t.teamId).length})` : ''}
                  </option>
                ))}
              </select>
            </label>
            <span className="muted small">Saved in this browser only (localStorage). Nothing is uploaded.</span>
          </div>
        </div>
        <div className="row gap">
          <button className="btn btn-ghost" onClick={async () => {
              try {
                await navigator.clipboard.writeText(md)
                setCopied({ md, ok: true })
              } catch {
                setCopied({ md, ok: false })
              }
            }}>
            {copied?.md !== md ? 'Copy Markdown' : copied.ok ? 'Copied ✓' : 'Copy blocked: use Export'}
          </button>
          <button className="btn" onClick={download} data-testid="export">
            Export report (.md)
          </button>
          <button className="btn btn-ghost" onClick={() => window.print()}>
            Print / PDF
          </button>
        </div>
      </header>

      <div className="split split-wide">
        <section>
          <h2 className="section-title">Observations ({entries.length})</h2>
          {entries.length === 0 && (
            <Empty title="No observations saved for this team">
              Open the <a href={href({ name: 'team', teamId: opp, tab: 'findings' })}>{oppName} findings</a> or a match timeline and use
              “Save to playbook”.
            </Empty>
          )}
          <div className="cards one">
            {entries.map((e) => (
              <article className="card" key={e.id} data-testid="playbook-entry">
                <div className="row between">
                  <div className="row gap">
                    {e.kind && <KindBadge kind={e.kind} />}
                    <span className="tag">{e.type === 'window' ? 'Objective window' : e.type === 'note' ? 'Analyst note' : 'Finding'}</span>
                  </div>
                  <button className="btn btn-small btn-ghost" onClick={() => update((p) => removeEntry(p, e.id))} aria-label={`Remove ${e.title}`}>
                    Remove
                  </button>
                </div>
                <h3>{e.title}</h3>
                {e.evidenceText && <p className="detail">{e.evidenceText}</p>}
                {e.evidenceIds.length > 0 && <div className="muted small">Evidence: {e.evidenceIds.length} objective window(s)</div>}
                <textarea
                  value={e.note}
                  onChange={(ev) => update((p) => updateNote(p, e.id, ev.target.value))}
                  placeholder="Coaching note"
                  rows={2}
                  aria-label={`Coaching note for ${e.title}`}
                />
              </article>
            ))}
          </div>
          <form
            className="row gap add-note"
            onSubmit={(ev) => {
              ev.preventDefault()
              if (!freeNote.trim()) return
              update((p) =>
                addEntry(p, { opponentId: opp, opponentName: oppName, type: 'note', title: freeNote.trim(), evidenceText: '', evidenceIds: [], note: '' }),
              )
              setFreeNote('')
            }}
          >
            <input value={freeNote} onChange={(e) => setFreeNote(e.target.value)} placeholder="Add an analyst note (your interpretation)" aria-label="Analyst note" />
            <button className="btn btn-ghost">Add note</button>
          </form>
        </section>
        <section>
          <h2 className="section-title">Pre-match checklist</h2>
          <div className="card">
            {list.length === 0 && <div className="muted small">No items yet.</div>}
            <ul className="checklist">
              {list.map((c) => (
                <li key={c.id}>
                  <label className="check">
                    <input type="checkbox" checked={c.done} onChange={() => update((p) => toggleChecklistItem(p, opp, c.id))} />
                    <span className={c.done ? 'done' : ''}>{c.text}</span>
                  </label>
                  <button className="btn btn-small btn-ghost" onClick={() => update((p) => removeChecklistItem(p, opp, c.id))} aria-label={`Remove ${c.text}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="row gap"
              onSubmit={(ev) => {
                ev.preventDefault()
                update((p) => addChecklistItem(p, opp, item))
                setItem('')
              }}
            >
              <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. Review their last 3 Baron setups" aria-label="Checklist item" />
              <button className="btn btn-ghost">Add</button>
            </form>
          </div>
          <h2 className="section-title">Report preview</h2>
          <pre className="md-preview" data-testid="md-preview">{md}</pre>
        </section>
      </div>
    </div>
  )
}
