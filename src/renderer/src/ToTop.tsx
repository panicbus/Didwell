import { useEffect, useState } from 'react'
import styles from './ToTop.module.css'

const FAR = 400

/** Shows once a list is scrolled a way down. The layout decides which of them scrolls. */
export function ToTop({
  lists
}: {
  lists: React.RefObject<HTMLElement | null>[]
}): React.JSX.Element | null {
  const [far, setFar] = useState(false)
  useEffect(() => {
    const parts = lists.flatMap(({ current }) => current ?? [])
    const look = (): void => setFar(parts.some((part) => part.scrollTop > FAR))
    for (const part of parts) part.addEventListener('scroll', look, { passive: true })
    return () => parts.forEach((part) => part.removeEventListener('scroll', look))
  }, [lists])

  if (!far) return null
  return (
    <button
      type="button"
      className={styles.top}
      aria-label="Back to top"
      onClick={() => {
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        for (const { current } of lists) {
          current?.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' })
        }
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 13.5V2.5M3 7.5 8 2.5 13 7.5" />
      </svg>
    </button>
  )
}
