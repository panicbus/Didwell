import { useMemo, useRef, useState } from 'react'
import type { Category } from '../../core/categories.ts'
import type { DaySummary } from '../../preload/api.ts'
import { Glass } from './Category.tsx'
import { wasGoodDay } from './day.ts'
import { SmallWindow } from './Fanlight.tsx'
import { formatDay, formatMonth } from './format.ts'
import styles from './LookBack.module.css'
import { Nav, type Screen } from './Nav.tsx'
import nav from './Nav.module.css'
import { datesIn, daysTo, lastDays, monthIn, monthsIn, nameOf } from './range.ts'
import { RangeStrip } from './RangeStrip.tsx'
import screen from './Screen.module.css'
import { biggest, countAll, only, totals, weekdays } from './stats.ts'
import { ToTop } from './ToTop.tsx'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
// Fewer days than this say little about a usual week.
const ENOUGH_FOR_WEEKDAYS = 14

const things = (count: number): string => (count === 1 ? '1 thing' : `${count} things`)

/** Charts for any stretch of the log. Days run from newest to oldest. */
export function LookBack({
  days,
  today,
  onGo
}: {
  days: DaySummary[]
  today: string
  onGo: (screen: Screen) => void
}): React.JSX.Element {
  const all = { from: days.at(-1)?.date ?? today, to: today }
  const [range, setRange] = useState(lastDays(30, all))
  // Two shortcuts can cover the same days, so this keeps the one that was pressed.
  const [shortcut, setShortcut] = useState<string | null>('Last 30 days')
  const [category, setCategory] = useState<Category | null>(null)
  const [pointed, setPointed] = useState<string | null>(null)
  const page = useRef<HTMLDivElement>(null)
  const lists = useMemo(() => [page], [])

  const inRange = days.filter(({ date }) => date >= range.from && date <= range.to)
  const shown = only(inRange, category)
  const counts = new Map(shown.map((day) => [day.date, day.activities.length]))
  const count = countAll(inRange)
  const good = inRange.filter((day) => wasGoodDay(day.activities.length)).length

  const sums = totals(inRange)
  if (category && !sums.some((sum) => sum.category === category)) sums.push({ category, count: 0 })
  const averages = weekdays(inRange, category)
  const highest = Math.max(...averages)
  const fullest = WEEKDAYS[averages.indexOf(highest)]
  const top = biggest(shown)
  const months = monthsIn(range).toReversed()
  const years = range.from.slice(0, 4) !== range.to.slice(0, 4)
  const inside = category ? ` in ${category}` : ' done'

  const shortcuts = [
    { name: 'Last 7 days', to: lastDays(7, all) },
    { name: 'Last 30 days', to: lastDays(30, all) },
    { name: 'This month', to: monthIn(today, all) },
    { name: 'All time', to: all }
  ]

  return (
    <div ref={page} className={screen.screen}>
      <main className={screen.page} aria-label="Look back">
        <Nav
          on="Look back"
          count={days.find(({ date }) => date === today)?.activities.length ?? 0}
          onGo={onGo}
        />
        <div className={styles.top}>
          <div>
            <h1 aria-live="polite">
              {shortcut === 'This month' ? formatMonth(today) : nameOf(range, all)}
            </h1>
            <p className={styles.sum}>
              <strong>{count}</strong> {count === 1 ? 'thing' : 'things'} done.
              {good > 0 && (
                <>
                  {' '}
                  <strong>{good}</strong> {good === 1 ? 'day' : 'days'} with five or more.
                </>
              )}
            </p>
          </div>
          <div className={styles.shortcuts} role="group" aria-label="Shortcuts">
            {shortcuts.map(({ name, to }) => (
              <button
                key={name}
                type="button"
                className={nav.square}
                aria-pressed={name === shortcut}
                onClick={() => {
                  setRange(to)
                  setShortcut(name)
                }}
              >
                {name.startsWith('Last ') && <span className={styles.last}>Last </span>}
                {name.replace('Last ', '')}
              </button>
            ))}
            <span className={styles.help}>
              <button type="button" aria-label="How to pick dates" aria-describedby="dates-help">
                <i aria-hidden="true">i</i>
              </button>
              <span id="dates-help" role="tooltip">
                Drag the lit pane, or stretch it by its sides. Click a month to see all of it.
              </span>
            </span>
          </div>
        </div>

        <div className={styles.strip}>
          <RangeStrip
            all={all}
            days={only(days, category)}
            range={range}
            onPick={(next) => {
              setRange(next)
              setShortcut(null)
              setPointed(null)
            }}
          />
        </div>

        {count > 0 && (
          <div className={styles.charts}>
            <div>
              <section className={styles.card} aria-label="Days">
                <div className={months.length > 1 ? styles.months : undefined}>
                  {months.map((month) => (
                    <div key={month.from}>
                      {months.length > 1 && (
                        <h3>{formatMonth(month.from).slice(0, years ? undefined : -5)}</h3>
                      )}
                      <div className={styles.days}>
                        {months.length === 1 &&
                          WEEKDAYS.map((name) => <span key={name}>{name.slice(0, 3)}</span>)}
                        {datesIn(month).map((date, i) => {
                          const done = counts.get(date) ?? 0
                          const label = `${formatDay(date)}${done ? `: ${things(done)}${inside}` : ''}`
                          return (
                            <div
                              key={date}
                              role="img"
                              aria-label={label}
                              style={
                                i === 0
                                  ? { gridColumnStart: ((new Date(date).getUTCDay() + 6) % 7) + 1 }
                                  : undefined
                              }
                              onPointerEnter={() => setPointed(label)}
                            >
                              <SmallWindow count={done} category={category} />
                              {months.length === 1 && <span>{Number(date.slice(8))}</span>}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <p className={styles.soft}>{pointed ?? 'Point at a day to see it.'}</p>
              </section>

              {daysTo(range.from, range.to) + 1 >= ENOUGH_FOR_WEEKDAYS && highest > 0 && (
                <section className={styles.card}>
                  <h2>
                    {fullest}s {category ? `have the most ${category}` : 'are your fullest'}
                  </h2>
                  <p className={styles.soft}>Things done on an average day.</p>
                  <ul className={styles.columns}>
                    {averages.map((average, i) => (
                      <li key={WEEKDAYS[i]} data-most={average === highest || undefined}>
                        <span>{Math.round(average * 10) / 10}</span>
                        <i style={{ height: `${(112 * average) / highest}px` }} />
                        <span>{WEEKDAYS[i]!.slice(0, 3)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div>
              <section className={styles.card}>
                <h2>What you did</h2>
                <p className={styles.soft}>Pick one to see its days.</p>
                <ul className={styles.bars}>
                  {sums.map((sum) => (
                    <li key={sum.category}>
                      <button
                        type="button"
                        disabled={!sum.category}
                        aria-pressed={sum.category !== null && sum.category === category}
                        onClick={() => {
                          setCategory(sum.category === category ? null : sum.category)
                          setPointed(null)
                        }}
                      >
                        <span>{sum.category ?? 'Unsorted'}</span>
                        <span
                          className={styles.bar}
                          style={{ '--part': sum.count / sums[0]!.count } as React.CSSProperties}
                        >
                          <Glass category={sum.category} />
                        </span>
                        <span>{sum.count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              {top && (
                <section className={styles.card}>
                  <h2>Your biggest day</h2>
                  <p className={styles.big}>{formatDay(top.date)}</p>
                  <p className={styles.soft}>
                    {things(top.count)}
                    {inside}
                  </p>
                </section>
              )}
            </div>
          </div>
        )}
      </main>
      <ToTop lists={lists} />
    </div>
  )
}
