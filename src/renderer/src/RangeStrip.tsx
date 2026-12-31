import { useRef } from 'react'
import type { DaySummary } from '../../preload/api.ts'
import { formatDay, formatMonth } from './format.ts'
import {
  addDays,
  between,
  datesIn,
  daysTo,
  isSame,
  monthIn,
  monthsIn,
  slide,
  type Range
} from './range.ts'
import styles from './RangeStrip.module.css'

interface Props {
  /** Every day the log covers. */
  all: Range
  days: DaySummary[]
  range: Range
  onPick: (range: Range) => void
}

/** What a drag does, from where it starts. */
type Drag =
  /** Everything from this day to the pointer. */
  | { anchor: string }
  /** The whole range moves along. */
  | { start: string; range: Range }

// How close to an edge still takes hold of it, in pixels.
const GRIP = 14
const HEIGHT = 46

/** The whole log as a row of bars, with a lit pane over the days that are chosen. */
export function RangeStrip({ all, days, range, onPick }: Props): React.JSX.Element {
  const bars = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; moved: boolean; does: Drag } | null>(null)
  const length = daysTo(all.from, all.to) + 1
  const percent = (date: string): number => (100 * daysTo(all.from, date)) / length
  const edges = { from: percent(range.from), to: percent(addDays(range.to, 1)) }

  const counts = new Map(days.map((day) => [day.date, day.activities.length]))
  const most = Math.max(1, ...counts.values())

  function dayUnder(x: number): string {
    const box = bars.current!.getBoundingClientRect()
    const at = Math.floor(((x - box.left) / box.width) * length)
    return addDays(all.from, Math.min(length - 1, Math.max(0, at)))
  }

  function take(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = bars.current!.getBoundingClientRect()
    const away = (edge: number): number =>
      Math.abs(event.clientX - box.left - (edge / 100) * box.width)
    const start = dayUnder(event.clientX)
    const holds = start >= range.from && start <= range.to && !isSame(range, all)
    let does: Drag = holds ? { start, range } : { anchor: start }
    if (Math.min(away(edges.from), away(edges.to)) <= GRIP) {
      does = { anchor: away(edges.from) < away(edges.to) ? range.to : range.from }
    }
    drag.current = { x: event.clientX, moved: false, does }
  }

  function move(event: React.PointerEvent): void {
    const held = drag.current
    if (!held || (!held.moved && Math.abs(event.clientX - held.x) < 4)) return
    held.moved = true
    const day = dayUnder(event.clientX)
    const { does } = held
    onPick(
      'anchor' in does ? between(does.anchor, day) : slide(does.range, daysTo(does.start, day), all)
    )
  }

  /** A plain click on other days brings the pane over to them. */
  function release(event: React.PointerEvent): void {
    const held = drag.current
    drag.current = null
    if (!held || held.moved || isSame(range, all)) return
    const day = dayUnder(event.clientX)
    if (day >= range.from && day <= range.to) return
    const middle = addDays(range.from, Math.floor(daysTo(range.from, range.to) / 2))
    onPick(slide(range, daysTo(middle, day), all))
  }

  function nudge(event: React.KeyboardEvent, edge: 'from' | 'to'): void {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: 7, PageDown: -7 }[event.key]
    if (!by) return
    event.preventDefault()
    const next = addDays(range[edge], by)
    const moved = { ...range, [edge]: next }
    if (next >= all.from && next <= all.to && moved.from <= moved.to) onPick(moved)
  }

  const years = all.from.slice(0, 4) !== all.to.slice(0, 4)
  return (
    <div className={styles.strip} role="group" aria-label="Dates">
      <div
        ref={bars}
        className={styles.bars}
        onPointerDown={take}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={() => (drag.current = null)}
      >
        <svg viewBox={`0 0 ${length} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          {datesIn(all).map((date, i) => {
            const height = (HEIGHT * 0.9 * (counts.get(date) ?? 0)) / most
            const chosen = date >= range.from && date <= range.to
            return (
              height > 0 && (
                <rect
                  key={date}
                  className={chosen ? styles.chosen : undefined}
                  x={i + 0.12}
                  y={HEIGHT - height}
                  width={0.76}
                  height={height}
                />
              )
            )
          })}
        </svg>
        <div
          className={styles.pane}
          style={{ left: `${edges.from}%`, right: `${100 - edges.to}%` }}
        >
          {(['from', 'to'] as const).map((edge) => (
            <span
              key={edge}
              className={styles[edge]}
              role="slider"
              tabIndex={0}
              aria-label={edge === 'from' ? 'First day' : 'Last day'}
              aria-valuemin={0}
              aria-valuemax={length - 1}
              aria-valuenow={daysTo(all.from, range[edge])}
              aria-valuetext={formatDay(range[edge])}
              onKeyDown={(event) => nudge(event, edge)}
            />
          ))}
        </div>
      </div>
      <div className={styles.months}>
        {monthsIn(all).map((month) => {
          const name = formatMonth(month.from)
          const year = years && month.from.slice(5, 7) === '01'
          return (
            <button
              key={month.from}
              type="button"
              aria-label={name}
              aria-pressed={isSame(range, monthIn(month.from, all))}
              style={{ width: `${percent(addDays(month.to, 1)) - percent(month.from)}%` }}
              onClick={() => onPick(month)}
            >
              <span>{year ? name.slice(-4) : name.slice(0, 3)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
