import { isListed, type Category } from '../../core/categories.ts'

// The window's geometry, in a 400 x 208 drawing.
const OUTER = ['#e58f84', '#f3b04f', '#8fb886', '#7fb2d0', '#a893cf']
const INNER = ['#f0b3aa', '#f8cb86', '#b3d1ab', '#a9cde2', '#c6b7e2']
export const WEDGES = [0, 1, 2, 3, 4]

/** The glass color for the nth thing of the day. */
export const paneColor = (index: number): string => OUTER[index % OUTER.length]!
export const paleColor = (index: number): string => INNER[index % INNER.length]!

const OWN_COLORS = 6

/** tokens.css has a color for every listed category, and some for typed ones to share. */
export function categoryColor(category: Category, categories: readonly Category[]): string {
  if (isListed(category)) return `var(--${category.toLowerCase().replace(' ', '-')})`
  const own = categories.filter((name) => !isListed(name)).indexOf(category)
  return `var(--own-${(own % OWN_COLORS) + 1})`
}

function point(radius: number, wedge: number): string {
  const angle = Math.PI * (1 - wedge / 5)
  const x = 200 + radius * Math.cos(angle)
  const y = 196 - radius * Math.sin(angle)
  return `${x.toFixed(1)} ${y.toFixed(1)}`
}

function pane(inner: number, outer: number, wedge: number): string {
  return (
    `M${point(inner, wedge)}L${point(outer, wedge)}` +
    `A${outer} ${outer} 0 0 1 ${point(outer, wedge + 1)}` +
    `L${point(inner, wedge + 1)}A${inner} ${inner} 0 0 0 ${point(inner, wedge)}Z`
  )
}

export const OUTER_PANES = WEDGES.map((wedge) => pane(112, 172, wedge))
export const INNER_PANES = WEDGES.map((wedge) => pane(50, 112, wedge))
export const FULL_PANES = WEDGES.map((wedge) => pane(50, 172, wedge))
export const HUB = `M${point(50, 0)}A50 50 0 0 1 ${point(50, 5)}Z`

/** Where the window's sill sits on the page, in pixels. */
export interface Sill {
  left: number
  right: number
  y: number
}

/** Five beams of colored light, from the sill to the bottom of the page. */
export function sillBeams(sill: Sill, page: { width: number; height: number }): string[] {
  const wide = page.width > 2 * sill.right
  const from = wide ? sill.left : sill.left - 0.35 * page.width
  const to = wide ? 1.1 * page.width : sill.right + 0.35 * page.width
  const top = (k: number): number => sill.left + ((sill.right - sill.left) * k) / 5
  const bottom = (k: number): number => from + ((to - from) * k) / 5
  return WEDGES.map(
    (k) =>
      `M${top(k)} ${sill.y}L${top(k + 1)} ${sill.y}` +
      `L${bottom(k + 1)} ${page.height}L${bottom(k)} ${page.height}Z`
  )
}
