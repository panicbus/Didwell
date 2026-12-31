import { useLayoutEffect, useRef, useState } from 'react'
import type { Category } from '../../core/categories.ts'
import type { Activity } from '../../preload/api.ts'
import { CategoryButtons, Glass } from './Category.tsx'
import { splitTime } from './day.ts'
import styles from './Entry.module.css'

interface Props {
  activity: Activity
  /** Resolves to false when it was not saved. */
  onEdit: (text: string) => Promise<boolean>
  onSort: (category: Category) => Promise<boolean>
  children?: React.ReactNode
}

/** One thing done. Click the words to edit them, or the category to change it. */
export function Entry({ activity, onEdit, onSort, children }: Props): React.JSX.Element {
  const { text, category, unsure } = activity
  const label = unsure ? `${category}, unsure` : (category ?? 'Unsorted')
  const [caret, setCaret] = useState<number | null>(null)
  const [picking, setPicking] = useState(false)

  async function pick(next: Category): Promise<void> {
    if ((next === category && !unsure) || (await onSort(next))) setPicking(false)
  }

  return (
    <li className={styles.entry}>
      <button
        type="button"
        className={styles.swatch}
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => setPicking(!picking)}
      >
        <Glass category={category} unsure={unsure} />
      </button>
      <div className={styles.body}>
        {caret === null ? (
          <Words text={text} onOpen={setCaret} />
        ) : (
          <Editor text={text} caret={caret} onSave={onEdit} onClose={() => setCaret(null)} />
        )}
        <button
          type="button"
          className={styles.category}
          aria-expanded={picking}
          aria-label={`Category: ${label}`}
          onClick={() => setPicking(!picking)}
        >
          {label}
        </button>
      </div>
      {children}
      {picking && (
        <div
          ref={showWhole}
          className={styles.picker}
          role="group"
          aria-label="Categories"
          onKeyDown={(event) => event.key === 'Escape' && setPicking(false)}
        >
          <CategoryButtons chosen={category} onPick={(name) => void pick(name)} />
        </div>
      )}
    </li>
  )
}

const showWhole = (panel: HTMLElement | null): void => panel?.scrollIntoView({ block: 'nearest' })

function Words({
  text,
  onOpen
}: {
  text: string
  onOpen: (caret: number) => void
}): React.JSX.Element {
  const [before, time, after] = splitTime(text)
  return (
    <div
      className={styles.words}
      role="button"
      tabIndex={0}
      onClick={(event) => onOpen(caretAt(event) ?? text.length)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        onOpen(text.length)
      }}
    >
      {before}
      {time && <strong>{time}</strong>}
      {after}
    </div>
  )
}

/** How many characters in the click landed, so typing starts where it was aimed. */
function caretAt(event: React.MouseEvent<HTMLElement>): number | null {
  const hit = document.caretPositionFromPoint(event.clientX, event.clientY)
  if (!hit || !event.currentTarget.contains(hit.offsetNode)) return null
  const range = document.createRange()
  range.selectNodeContents(event.currentTarget)
  range.setEnd(hit.offsetNode, hit.offset)
  return range.toString().length
}

function Editor({
  text,
  caret,
  onSave,
  onClose
}: {
  text: string
  caret: number
  onSave: (text: string) => Promise<boolean>
  onClose: () => void
}): React.JSX.Element {
  const [draft, setDraft] = useState(text)
  const box = useRef<HTMLTextAreaElement>(null)
  const canceled = useRef(false)

  useLayoutEffect(() => {
    box.current?.focus()
    box.current?.setSelectionRange(caret, caret)
  }, [caret])

  // Leaving it empty keeps the entry as it was. Taking one out is what Remove is for.
  async function finish(): Promise<void> {
    const changed = !canceled.current && draft.trim() && draft.trim() !== text
    if (!changed || (await onSave(draft))) onClose()
  }

  return (
    <textarea
      ref={box}
      className={styles.words}
      rows={1}
      aria-label="Edit entry"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void finish()}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') canceled.current = true
        if (event.key !== 'Enter' && event.key !== 'Escape') return
        event.preventDefault()
        event.currentTarget.blur()
      }}
    />
  )
}
