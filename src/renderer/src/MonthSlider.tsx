import { useEffect, useRef, useState } from 'react'
import { formatDay, formatShortDay } from './format.ts'
import styles from './MonthSlider.module.css'
import { dayAt, monthStarts, partAt, scrollAt, ticks, yearAt, type Mark } from './timeline.ts'

interface Props {
  /** The scrolling list. Each day before today is headed by an element with its date as the id. */
  list: React.RefObject<HTMLElement | null>
  today: string
  /** The days before today, newest first. */
  dates: string[]
}

/** Drag to move through a year of the record. It follows the scrolling too. */
export function MonthSlider({ list, today, dates }: Props): React.JSX.Element {
  const track = useRef<HTMLDivElement>(null)
  const [{ days, end, height }, setSize] = useState({
    days: [{ date: today, top: 0 }] as Mark[],
    end: 0,
    height: 0
  })
  const [scrolled, setScrolled] = useState(0)
  // Where the pointer is on the slider, from 0 to 1.
  const [pointed, setPointed] = useState<number | null>(null)

  useEffect(() => {
    const scroller = list.current
    if (!scroller || !track.current) return
    const follow = (): void => setScrolled(scroller.scrollTop)
    const measure = (): void => {
      const start = scroller.getBoundingClientRect().top - scroller.scrollTop
      const gap = parseFloat(getComputedStyle(scroller).paddingTop)
      const end = scroller.scrollHeight - scroller.clientHeight
      const days = dates.map((date) => {
        const day = document.getElementById(date)!.parentElement!
        const top = Math.floor(day.getBoundingClientRect().top - start - gap)
        return { date, top: Math.min(top, end) }
      })
      setSize({
        days: [{ date: today, top: 0 }, ...days],
        end,
        height: track.current?.clientHeight ?? 0
      })
      follow()
    }
    const resized = new ResizeObserver(measure)
    for (const part of [scroller, track.current, ...scroller.children]) resized.observe(part)
    scroller.addEventListener('scroll', follow, { passive: true })
    return () => {
      resized.disconnect()
      scroller.removeEventListener('scroll', follow)
    }
  }, [list, today, dates])

  const go = (top: number): void => list.current?.scrollTo(0, top)

  const year = yearAt(days, scrolled, end)
  const { names, dots } = ticks(year, height)
  const at = partAt(year, scrolled)
  const label = dayAt(days, pointed === null ? scrolled : scrollAt(year, pointed)).date

  function step(event: React.KeyboardEvent): void {
    const months = monthStarts(days)
    // Read fresh, so holding the key down does not skip.
    const now = list.current?.scrollTop ?? 0
    const next =
      event.key === 'ArrowDown'
        ? months.find(({ top }) => top > now)
        : months.findLast(({ top }) => top < now)
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (next) go(next.top)
  }

  return (
    <div className={styles.rail}>
      {year.newer && (
        <button type="button" onClick={() => go(year.newer!.top)}>
          {year.newer.date.slice(0, 4)}
        </button>
      )}
      <p className={styles.year}>{year.year}</p>
      <div ref={track} className={styles.track}>
        {names.map(({ date, y, month }) => (
          <span key={date} className={styles.month} style={{ top: y }} aria-hidden="true">
            {month}
          </span>
        ))}
        {dots.map((y) => (
          <span key={y} className={styles.dot} style={{ top: y }} />
        ))}
        <span className={styles.line} style={{ top: at * height }} />
        <input
          type="range"
          aria-label="Date"
          aria-orientation="vertical"
          aria-valuetext={formatDay(dayAt(days, scrolled).date)}
          min={0}
          max={1}
          step="any"
          value={at}
          onChange={(event) => {
            const part = Number(event.target.value)
            setPointed(part)
            go(scrollAt(year, part))
          }}
          onPointerMove={({ clientY, currentTarget }) => {
            const part = (clientY - currentTarget.getBoundingClientRect().top) / height
            setPointed(Math.min(1, Math.max(0, part)))
          }}
          onPointerLeave={() => setPointed(null)}
          onKeyDown={(event) => {
            setPointed(null)
            step(event)
          }}
        />
        <span className={styles.label} style={{ top: (pointed ?? at) * height }} aria-hidden="true">
          {label === today ? 'Today' : formatShortDay(label)}
        </span>
      </div>
      {year.older && (
        <button type="button" onClick={() => go(year.older!.top)}>
          {year.older.date.slice(0, 4)}
        </button>
      )}
    </div>
  )
}
