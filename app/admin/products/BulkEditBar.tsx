'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { bulkEditProducts, deleteProducts, type BulkEdit } from '../actions'

export type SelectableProduct = {
  id: string
  tags: string[]
  variantCount: number
}

type Panel = 'add-tag' | 'remove-tag' | 'type' | 'price' | 'delete'

interface BulkEditBarProps {
  chosen: SelectableProduct[]
  // How many products match the current filters, on every page
  matchingCount: number
  allTags: string[]
  allTypes: string[]
  onSelectAll: () => void
  onClear: () => void
}

const PANELS: { key: Panel; label: string }[] = [
  { key: 'add-tag', label: 'Add tag' },
  { key: 'remove-tag', label: 'Remove tag' },
  { key: 'type', label: 'Change type' },
  { key: 'price', label: 'Set price' },
]

export default function BulkEditBar({ chosen, matchingCount, allTags, allTypes, onSelectAll, onClear }: BulkEditBarProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<{ text: string; failed?: boolean } | null>(null)

  const count = chosen.length
  const products = `${count} product${count === 1 ? '' : 's'}`
  const chosenTags = [...new Set(chosen.flatMap(p => p.tags))].sort()
  const withSizes = chosen.filter(p => p.variantCount !== 1).length
  const typed = value.trim()

  function openPanel(next: Panel | null) {
    setPanel(next)
    setValue('')
    setMessage(null)
  }

  function run(action: () => Promise<unknown>, done: string, after?: () => void) {
    setMessage(null)
    startTransition(async () => {
      try {
        await action()
        openPanel(null)
        setMessage({ text: done })
        after?.()
      } catch {
        setMessage({ text: 'Something went wrong, so some products may not have changed. Check the list and try again.', failed: true })
      }
      router.refresh()
    })
  }

  const edit = (change: BulkEdit, done: string) => run(() => bulkEditProducts(chosen.map(p => p.id), change), done)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (panel === 'add-tag') {
      // Tags are case sensitive, so reuse the spelling that's already in the store
      const tag = allTags.find(t => t.toLowerCase() === typed.toLowerCase()) ?? typed
      edit({ action: 'add-tag', tag }, `Added “${tag}” to ${products}.`)
    }
    if (panel === 'remove-tag') edit({ action: 'remove-tag', tag: value }, `Removed “${value}” from the selected products.`)
    if (panel === 'type') edit({ action: 'type', type: value }, `Changed ${products} to ${value}.`)
    if (panel === 'price') edit({ action: 'price', price: Number(value) }, `Set ${products} to $${Number(value).toFixed(2)}.`)
    if (panel === 'delete') run(() => deleteProducts(chosen.map(p => p.id)), `Deleted ${products}.`, onClear)
  }

  // After deleting, nothing is selected but the message should still show
  if (count === 0 && !message) return null

  return (
    <div className="bulk-bar" aria-busy={isPending}>
      <style>{`
        .bulk-bar {
          display: flex; flex-direction: column; gap: 0.6rem; padding: 0.7rem 0.875rem; margin-bottom: 0.5rem;
          background: var(--muted); border-radius: 0.5rem; font-size: 0.875rem;
        }
        .bulk-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
        .bulk-bar button, .bulk-bar input, .bulk-bar select {
          font: inherit; font-size: 0.8rem; color: var(--foreground); background: var(--background);
          border: 1px solid var(--border); border-radius: 4px; padding: 0.35rem 0.75rem;
        }
        .bulk-bar button { cursor: pointer; }
        .bulk-bar button:hover:not(:disabled) { border-color: var(--foreground); }
        .bulk-bar button:disabled { opacity: 0.45; cursor: not-allowed; }
        .bulk-bar button[aria-expanded="true"], .bulk-bar .bulk-apply { background: var(--foreground); color: var(--background); border-color: var(--foreground); }
        .bulk-bar .bulk-link { background: none; border: none; padding: 0; text-decoration: underline; text-underline-offset: 2px; }
        .bulk-bar .bulk-delete { color: #dc2626; border-color: #fca5a5; }
        .bulk-bar .bulk-delete.bulk-apply { color: #fff; background: #dc2626; border-color: #dc2626; }
      `}</style>

      {count > 0 && (
        <>
          <div className="bulk-row">
            <strong>{count} selected</strong>
            {count < matchingCount && (
              <button type="button" className="bulk-link" disabled={isPending} onClick={onSelectAll}>Select all {matchingCount}</button>
            )}
            <button type="button" className="bulk-link" disabled={isPending} onClick={() => { openPanel(null); onClear() }}>Clear</button>
          </div>

          <div className="bulk-row">
            <button type="button" disabled={isPending} onClick={() => edit({ action: 'hide' }, `${products} now hidden from the store.`)}>Hide</button>
            <button type="button" disabled={isPending} onClick={() => edit({ action: 'show' }, `${products} now visible in the store.`)}>Show</button>
            {PANELS.map(p => (
              <button key={p.key} type="button" disabled={isPending} aria-expanded={panel === p.key} onClick={() => openPanel(panel === p.key ? null : p.key)}>
                {p.label}
              </button>
            ))}
            <button type="button" className="bulk-delete" disabled={isPending} onClick={() => openPanel('delete')}>Delete</button>
          </div>
        </>
      )}

      {count > 0 && panel && (
        <form key={panel} className="bulk-row" onSubmit={submit}>
          {panel === 'add-tag' && (
            <>
              <input autoFocus aria-label="Tag to add" placeholder="Tag to add" list="bulk-tags" value={value} onChange={e => setValue(e.target.value)} />
              <datalist id="bulk-tags">{allTags.map(t => <option key={t} value={t} />)}</datalist>
            </>
          )}
          {panel === 'remove-tag' && (
            <select autoFocus aria-label="Tag to remove" value={value} onChange={e => setValue(e.target.value)}>
              <option value="">Tag to remove</option>
              {chosenTags.map(t => <option key={t}>{t}</option>)}
            </select>
          )}
          {panel === 'type' && (
            <select autoFocus aria-label="New type" value={value} onChange={e => setValue(e.target.value)}>
              <option value="">New type</option>
              {allTypes.map(t => <option key={t}>{t}</option>)}
            </select>
          )}
          {panel === 'price' && (withSizes > 0 ? (
            <span>
              {withSizes} of these {withSizes === 1 ? 'has' : 'have'} more than one size or option, each with its own price. Unselect {withSizes === 1 ? 'it' : 'them'} to set one price for the rest.
            </span>
          ) : (
            <label>
              Store price ${' '}
              <input autoFocus type="number" min="0.5" step="0.01" style={{ width: 90 }} value={value} onChange={e => setValue(e.target.value)} />
            </label>
          ))}
          {panel === 'delete' && <span>Permanently delete {products}? This can’t be undone.</span>}

          {!(panel === 'price' && withSizes > 0) && (
            <button type="submit" className={`bulk-apply${panel === 'delete' ? ' bulk-delete' : ''}`} disabled={isPending || (panel !== 'delete' && !typed)}>
              {isPending ? 'Saving…' : panel === 'delete' ? 'Yes, delete' : `Apply to ${count}`}
            </button>
          )}
          <button type="button" disabled={isPending} onClick={() => openPanel(null)}>Cancel</button>
        </form>
      )}

      <div role="status" style={{ display: message || isPending ? undefined : 'none', color: message?.failed ? '#dc2626' : undefined }}>
        {isPending ? 'Saving…' : message?.text}
      </div>
    </div>
  )
}
