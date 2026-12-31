import type { Sill } from './glass.ts'

const GOLDS = ['#ffb12b', '#ffc65c', '#e08e00', '#fff3d6', '#d99a2b']
const SECONDS = 4.6

/** Fine gold dust that leaves the glass and settles. Returns a way to stop it. */
export function dropGlitter(canvas: HTMLCanvasElement, sill: Sill): () => void {
  const g = canvas.getContext('2d')
  if (!g || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  const { clientWidth: width, clientHeight: height } = canvas
  const ratio = devicePixelRatio
  canvas.width = width * ratio
  canvas.height = height * ratio

  const r = Math.random
  const center = (sill.left + sill.right) / 2
  const radius = (sill.right - sill.left) / 2
  const wide = width > 2 * sill.right
  const flecks = Array.from({ length: wide ? 1500 : 900 }, () => {
    const angle = Math.PI * r()
    const distance = radius * (0.35 + 0.6 * r())
    return {
      x: center - Math.cos(angle) * distance,
      y: sill.y - Math.sin(angle) * distance,
      vx: wide ? 120 + r() * 1500 : -Math.cos(angle) * 70 + (r() - 0.5) * 60,
      vy: wide ? 40 + r() * 700 : 60 + r() * 330,
      wait: r() * 0.9,
      life: 1.5 + r() * 1.5,
      size: 0.45 + r() * r() * 1.7,
      turn: r() * 6,
      twinkle: 5 + r() * 9,
      color: GOLDS[Math.floor(r() * GOLDS.length)]!
    }
  })

  let frame = 0
  const start = performance.now()
  const draw = (now: number): void => {
    const time = (now - start) / 1000
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, width, height)
    if (time > SECONDS) return
    for (const f of flecks) {
      const age = time - f.wait
      if (age < 0 || age > f.life) continue
      const drift = (1 - Math.exp(-2.2 * age)) / 2.2
      const flash = Math.abs(Math.sin(f.turn + age * f.twinkle))
      const half = f.size * (0.2 + 0.6 * flash)
      g.save()
      g.translate(f.x + f.vx * drift, f.y + f.vy * drift + 16 * age * age)
      g.rotate(f.turn)
      g.globalAlpha = Math.min(1, (f.life - age) * 2) * (0.15 + 0.85 * flash)
      g.fillStyle = f.color
      g.beginPath()
      g.moveTo(0, -f.size)
      g.lineTo(half, 0)
      g.lineTo(0, f.size)
      g.lineTo(-half, 0)
      g.fill()
      g.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    g.clearRect(0, 0, canvas.width, canvas.height)
  }
}
