// Now and then a small storm cloud gathers over MC and lightning strikes its lighthouse.
import { box, INK, mix } from './art'

type Ctx = CanvasRenderingContext2D
interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

/** Seconds into the storm. The two strikes are the only flashes, well under the three a second that can harm. */
const GATHERED = 1.6
const STRIKES = [
  [1.8, 1.92],
  [2.25, 2.6],
] as const
const IMPACT = 2.25
const PARTING = 3.4
const END = 6
// Offsets and sizes of the cloud's puffs, in the order they appear.
const PUFFS = [
  [0, 0, 13],
  [-14, 3, 9],
  [15, 2, 10],
  [-7, -6, 9],
  [8, -7, 10],
  [-24, 6, 6],
  [25, 6, 6],
] as const

function disc(g: Ctx, colour: string, x: number, y: number, r: number, squash = 1) {
  for (let j = -r; j <= r; j++) {
    const w = Math.sqrt(Math.max(0, r * r - j * j))
    if (w >= 0.5) box(g, colour, x - w, y + j * squash, w * 2, 1)
  }
}

export function createStorm() {
  let start: number | null = null
  let next = 5
  let bolts: [number, number][][] = []
  let sparks: Spark[] = []
  let struck = false

  /** A jagged path from the cloud to the lighthouse, with a few forks that stop short. */
  function forge(x0: number, y0: number, x1: number, y1: number) {
    const main: [number, number][] = [[x0, y0]]
    const steps = 6
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      main.push([x0 + (x1 - x0) * t + (i % 2 ? 5 : -5) * (0.6 + Math.random() * 0.7), y0 + (y1 - y0) * t])
    }
    main.push([x1, y1])
    const fork = (from: number, side: number): [number, number][] => {
      const [x, y] = main[from]
      return [
        [x, y],
        [x + side * 6, y + 5],
        [x + side * 5, y + 9],
        [x + side * 11, y + 14],
      ]
    }
    return [main, fork(2, 1), fork(3, -1)]
  }
  function drawBolt(g: Ctx, path: [number, number][], width: number) {
    const trace = (colour: string, grow: number) => {
      for (let i = 1; i < path.length; i++) {
        const [ax, ay] = path[i - 1],
          [bx, by] = path[i]
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))))
        for (let k = 0; k <= n; k++)
          box(
            g,
            colour,
            ax + ((bx - ax) * k) / n - grow,
            ay + ((by - ay) * k) / n - grow,
            width + grow * 2,
            1 + grow * 2,
          )
      }
    }
    trace('#ffd95c', 1)
    trace('#ffffff', 0)
  }

  return {
    /**
     * Draws one frame. `rod` is the tip of the lighthouse in art pixels, or null while it can't be seen.
     * Returns true from the moment lightning hits until its glow fades.
     */
    draw(g: Ctx, t: number, rod: { x: number; y: number } | null): boolean {
      if (start === null) {
        if (t < next || !rod) return false
        start = t
        struck = false
      }
      const s = t - start
      if (s > END || !rod) {
        start = null
        sparks = []
        next = t + 14 + Math.random() * 10
        return false
      }

      const arriving = Math.max(0, 1 - s / GATHERED),
        parting = Math.max(0, (s - PARTING) / 1.6)
      const cx = Math.round(rod.x + 4 - arriving * 26 + parting * 22),
        cy = Math.round(rod.y - 40)
      const flash = STRIKES.some(([a, b]) => s >= a && s < b)

      if (s >= IMPACT) {
        if (!struck) {
          struck = true
          sparks = Array.from({ length: 22 }, (_, i) => ({
            x: rod.x,
            y: rod.y,
            vx: Math.cos(i * 0.9) * (1 + (i % 4) * 0.55),
            vy: -1.6 - (i % 5) * 0.4,
            life: 9 + (i % 7),
          }))
        }
        // The lamp takes the charge: two beams sweep round while a ring runs out from the tower's foot.
        const age = s - IMPACT,
          glow = Math.max(0, 1 - age / 2.6),
          lamp = { x: rod.x, y: rod.y + 13 }
        for (const side of [0, Math.PI]) {
          const angle = age * 2.4 + side
          g.fillStyle = `rgba(255, 238, 150, ${0.42 * glow})`
          for (let r = 8; r < 74; r += 2) {
            const w = r * 0.24
            g.fillRect(
              Math.round(lamp.x + Math.cos(angle) * r - w / 2),
              Math.round(lamp.y + Math.sin(angle) * r * 0.45 - w / 2),
              Math.ceil(w),
              Math.ceil(w),
            )
          }
        }
        disc(g, `rgba(255, 246, 190, ${0.4 * glow})`, lamp.x, lamp.y, 15)
        disc(g, `rgba(255, 255, 255, ${0.5 * glow})`, lamp.x, lamp.y, 8)
        if (age < 0.9) {
          const r = 10 + age * 62
          for (let a = 0; a < 6.28; a += 5 / r)
            box(
              g,
              `rgba(255, 255, 255, ${0.85 * (1 - age / 0.9)})`,
              rod.x + Math.cos(a) * r,
              rod.y + 52 + Math.sin(a) * r * 0.45,
              2,
              1,
            )
        }
      }

      for (const [i, [x, y, r]] of PUFFS.entries()) {
        const size = Math.round(
          r * Math.min(1, Math.max(0, (s - i * 0.16) / 0.4)) * Math.max(0, 1 - Math.max(0, parting - i * 0.05)),
        )
        if (size > 1) disc(g, INK, cx + x, cy + y, size + 1)
      }
      for (const [i, [x, y, r]] of PUFFS.entries()) {
        const size = Math.round(
          r * Math.min(1, Math.max(0, (s - i * 0.16) / 0.4)) * Math.max(0, 1 - Math.max(0, parting - i * 0.05)),
        )
        if (size < 2) continue
        const colour = flash ? '#a9b8d6' : '#56627d'
        disc(g, mix(colour, INK, 0.25), cx + x, cy + y, size)
        disc(g, colour, cx + x, cy + y - 2, size - 2)
        if (size > 6) disc(g, mix(colour, '#ffffff', 0.25), cx + x - 2, cy + y - size * 0.45, Math.round(size * 0.35))
      }

      if (flash) {
        if (!bolts.length) bolts = forge(cx + 2, cy + 11, rod.x, rod.y)
        bolts.forEach((path, i) => drawBolt(g, path, i ? 1 : 2))
      } else bolts = []

      sparks = sparks.filter((p) => p.life-- > 0)
      for (const p of sparks) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.35
        box(g, p.life > 6 ? '#ffffff' : '#ffd95c', p.x, p.y, 2, 2)
      }
      return s >= IMPACT && s < IMPACT + 0.7
    },
  }
}
