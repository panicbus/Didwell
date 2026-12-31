import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { matchesDaily, type Setup } from '../../core/dailies.ts'
import { readDay } from '../../core/past-day.ts'
import type { Activity, Log } from '../../preload/api.ts'
import styles from './App.module.css'
import { Categories } from './categories.ts'
import { Day, type Changes } from './Day.tsx'
import dayStyles from './Day.module.css'
import { lastWeek, summarize, wasGoodDay } from './day.ts'
import { Entry } from './Entry.tsx'
import { Fanlight, Week } from './Fanlight.tsx'
import { formatDay, formatWeekday } from './format.ts'
import { Find } from './Find.tsx'
import { Glitter, Light } from './Light.tsx'
import { LogForm, NOT_SAVED } from './LogForm.tsx'
import { LookBack } from './LookBack.tsx'
import { MonthSlider } from './MonthSlider.tsx'
import nav from './Nav.module.css'
import { Nav, type Screen } from './Nav.tsx'
import { ReviewScreen } from './ReviewScreen.tsx'
import { SetupScreen } from './SetupScreen.tsx'
import { ToTop } from './ToTop.tsx'

const UNDO_MS = 12_000

interface Notice {
  text: string
  /** Resolves to false when it did not work. */
  undo: () => Promise<unknown>
  failure: string
}

export default function App(): React.JSX.Element {
  const [log, setLog] = useState<Log | 'failed' | null>(null)
  const refresh = useCallback(
    () =>
      window.api.getLog().then(setLog, () => {
        // Keep showing the last good log if there is one.
        setLog((shown) => shown ?? 'failed')
      }),
    []
  )

  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(
    () =>
      window.api.onSorted((ids) => {
        void refresh()
        // One entry shows its new category where it stands. Many need a way back.
        if (ids.length > 1) {
          setNotice({
            text: `Sorted ${ids.length} entries`,
            undo: () => window.api.undoSorting(ids),
            failure: 'The sorting was not undone. Nothing was lost. Try again.'
          })
        }
      }),
    [refresh]
  )

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), UNDO_MS)
    return () => clearTimeout(timer)
  }, [notice])

  // Coming back to the window after midnight starts the new day.
  useEffect(() => {
    void refresh()
    addEventListener('focus', refresh)
    return () => removeEventListener('focus', refresh)
  }, [refresh])

  if (log === null) return <main />
  if (log === 'failed') {
    return (
      <main className={styles.failed} role="alert">
        Your log could not be opened. Nothing was lost. Quit the app and open it again.
      </main>
    )
  }
  if (!log.setup) return <SetupScreen onDone={refresh} />
  return (
    <Categories value={log.setup.categories}>
      <Logger
        key={log.today.date}
        log={log}
        setup={log.setup}
        refresh={refresh}
        notice={notice}
        setNotice={setNotice}
      />
    </Categories>
  )
}

function Logger({
  log,
  setup,
  refresh,
  notice,
  setNotice
}: {
  log: Log
  setup: Setup
  refresh: () => Promise<void>
  notice: Notice | null
  setNotice: (notice: Notice | null) => void
}): React.JSX.Element {
  const { today, earlier } = log
  const [error, setError] = useState<string | null>(null)
  const sill = useRef<SVGPathElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const record = useRef<HTMLDivElement>(null)
  const busy = useRef(false)

  const page = useRef<HTMLElement>(null)
  const lists = useMemo(() => [page, record], [])
  const [screen, setScreen] = useState<Screen>('Today')
  const days = useMemo(() => [today, ...earlier], [today, earlier])
  const [reviewing, setReviewing] = useState(false)

  const dates = useMemo(() => earlier.map((day) => day.date), [earlier])
  const count = today.activities.length
  const unsure = days.some((day) => day.activities.some((a) => a.unsure))
  const good = wasGoodDay(count)
  // A day that was already good when the window opened gets its light, not the glitter.
  const [seenShort, setSeenShort] = useState(!good)
  if (!good && !seenShort) setSeenShort(true)

  async function save(action: () => Promise<unknown>, failure: string): Promise<boolean> {
    try {
      await action()
      setError(null)
      await refresh()
      return true
    } catch {
      setError(failure)
      return false
    }
  }

  /** Runs one change at a time, so a double click cannot log twice. */
  async function change(action: () => Promise<unknown>, failure: string): Promise<boolean> {
    if (busy.current) return false
    busy.current = true
    const saved = await save(action, failure)
    busy.current = false
    return saved
  }

  // These skip the queue above. Clicking a button to leave an entry saves the
  // entry, and must still press the button.
  const changes: Changes = ({ id }) => ({
    onEdit: (words) =>
      save(
        () => window.api.edit(id, words),
        'That edit was not saved. Your words are still here. Try again.'
      ),
    onSort: (category) =>
      save(
        () => window.api.setCategory(id, category),
        'The category was not changed. Nothing was lost. Try again.'
      )
  })

  async function add(words: string): Promise<boolean> {
    const { date } = readDay(words, today.date)
    return change(async () => {
      const { id } = await window.api.add(words)
      // A past day can be out of view, so this says where the entry went.
      if (date !== today.date) {
        setNotice({
          text: `Logged to ${formatDay(date)}`,
          undo: () => window.api.remove(id),
          failure: 'That was not undone. Nothing was lost. Try again.'
        })
      }
    }, NOT_SAVED)
  }

  async function remove(activity: Activity): Promise<void> {
    const done = await change(
      () => window.api.remove(activity.id),
      'That was not removed. Nothing was lost. Try again.'
    )
    if (done) {
      setNotice({
        text: `Removed ${activity.text}`,
        undo: () => window.api.restore(activity.id),
        failure: 'That did not come back yet. Nothing was lost. Try again.'
      })
      input.current?.focus()
    }
  }

  async function undo({ undo, failure }: Notice): Promise<void> {
    if (await change(undo, failure)) setNotice(null)
  }

  return (
    <>
      <main ref={page} className={styles.page} inert={screen !== 'Today'}>
        {good && seenShort && <Glitter sill={sill} />}

        <div className={styles.logger}>
          <Fanlight count={count} sillRef={sill} />
          <div>
            <h1 className={styles.title}>{formatWeekday(today.date)}</h1>
            <p className={styles.summary} role="status">
              {summarize(count)}
            </p>
          </div>
          <div className={styles.dock}>
            <Nav on="Today" count={count} onGo={setScreen} />
            <LogForm today={today.date} input={input} onAdd={add} />
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <div className={styles.dailies} role="group" aria-label="Dailies">
              {setup.shortcuts.map((name) => {
                const done = today.activities.find((activity) => matchesDaily(activity.text, name))
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={Boolean(done)}
                    onClick={() => void (done ? remove(done) : add(name))}
                  >
                    <svg viewBox="0 0 14 14" aria-hidden="true">
                      <path d={done ? 'M2.5 7.5 5.5 10.5 11.5 4' : 'M7 2.5V11.5M2.5 7H11.5'} />
                    </svg>
                    {name}
                  </button>
                )
              })}
            </div>
            <Light count={count} sill={sill} />
          </div>
        </div>

        <div ref={record} className={styles.record}>
          <section className={styles.week}>
            <h2>This week</h2>
            <Week days={lastWeek(today.date, days)} />
          </section>
          {count > 0 && (
            <section className={dayStyles.day} aria-label="Today">
              <h2 className={styles.todayTitle}>Today</h2>
              <ul className={dayStyles.list}>
                {today.activities.map((activity) => (
                  <Entry key={activity.id} activity={activity} {...changes(activity)}>
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`Remove ${activity.text}`}
                      onClick={() => void remove(activity)}
                    >
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2 2 10 10M10 2 2 10" />
                      </svg>
                    </button>
                  </Entry>
                ))}
              </ul>
            </section>
          )}
          {earlier.length > 0 && (
            <section className={styles.earlier}>
              <div className={styles.earlierBar}>
                <h2>Earlier</h2>
                {unsure && (
                  <button type="button" className={nav.square} onClick={() => setReviewing(true)}>
                    Review unsure
                  </button>
                )}
              </div>
              {earlier.map((day) => (
                <Day key={day.date} day={day} changes={changes} id={day.date} />
              ))}
            </section>
          )}
        </div>

        <MonthSlider list={record} today={today.date} dates={dates} />

        {/* After the window, so its sill is there to measure. */}
        <Light count={count} sill={sill} />

        {reviewing && (
          <ReviewScreen
            onPick={(id, category) => changes({ id }).onSort(category)}
            onClose={() => setReviewing(false)}
          />
        )}

        <ToTop lists={lists} />
      </main>

      {screen === 'Look back' && <LookBack days={days} today={today.date} onGo={setScreen} />}
      {screen === 'Find' && (
        <Find days={days} changes={changes} error={error} today={today.date} onGo={setScreen} />
      )}

      {notice && (
        <div className={styles.toast} role="status">
          <span>{notice.text}</span>
          <button type="button" onClick={() => void undo(notice)}>
            Undo
          </button>
        </div>
      )}
    </>
  )
}
