export interface Place {
  x: number
  y: number
  width: number
  height: number
}

const DESKTOP = { width: 1100, height: 760 }

/** Under the menu bar icon, centered on it, and always whole. */
export function placeUnder(
  icon: Place,
  size: { width: number; height: number },
  screen: Place
): Place {
  const x = Math.round(icon.x + (icon.width - size.width) / 2)
  return fitWindow({ ...size, x, y: icon.y + icon.height + 4 }, screen)
}

/** Where the window opens: as it was left, but always whole and on the screen. */
export function fitWindow(saved: Place | null, screen: Place): Place {
  const width = Math.min((saved ?? DESKTOP).width, screen.width)
  const height = Math.min((saved ?? DESKTOP).height, screen.height)
  const wanted = saved ?? {
    x: screen.x + Math.round((screen.width - width) / 2),
    y: screen.y + Math.round((screen.height - height) / 2)
  }
  const keep = (at: number, start: number, room: number): number =>
    Math.min(Math.max(at, start), start + room)
  return {
    x: keep(wanted.x, screen.x, screen.width - width),
    y: keep(wanted.y, screen.y, screen.height - height),
    width,
    height
  }
}
