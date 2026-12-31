import { useState } from 'react'
import { readDay } from '../../core/past-day.ts'
import { formatShortDay } from './format.ts'
import styles from './LogForm.module.css'

export const NOT_SAVED = 'That was not saved. Your words are still here. Try again.'

/** The box to type in. The words stay in it until onAdd says they were saved. */
export function LogForm({
  today,
  input,
  onAdd,
  children
}: {
  today: string
  input: React.Ref<HTMLTextAreaElement>
  onAdd: (words: string) => Promise<boolean>
  children?: React.ReactNode
}): React.JSX.Element {
  const [text, setText] = useState('')
  const { date } = readDay(text, today)

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault()
    if (text.trim() && (await onAdd(text))) setText('')
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <textarea
        ref={input}
        autoFocus
        rows={1}
        aria-label="What did you do?"
        placeholder="What did you do?"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.currentTarget.form?.requestSubmit()
        }}
      />
      <div className={styles.foot}>
        {children}
        <button type="submit">
          {date === today ? 'Log it' : `Log to ${formatShortDay(date)}`}
        </button>
      </div>
    </form>
  )
}
