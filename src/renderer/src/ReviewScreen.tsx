import { useCallback, useEffect, useRef, useState } from 'react'
import type { Category } from '../../core/categories.ts'
import type { Review } from '../../preload/api.ts'
import { CategoryButtons } from './Category.tsx'
import { formatDay } from './format.ts'
import styles from './ReviewScreen.module.css'

type Entry = NonNullable<Review['entry']>

interface Props {
  /** Resolves to false when it was not saved. */
  onPick: (id: number, category: Category) => Promise<boolean>
  onClose: () => void
}

/** Goes through unsure entries one at a time. */
export function ReviewScreen({ onPick, onClose }: Props): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const yes = useRef<HTMLButtonElement>(null)
  const busy = useRef(false)
  // Every entry shown so far, so there is a way back. Null is the end.
  const [shown, setShown] = useState<(Entry | null)[]>([])
  const [skipped, setSkipped] = useState<number[]>([])
  const [left, setLeft] = useState(0)
  const [note, setNote] = useState('')
  const entry = shown.at(-1)

  /** Runs one step at a time, so a double click cannot answer the next entry. */
  const step = useCallback(async (action: () => Promise<void>): Promise<void> => {
    if (busy.current) return
    busy.current = true
    try {
      await action()
    } catch {
      setNote('The next entry did not load. Nothing was lost. Close this and try again.')
    } finally {
      busy.current = false
    }
  }, [])

  const showNext = useCallback(async (skip: number[]): Promise<number> => {
    const review = await window.api.nextToReview(skip)
    setLeft(review.left)
    setShown((entries) => [...entries, review.entry])
    return review.left
  }, [])

  useEffect(() => {
    if (dialog.current?.open) return
    dialog.current?.showModal()
    void step(async () => void (await showNext([])))
  }, [step, showNext])

  useEffect(() => yes.current?.focus(), [entry])

  const pick = (category: Category): Promise<void> =>
    step(async () => {
      if (!entry) return
      if (!(await onPick(entry.id, category))) {
        setNote('That was not saved. Nothing was lost. Try again.')
        return
      }
      const settled = { ...entry, category, unsure: false }
      setShown((entries) => entries.map((e) => (e?.id === entry.id ? settled : e)))
      const others = left - (await showNext(skipped)) - (entry.unsure ? 1 : 0)
      setNote(others > 0 ? `That settled ${others} more.` : '')
    })

  const skip = (): Promise<void> =>
    step(async () => {
      if (!entry) return
      const all = [...skipped, entry.id]
      setSkipped(all)
      setNote('')
      await showNext(all)
    })

  return (
    <dialog
      ref={dialog}
      className={styles.screen}
      aria-label="Review unsure entries"
      onClose={onClose}
    >
      <div className={styles.column}>
        <div className={styles.bar}>
          <button
            type="button"
            className={styles.plain}
            hidden={shown.length < 2}
            onClick={() => {
              setNote('')
              setShown(shown.slice(0, -1))
            }}
          >
            Go back
          </button>
          <button type="button" className={styles.plain} onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        {entry === null && (
          <h1>{left > 0 ? 'Only skipped ones are left' : 'Everything has a category'}</h1>
        )}
        {entry && (
          <div key={shown.length} className={styles.card}>
            <p className={styles.date}>{formatDay(entry.date)}</p>
            <h1>{entry.text}</h1>
            {entry.category && (
              <button
                ref={yes}
                type="button"
                className={styles.yes}
                onClick={() => void pick(entry.category!)}
              >
                {entry.unsure ? `Yes, ${entry.category}` : `Keep ${entry.category}`}
              </button>
            )}
            <h2>Or pick another</h2>
            <CategoryButtons chosen={entry.category} onPick={(name) => void pick(name)} />
            <button type="button" className={styles.plain} onClick={() => void skip()}>
              Skip
            </button>
          </div>
        )}
        <p className={styles.note} role="status">
          {note}
        </p>
      </div>
    </dialog>
  )
}
