import { useCallback, useEffect, useRef, useState } from 'react'
import { readDay } from '../../core/past-day.ts'
import { localDay } from '../../core/dates.ts'
import { SmallWindow } from './Fanlight.tsx'
import { formatShortDay } from './format.ts'
import { LogForm, NOT_SAVED } from './LogForm.tsx'
import styles from './Quick.module.css'

const now = (): string => localDay(Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone)

/** The small field under the menu bar icon. */
export function Quick(): React.JSX.Element {
  const [today, setToday] = useState(now)
  const [message, setMessage] = useState({ text: '', failed: false })
  const [count, setCount] = useState(0)
  const input = useRef<HTMLTextAreaElement>(null)

  const recount = useCallback(
    () =>
      window.api.getLog().then(
        (log) => setCount(log.today.activities.length),
        // Logging still works without the picture of it.
        () => {}
      ),
    []
  )

  // It is hidden between uses, not closed, so each opening starts afresh.
  useEffect(() => {
    const opened = (): void => {
      setToday(now())
      void recount()
      setMessage({ text: '', failed: false })
      input.current?.focus()
    }
    const pressed = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') void window.api.hideQuick()
    }
    void recount()
    addEventListener('focus', opened)
    addEventListener('keydown', pressed)
    return () => {
      removeEventListener('focus', opened)
      removeEventListener('keydown', pressed)
    }
  }, [recount])

  async function add(words: string): Promise<boolean> {
    try {
      await window.api.add(words)
      void recount()
      const { date } = readDay(words, today)
      setMessage({
        text: date === today ? 'Logged' : `Logged to ${formatShortDay(date)}`,
        failed: false
      })
      return true
    } catch {
      setMessage({ text: NOT_SAVED, failed: true })
      return false
    }
  }

  return (
    <main className={styles.quick}>
      <LogForm today={today} input={input} onAdd={add}>
        {!message.failed && <SmallWindow count={count} />}
        <p className={message.failed ? styles.failed : undefined} role="status">
          {message.text}
        </p>
      </LogForm>
    </main>
  )
}
