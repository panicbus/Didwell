import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { wasGoodDay } from './day.ts'
import { paleColor, sillBeams, type Sill } from './glass.ts'
import { dropGlitter } from './glitter.ts'
import styles from './Light.module.css'

type SillRef = React.RefObject<SVGPathElement | null>

/** Each lit pane sends its light down the page. A good day turns it all brighter. */
export function Light({ count, sill }: { count: number; sill: SillRef }): React.JSX.Element | null {
  const [place, setPlace] = useState<{ sill: Sill; width: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const measure = (): void =>
      setPlace(
        sill.current && { sill: sillOf(sill.current), width: innerWidth, height: innerHeight }
      )
    measure()
    addEventListener('resize', measure)
    // The window also shrinks by itself, to make room for a phone's keyboard.
    const resized = new ResizeObserver(measure)
    if (sill.current) resized.observe(sill.current.ownerSVGElement!)
    return () => {
      removeEventListener('resize', measure)
      resized.disconnect()
    }
  }, [sill])

  if (!place) return null
  return (
    <svg
      className={wasGoodDay(count) ? `${styles.light} ${styles.bright}` : styles.light}
      aria-hidden="true"
    >
      {sillBeams(place.sill, place)
        .slice(0, count)
        .map((beam, k) => (
          <path
            key={k}
            d={beam}
            fill={paleColor(k)}
            style={{ transformOrigin: `0 ${place.sill.y}px` }}
          />
        ))}
    </svg>
  )
}

/** Falls once, when it appears. */
export function Glitter({ sill }: { sill: SillRef }): React.JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current || !sill.current) return
    return dropGlitter(canvas.current, sillOf(sill.current))
  }, [sill])
  return <canvas ref={canvas} className={styles.glitter} aria-hidden="true" />
}

function sillOf(path: SVGPathElement): Sill {
  const { left, right, top } = path.getBoundingClientRect()
  // The light scrolls with the page, so its place is measured from the page's top.
  return { left, right, y: top + (path.closest('main')?.scrollTop ?? 0) }
}
