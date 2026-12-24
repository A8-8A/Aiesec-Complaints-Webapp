// Paints the sea and islands once per size and time of day, then animates what lives on it.
import { blossom, box, canvas, INK, mix, palm, PX, rgb } from './art'
import { BUILDING, drawBuilding, LIGHTNING_ROD } from './buildings'
import { createStorm } from './storm'

type Ctx = CanvasRenderingContext2D
interface Light {
  water: string[]
  shallow: string
  foam: string
  fish: string
  ink: string
  tint: string
  amount: number
}
interface Island {
  x: number
  y: number
  rx: number
  ry: number
  bar: boolean
  /** The Resolved island, across the water from the others. */
  goal: boolean
}

const LIGHTS = {
  dawn: {
    water: ['#4fa9c4', '#66bbd0', '#83cbd8'],
    shallow: '#a5dfdc',
    foam: '#fff6ee',
    fish: '#3b8ba8',
    ink: INK,
    tint: '#ffb9a0',
    amount: 0.16,
  },
  day: {
    water: ['#2fa7cd', '#41b8d9', '#62c9e2'],
    shallow: '#8fe3e3',
    foam: '#ffffff',
    fish: '#2488ac',
    ink: INK,
    tint: '#ffffff',
    amount: 0,
  },
  sunset: {
    water: ['#4a5796', '#5c67a6', '#7a7ab2'],
    shallow: '#b592b8',
    foam: '#ffdcc2',
    fish: '#39447c',
    ink: '#ffffff',
    tint: '#d2688a',
    amount: 0.26,
  },
  night: {
    water: ['#12305c', '#183b6b', '#21497d'],
    shallow: '#2f6491',
    foam: '#9cc3dd',
    fish: '#0d2548',
    ink: '#ffffff',
    tint: '#16305e',
    amount: 0.5,
  },
} satisfies Record<string, Light>
export type Phase = keyof typeof LIGHTS

/** The light follows the time in Lebanon, wherever the visitor is. */
export function phaseAt(date: Date): Phase {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Beirut' }).format(date),
  )
  if (hour < 5 || hour >= 18) return 'night'
  return hour < 8 ? 'dawn' : hour < 16 ? 'day' : 'sunset'
}

function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j
  const u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}

const GULL = [
  ['ww.........ww', '.www.....www.', '..wwww.wwww..', '....wwwww....', '.....wbw.....'],
  ['.............', '.....wbw.....', '..wwwwwwwww..', '.wwww.w.wwww.', 'ww.........ww'],
]
const DOLPHIN = [
  [
    '..........bb.....',
    '.........bbb.....',
    '......bbbbbbbb...',
    '...bbbbbbbbbbbb..',
    '..bbbbbbwwwwwbkb.',
    '.bbbb..bb..wwwbbb',
    '.bb.....b.......b',
    'bbb..............',
  ],
  [
    '.......bb........',
    '......bbb........',
    '...bbbbbbbbb.....',
    '..bbbbbbbbbbbb...',
    '.bbb.wwwwwwbbkb..',
    'bbb....bb.wwwbbb.',
    'bb......b.....bb.',
  ],
  ['bb..bb...........', 'bbbbb............', '..bbb............', '...bbb...........', '....bb...........'],
]
function stamp(g: Ctx, art: string[], colours: Record<string, string>, x: number, y: number) {
  art.forEach((row, j) => [...row].forEach((v, i) => colours[v] && box(g, colours[v], x + i, y + j, 1, 1)))
}
function resize(c: HTMLCanvasElement, w: number, h: number) {
  c.width = w
  c.height = h
  c.style.width = `${w * PX}px`
  c.style.height = `${h * PX}px`
}

export interface Sea {
  /** An element that leaves a foam trail, such as a ship under way. */
  setTrail(el: HTMLElement | null): void
  /** Call after the islands appear or disappear. */
  repaint(): void
  stop(): void
}

export function startSea(
  page: HTMLElement,
  world: HTMLCanvasElement,
  life: HTMLCanvasElement,
  birds: HTMLCanvasElement,
): Sea {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const PALM = palm()
  const BLOSSOM = blossom()
  const storm = createStorm()
  let phase = phaseAt(new Date())
  let light: Light = LIGHTS[phase]
  let mask = canvas(1, 1, () => {})
  let islands: Island[] = []
  let pageHeight = 0
  let shore = 8
  /** From this height down, the Resolved island takes up the right-hand side. */
  let harbourEnd: { top: number; left: number } | null = null
  let painted = ''

  function findIslands(width: number) {
    const top = page.getBoundingClientRect().top
    const found: Island[] = []
    const bars: Island[] = []
    page.querySelectorAll<HTMLElement>('.isle').forEach((isle, i) => {
      const b = isle.getBoundingClientRect()
      const y = b.top - top
      const goal = isle.classList.contains('goal')
      found.push({
        x: (b.left + b.width * (goal ? 0.58 : 0.42)) / PX,
        y: (y + b.height * 0.5) / PX,
        rx: (b.width * 0.5) / PX,
        ry: (b.height * 0.36) / PX,
        bar: false,
        goal,
      })
      // Small sandbars, only where the open sea has room for them.
      if (width * PX > 860) {
        bars.push({
          x: width * (goal ? 0.1 : i % 2 ? 0.93 : 0.84),
          y: (y + b.height * (i % 2 ? 0.3 : 0.62)) / PX,
          rx: 18 + i * 4,
          ry: 11 + i * 2,
          bar: true,
          goal: false,
        })
      }
      if (goal) harbourEnd = { top: y / PX, left: b.left / PX - 14 }
      else shore = b.right / PX + 12
      const drawing = isle.querySelector<HTMLCanvasElement>('.building')
      if (drawing) drawBuilding(drawing, i, phase === 'night' || phase === 'sunset')
    })
    if (!found.length) {
      shore = 8
      harbourEnd = null
    }
    return [...found, ...bars]
  }

  /** Below 1 is land; just above is foam and shallow water; 9 is open sea. */
  function distance(x: number, y: number) {
    let nearest = 9
    let goal = false
    for (const o of islands) {
      const dx = (x - o.x) / o.rx,
        dy = (y - o.y) / o.ry
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) continue
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d >= nearest + 0.4) continue
      // The Resolved island has a smoother, rounder shore than the rest.
      const rough = d + (noise(x / 11, y / 9) - 0.5) * (o.goal ? 0.14 : 0.42) + (o.bar ? 0.12 : 0)
      if (rough < nearest) {
        nearest = rough
        goal = o.goal
      }
    }
    return { d: nearest, goal }
  }
  function colourAt(d: number, goal: boolean, x: number, y: number) {
    const palette = goal ? 4 : 0
    if (d < 0.72) return palette + (noise(x / 6 + 40, y / 6) > 0.56 ? 8 : 7)
    if (d < 1) return palette + 6
    if (d < 1.08) return palette + 5
    if (d < 1.13) return 4
    if (d < 1.42) return 3
    if (d < 1.47) return noise(x / 5, y / 3) > 0.45 ? 4 : 3
    const n = noise(x / 34, y / 15) * 0.7 + noise(x / 9 + 9, y / 5) * 0.3
    if (n > 0.62 || (n > 0.59 && (x + y) % 2)) return 2
    return n < 0.36 ? 0 : 1
  }

  function paint() {
    phase = phaseAt(new Date())
    light = LIGHTS[phase]
    const root = document.documentElement
    root.style.setProperty('--sea', light.water[1])
    root.style.setProperty('--on-sea', light.ink)
    root.style.setProperty(
      '--ripples',
      `url(${canvas(280, 68, (g) => {
        for (let y = 0; y < 68; y++)
          for (let x = 0; x < 280; x++) {
            const n = noise(x / 20, y / 9)
            if (n > 0.62) box(g, light.water[2], x, y, 1, 1)
            if (n < 0.3) box(g, light.water[0], x, y, 1, 1)
          }
      }).toDataURL()})`,
    )

    const W = Math.ceil(root.clientWidth / PX)
    pageHeight = Math.ceil(page.offsetHeight / PX)
    islands = findIslands(W)
    const land = (c: string) => mix(c, light.tint, light.amount)
    const colours = [
      ...light.water,
      light.shallow,
      light.foam,
      land('#d9b877'),
      land('#f3dca2'),
      land('#8fcf6a'),
      land('#6db554'),
      // Resolved: pink-white sand and mint grass.
      land('#e9b3b0'),
      land('#fff0e2'),
      land('#9fe6bd'),
      land('#7bd3a4'),
    ].map(rgb)
    resize(world, W, pageHeight)
    mask = document.createElement('canvas')
    mask.width = W
    mask.height = pageHeight
    const g = world.getContext('2d')!
    const m = mask.getContext('2d')!
    const image = g.createImageData(W, pageHeight)
    const maskImage = m.createImageData(W, pageHeight)
    for (let y = 0, p = 0; y < pageHeight; y++)
      for (let x = 0; x < W; x++, p += 4) {
        const { d, goal } = distance(x, y)
        const [red, green, blue] = colours[colourAt(d, goal, x, y)]
        image.data[p] = red
        image.data[p + 1] = green
        image.data[p + 2] = blue
        image.data[p + 3] = 255
        if (d < 1.13) maskImage.data[p + 3] = 255
      }
    g.putImageData(image, 0, 0)
    m.putImageData(maskImage, 0, 0)
    islands.forEach((o, i) => decorate(g, o, i))
    fitView()
  }

  function decorate(g: Ctx, o: Island, i: number) {
    const put = (c: HTMLCanvasElement, x: number, y: number) => g.drawImage(c, Math.round(x), Math.round(y))
    const oval = (colour: string, x: number, y: number, w: number, h: number) => {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(x, y, w, h, 0, 0, 7)
      g.fill()
    }
    if (o.bar) {
      oval('#12263f33', o.x + 4, o.y + 4, 9, 3)
      put(PALM, o.x - 10, o.y - 19)
      return
    }
    const roomy = o.rx > 38
    const tree = o.goal ? BLOSSOM : PALM
    oval('#12263f33', o.x + 3, o.y + 6, 30, 5)
    if (roomy) {
      put(tree, o.x - o.rx * 0.72 - 9, o.y - 8)
      put(tree, o.x + o.rx * 0.6 - 6, o.y - 22)
      put(tree, o.x - o.rx * 0.5 - 14, o.y - 32)
    }
    if (o.goal) {
      put(tree, o.x - 32, o.y + 24)
      put(tree, o.x + 8, o.y + 28)
    }
    for (let k = 0; k < (roomy ? 9 : 3); k++) {
      const a = hash(k, i * 7) * 6.28
      const x = o.x + Math.cos(a) * o.rx * 0.62,
        y = o.y + 6 + Math.abs(Math.sin(a)) * o.ry * 0.45
      box(g, ['#ff7a9c', '#ffffff', '#ffd23f'][k % 3], x, y, 2, 1)
      box(g, '#3f8f4d', x, y + 1, 1, 1)
    }
    if (phase === 'night') oval('#ffe07a22', o.x, o.y - 4, o.rx * 0.8, o.ry * 0.7)
  }

  function fitView() {
    const W = Math.ceil(document.documentElement.clientWidth / PX),
      H = Math.ceil(innerHeight / PX)
    resize(life, W, H)
    resize(birds, W, H)
    if (still) frame(0)
  }

  // ---- What moves ----
  let foam: { x: number; y: number; age: number }[] = []
  let surferX: number | null = null
  let aim: number | null = null
  let lastScroll = scrollY
  let drift = 0
  let trail: HTMLElement | null = null

  const spray = (x: number, y: number, count: number) => {
    for (let i = 0; i < count; i++) {
      foam.push({ x: x + (Math.random() - 0.5) * 7, y: y + scrollY / PX + (Math.random() - 0.5) * 3, age: 0 })
    }
  }

  function drawWater(g: Ctx, W: number, H: number, off: number, t: number) {
    const span = H * 1.3
    for (let k = 0; k < (W * H) / 1500; k++) {
      const y = (((hash(k, 2) * span - off) % span) + span) % span
      const s = (t * 0.35 + hash(k, 3)) % 1
      const w = 2 + Math.round(Math.sin(s * 3.14) * 5)
      if (s < 0.8) box(g, light.water[2], hash(k, 1) * W - w / 2, y, w, 1)
    }
    ;[0.34, 0.55, 0.78, 0.93].forEach((f, i) => {
      const dir = i % 2 ? -1 : 1,
        lap = W + 60
      const x = (((((t * (5 + i) + i * 90) * dir) % lap) + lap) % lap) - 30
      for (let k = 0; k < 6; k++) {
        const fx = x + hash(k, i) * 22,
          fy = pageHeight * f - off + hash(i, k + 5) * 12 + Math.sin(t * 2 + k)
        box(g, light.fish, fx, fy, 4, 2)
        box(g, light.fish, fx + (dir > 0 ? -2 : 5), fy + (Math.floor(t * 5 + k) % 2), 1, 2)
      }
    })
    ;[
      [0.3, 0.43],
      [0.83, 0.7],
    ].forEach(([fx, fy], i) => {
      const u = ((t / 7 + i * 0.5) % 1) / 0.34
      if (u >= 1) return
      const surface = pageHeight * fy - off
      const x = W * (W > 420 ? 0.62 + fx * 0.36 : 0.35 + fx * 0.5) + (u - 0.5) * 46
      g.fillStyle = '#12263f22'
      g.fillRect(x, surface + 9, 16, 2)
      stamp(
        g,
        DOLPHIN[u < 0.22 ? 0 : u < 0.78 ? 1 : 2],
        { b: '#5a7f9e', w: '#dbe9f1', k: INK },
        x,
        surface - Math.sin(u * Math.PI) * 15,
      )
      if (u < 0.1 || u > 0.9)
        for (let k = 0; k < 5; k++)
          box(g, light.foam, x + k * 4 - 1, surface + 8 - hash(k, Math.floor(t * 8)) * 5, 1, 2)
    })
  }

  /** Rides along as you scroll, and steers towards the mouse without going ashore. */
  function drawSurfer(g: Ctx, W: number, H: number, t: number) {
    drift = drift * 0.8 + (scrollY - lastScroll) * 0.2
    lastScroll = scrollY
    const home = W * (W > 420 ? 0.72 : 0.86) + Math.sin(t * 0.6) * W * 0.03
    const beside = harbourEnd && scrollY / PX + H * 0.7 > harbourEnd.top - 10
    const goal = Math.max(shore, Math.min(beside ? harbourEnd!.left : W - 10, aim ?? home))
    surferX ??= goal
    const dx = (goal - surferX) * 0.09
    surferX += dx
    const x = Math.round(surferX),
      y = Math.round(H * 0.7 + Math.max(-14, Math.min(14, drift * 0.25)))
    if (!still && (Math.abs(drift) > 2 || Math.abs(dx) > 0.7)) {
      for (let k = 0; k < 4; k++) spray(x - (dx * k) / 4, y + (drift >= 0 ? -7 : 8), 1)
    }
    const lean = dx > 0.6 ? 1 : dx < -0.6 ? -1 : 0
    for (let k = -8; k <= 8; k++) {
      const w = Math.round(Math.sqrt(1 - (k / 9) ** 2) * 3),
        skew = Math.round(k * lean * -0.4)
      box(g, '#12263f33', x - w + 2 + skew, y + k + 2, w * 2 + 1, 1)
      box(g, k === 0 || k === -3 ? '#ff7a66' : '#fffdf6', x - w + skew, y + k, w * 2 + 1, 1)
      box(g, '#b9c9d2', x + w + skew, y + k, 1, 1)
    }
    box(g, '#1d63c4', x - 2, y - 2, 5, 5)
    box(g, '#e0a173', x - 5, y - 1 + lean, 3, 2)
    box(g, '#e0a173', x + 3, y - 1 - lean, 3, 2)
    box(g, '#5a3620', x - 1, y - 4, 4, 4)
    box(g, '#e0a173', x, y - 1, 2, 1)
  }

  function drawStorm(g: Ctx, H: number, t: number) {
    const tower = page.querySelector<HTMLCanvasElement>('.building')
    let rod: { x: number; y: number } | null = null
    if (tower) {
      const b = tower.getBoundingClientRect()
      const y = (b.top + LIGHTNING_ROD.y) / PX
      if (y > 20 && y < H - BUILDING.height / PX) rod = { x: (b.left + LIGHTNING_ROD.x) / PX, y }
    }
    const struck = storm.draw(g, t, rod)
    tower?.classList.toggle('struck', struck)
  }

  function drawBirds(g: Ctx, W: number, H: number, t: number) {
    for (let i = 0; i < 4; i++) {
      const x = ((t * (9 + i * 2.5) + i * 137) % (W + 80)) - 40,
        y = H * (0.2 + i * 0.2) + Math.sin(t * 0.5 + i * 2) * 14
      g.fillStyle = '#12263f33'
      g.fillRect(x + 9, y + 20, 9, 2)
      stamp(g, GULL[Math.floor(t * (i % 2 ? 3 : 2.3) + i) % 2], { w: '#ffffff', b: '#ffb347' }, x, y)
    }
  }

  function frame(ms: number) {
    const g = life.getContext('2d')!,
      W = life.width,
      H = life.height,
      off = scrollY / PX,
      t = ms / 1000
    g.clearRect(0, 0, W, H)
    drawWater(g, W, H, off, t)
    g.globalCompositeOperation = 'destination-out'
    g.drawImage(mask, 0, -Math.round(off))
    g.globalCompositeOperation = 'source-over'
    foam = foam.filter((f) => f.age++ < 26)
    for (const f of foam) box(g, light.foam, f.x, f.y - off, f.age < 9 ? 3 : f.age < 18 ? 2 : 1, f.age < 18 ? 2 : 1)
    if (trail) {
      const b = trail.getBoundingClientRect()
      if (b.right > 0 && b.left < innerWidth) spray((b.left + b.width / 2) / PX, (b.top + b.height * 0.6) / PX, 3)
    }
    drawSurfer(g, W, H, t)
    const sky = birds.getContext('2d')!
    sky.clearRect(0, 0, W, H)
    if (islands.length) drawBirds(sky, W, H, t)
    if (!still) drawStorm(sky, H, t)
  }

  let request = 0
  let last = 0
  function loop(ms: number) {
    // About 15 frames a second suits pixel art and spares phone batteries.
    if (ms - last > 62) {
      last = ms
      frame(ms)
    }
    request = requestAnimationFrame(loop)
  }
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') aim = e.clientX / PX
  }
  const onScroll = () => frame(0)
  const sizes = new ResizeObserver(() => {
    const size = `${document.documentElement.clientWidth}x${page.offsetHeight}`
    if (size === painted) return
    painted = size
    paint()
  })
  const clock = setInterval(() => {
    if (phaseAt(new Date()) !== phase) paint()
  }, 60_000)

  paint()
  painted = `${document.documentElement.clientWidth}x${page.offsetHeight}`
  sizes.observe(page)
  addEventListener('resize', fitView)
  addEventListener('pointermove', onPointer, { passive: true })
  if (still) addEventListener('scroll', onScroll, { passive: true })
  else request = requestAnimationFrame(loop)

  return {
    setTrail: (el) => {
      trail = el
    },
    repaint: paint,
    stop() {
      cancelAnimationFrame(request)
      clearInterval(clock)
      sizes.disconnect()
      removeEventListener('resize', fitView)
      removeEventListener('pointermove', onPointer)
      removeEventListener('scroll', onScroll)
    },
  }
}
