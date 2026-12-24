// All pixel art, drawn in code at PX screen pixels per art pixel. Light comes from the left.
import type { Direction, Kind, ShipLook } from './look'

type Ctx = CanvasRenderingContext2D
interface Shades {
  m: string
  l: string
  d: string
  o: string
}
export const PX = 2
export const INK = '#12263f'
const CREAM = '#fff3d6'

export function canvas(w: number, h: number, draw: (g: Ctx) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.style.width = w * PX + 'px'
  c.style.height = h * PX + 'px'
  draw(c.getContext('2d')!)
  return c
}
export const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
}
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export function mix(a: string, b: string, t: number) {
  const A = rgb(a),
    B = rgb(b)
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  )
}
// Any hex is allowed; very dark or very pale ones are nudged so the ship stays readable.
function tame(h: string) {
  const l = rgb(h).reduce((s, v, i) => s + v * [0.3, 0.59, 0.11][i], 0)
  return l < 70 ? mix(h, '#ffffff', 0.3) : l > 215 ? mix(h, '#000000', 0.2) : h
}
function outline(g: Ctx, w: number, h: number, col: string) {
  const d = g.getImageData(0, 0, w, h),
    a = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 0,
    o: [number, number][] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) o.push([x, y])
  o.forEach(([x, y]) => box(g, col, x, y, 1, 1))
}
// A raised block seen from above: shadow, lit left edge, shaded right edge.
function block(g: Ctx, c: string, x: number, y: number, w: number, h: number) {
  x = Math.round(x)
  y = Math.round(y)
  w = Math.max(2, Math.round(w))
  h = Math.max(2, Math.round(h))
  g.fillStyle = '#12263f55'
  g.fillRect(x + 1, y + 1, w + 1, h + 1)
  box(g, c, x, y, w, h)
  box(g, mix(c, '#ffffff', 0.5), x, y, 1, h)
  box(g, mix(c, '#ffffff', 0.5), x, y, w, 1)
  box(g, mix(c, '#12263f', 0.3), x + w - 1, y + 1, 1, h - 1)
  box(g, mix(c, '#12263f', 0.3), x + 1, y + h - 1, w - 1, 1)
}
function disc(g: Ctx, c: string, x: number, y: number, r: number) {
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j + 0.5))
    box(g, c, x - w, y + j, w * 2 + 1, 1)
  }
}

const LEN = [28, 36, 46, 56, 66],
  WID = [11, 14, 18, 22, 26],
  WOOD = '#c98f52',
  WD = '#a87038',
  GLASS = '#59b4d6'
const fat: Record<Kind, number> = { sail: 0.34, steam: 0.3, cargo: 0.2, ferry: 0.26, tall: 0.42 }
function half(k: Kind, W: number, L: number, y: number) {
  const t = y / (L - 1),
    bow = Math.min(1, Math.pow(t / fat[k], 0.62)),
    st = t > 0.9 ? 1 - (t - 0.9) * (k === 'cargo' ? 1.2 : 3.2) : 1
  return Math.max(0.6, (W / 2) * bow * st)
}
// Every design is drawn from above, bow up, with light coming from the left.
const KINDS: Record<Kind, (g: Ctx, W: number, L: number, n: number, c: Shades, X: number) => void> = {
  sail(g, W, L, _n, c, X) {
    const m = Math.round(L * 0.38),
      e = Math.round(L * 0.86)
    block(g, CREAM, X - W * 0.2, L * 0.7, W * 0.42, L * 0.13)
    for (let y = m; y < e; y++) {
      const t = (y - m) / (e - m),
        b = Math.sin(t * Math.PI) * (W * 0.42 + 2)
      box(g, '#12263f44', X + 2, y + 2, b, 1)
      box(g, Math.floor((y - m) / 4) % 2 ? CREAM : c.l, X, y, b + 1, 1)
      box(g, c.m, X + b, y, 1, 1)
    }
    for (let y = 4; y < m + 2; y++) {
      const t = (y - 4) / (m - 2)
      box(g, CREAM, X - t * W * 0.4, y, t * W * 0.4 + 1, 1)
    }
    box(g, '#7a4b2a', X, m, 1, e - m)
    disc(g, '#7a4b2a', X, m, 1)
  },
  steam(g, W, L, n, c, X) {
    block(g, CREAM, X - W * 0.3, L * 0.34, W * 0.62, L * 0.36)
    box(g, GLASS, X - W * 0.3 + 1, L * 0.34 + 1, W * 0.62 - 2, 2)
    if (n > 1) block(g, '#ead9b0', X - W * 0.2, L * 0.42, W * 0.42, L * 0.14)
    const r = 1 + Math.ceil(n / 2),
      y = Math.round(L * 0.62)
    disc(g, '#12263f55', X + 1, y + 1, r)
    disc(g, c.m, X, y, r)
    disc(g, INK, X, y, r - 1)
    disc(g, WD, X, Math.round(L * 0.83), 1 + Math.floor(n / 3))
    disc(g, WOOD, X, Math.round(L * 0.83), 0)
    for (let i = 0; i <= n; i++) {
      const yy = Math.round(L * (0.34 + i * 0.11))
      if (yy < L * 0.85) {
        const h = Math.round(half('steam', W, L, yy))
        box(g, '#2b3440', X - h, yy, 1, 3)
        box(g, '#2b3440', X + h - 1, yy, 1, 3)
      }
    }
  },
  cargo(g, W, L, n, c, X) {
    const cols = n < 2 ? 2 : n < 4 ? 3 : 4,
      cw = Math.max(3, Math.floor((W - 5) / cols)),
      ch = n < 2 ? 6 : 8,
      x0 = Math.round(X - (cols * cw) / 2),
      cs = [c.m, c.l, c.o, c.d, CREAM]
    for (let r = 0, y = Math.round(L * 0.2); y + ch < L * 0.78; y += ch + 1, r++)
      for (let k = 0; k < cols; k++) {
        const q = cs[(r * 3 + k * 2 + n) % 5]
        block(g, q, x0 + k * cw, y, cw - 1, ch)
        for (let j = 2; j < ch - 1; j += 2) box(g, mix(q, '#12263f', 0.18), x0 + k * cw + 1, y + j, cw - 3, 1)
      }
    block(g, CREAM, X - W * 0.38, L * 0.81, W * 0.78, L * 0.1)
    box(g, GLASS, X - W * 0.38 + 1, L * 0.81 + 1, W * 0.78 - 2, 1)
  },
  ferry(g, W, L, n, c, X) {
    block(g, CREAM, X - W * 0.34, L * 0.2, W * 0.7, L * 0.66)
    box(g, GLASS, X - W * 0.34 + 1, L * 0.2 + 1, W * 0.7 - 2, 2)
    box(g, c.m, X - W * 0.34 + 1, L * 0.2 + 4, W * 0.7 - 2, 1)
    if (n > 1) block(g, '#ffffff', X - W * 0.22, L * 0.32, W * 0.46, L * 0.2)
    if (n > 2) {
      block(g, '#e8f7fb', X - W * 0.2, L * 0.58, W * 0.42, L * 0.13)
      box(g, GLASS, X - W * 0.2 + 1, L * 0.58 + 1, W * 0.42 - 2, L * 0.13 - 2)
      box(g, '#bfe9f5', X - W * 0.2 + 2, L * 0.58 + 2, 2, 1)
    }
    const y = Math.round(L * (n > 2 ? 0.42 : 0.6)),
      r = 1 + Math.floor(n / 2)
    disc(g, c.m, X, y, r)
    disc(g, INK, X, y, r - 1)
    for (let y = L * 0.32, i = 0; i < n + 1 && y < L * 0.8; i++, y += 7) {
      box(g, '#ff8a3c', X - W * 0.42, y, 2, 4)
      box(g, '#ff8a3c', X + W * 0.42 - 2, y, 2, 4)
    }
  },
  tall(g, W, L, n, c, X) {
    block(g, WD, X - W * 0.24, L * 0.8, W * 0.5, L * 0.12)
    const k = [1, 2, 2, 3, 3][n]
    for (let i = 0; i < k; i++) {
      const y = Math.round(L * (k === 1 ? 0.45 : 0.22 + (i * 0.5) / (k - 1))),
        w = W * (k > 1 && i !== 1 ? 0.62 : 0.74),
        d = 4 + n
      for (let x = -Math.round(w); x <= w; x++) {
        const u = x / w,
          b = Math.round((1 - u * u) * (3 + n * 0.5))
        g.fillStyle = '#12263f44'
        g.fillRect(X + x + 1, y - b + 3, 1, d)
        box(g, CREAM, X + x, y - b, 1, d)
        box(g, c.m, X + x, y - b + Math.floor(d / 2), 1, 2)
        box(g, '#fff', X + x, y - b, 1, 1)
      }
      box(g, '#7a4b2a', X - w, y + d - 2, w * 2 + 1, 1)
      disc(g, '#7a4b2a', X, y + d - 2, 1)
    }
  },
}
// dir: 'up' and 'down' for the two sides of a pier, 'right' in lists and pop-ups.
export function shipArt(s: ShipLook, size: number, dir: Direction = 'right') {
  const L = LEN[size],
    W = WID[size],
    over = s.kind === 'tall' ? Math.round(W * 0.5) : 4,
    cw = W + over * 2 + 5,
    ch = L + 8,
    m = tame(s.hex),
    c = { m, l: mix(m, '#ffffff', 0.45), d: mix(m, '#12263f', 0.4), o: mix(m, '#ffcf4a', 0.6) },
    X = Math.floor(cw / 2) - 1
  const up = canvas(cw, ch, (g) => {
    g.translate(0, 3)
    for (let y = 0; y < L; y++) {
      const h = half(s.kind, W, L, y),
        x0 = Math.round(X - h),
        x1 = Math.round(X + h)
      box(g, c.m, x0, y, x1 - x0 + 1, 1)
      box(g, c.l, x0, y, 1, 1)
      box(g, c.d, x1, y, 1, 1)
      if (W > 13) box(g, c.d, x1 - 1, y, 1, 1)
      if (y > 3 && y < L - 3 && h > 3) {
        box(g, s.kind === 'cargo' ? '#6d7680' : WOOD, x0 + 2, y, x1 - x0 - 3 - (W > 13 ? 1 : 0), 1)
        if (s.kind !== 'cargo') for (let x = x0 + 4; x < x1 - 2; x += 3) box(g, WD, x, y, 1, 1)
      }
    }
    box(g, c.d, X - half(s.kind, W, L, L - 1), L - 1, half(s.kind, W, L, L - 1) * 2, 1)
    KINDS[s.kind](g, W, L, size, c, X)
    g.setTransform(1, 0, 0, 1, 0, 0)
    outline(g, cw, ch, mix(m, INK, 0.78))
    const fc = s.flag,
      fy = L - 1
    box(g, INK, X - 1, fy - 1, 8, 6)
    box(g, fc, X, fy, 6, 4)
    box(g, mix(fc, INK, 0.2), X + 3, fy, 1, 4)
  })
  if (dir === 'up') return up
  return dir === 'down'
    ? canvas(cw, ch, (g) => {
        g.translate(0, ch)
        g.scale(1, -1)
        g.drawImage(up, 0, 0)
      })
    : canvas(ch, cw, (g) => {
        g.translate(ch, 0)
        g.rotate(Math.PI / 2)
        g.drawImage(up, 0, 0)
      })
}

// Buildings, seen from above and in front.
export function building(i: number, lit: boolean) {
  return canvas(46, 56, (g) => {
    const win = lit ? '#ffe07a' : '#4a6a80',
      dk = '#7a4b2a',
      y = 52
    const roof = (c: string, x: number, yy: number, w: number, h: number) => {
      for (let j = 0; j < h; j++) {
        box(g, j % 3 === 2 ? mix(c, INK, 0.25) : c, x + Math.max(0, 3 - j), yy + j, w - Math.max(0, 3 - j) * 2, 1)
      }
      for (let j = 1; j < h; j += 3)
        for (let k = x + 3 + (j % 2) * 2; k < x + w - 2; k += 5) box(g, mix(c, '#ffffff', 0.3), k, yy + j, 2, 1)
      box(g, mix(c, '#ffffff', 0.4), x + 3, yy, w - 6, 1)
    }
    const wall = (c: string, x: number, yy: number, w: number, h: number) => {
      box(g, c, x, yy, w, h)
      box(g, mix(c, '#ffffff', 0.5), x, yy, 2, h)
      box(g, mix(c, INK, 0.2), x + w - 4, yy, 4, h)
      box(g, mix(c, INK, 0.3), x, yy, w, 1)
    }
    if (i === 0) {
      wall('#efe5d2', 24, y - 12, 18, 12)
      roof('#d94f43', 22, y - 20, 22, 9)
      box(g, win, 29, y - 8, 4, 4)
      box(g, dk, 35, y - 8, 4, 8)
      for (let k = 0; k < 34; k++) {
        const w = 9 + k / 7
        box(g, Math.floor(k / 6) % 2 ? '#fff' : '#e5383b', 13 - w / 2, y - 34 + k, w, 1)
        box(g, '#ffffff66', 13 - w / 2, y - 34 + k, 2, 1)
        box(g, '#12263f33', 13 + w / 2 - 3, y - 34 + k, 3, 1)
      }
      box(g, '#2b3440', 7, y - 36, 13, 2)
      box(g, '#ffe27a', 9, y - 42, 9, 6)
      box(g, '#fff7c8', 10, y - 42, 3, 6)
      roof('#e5383b', 7, y - 47, 13, 5)
      box(g, '#2b3440', 13, y - 50, 1, 3)
    }
    if (i === 1) {
      wall('#e9c98f', 2, y - 15, 42, 15)
      roof('#c0523f', 0, y - 24, 46, 10)
      wall('#f0d6a2', 15, y - 32, 16, 32)
      roof('#c0523f', 13, y - 41, 20, 10)
      box(g, dk, 22, y - 46, 2, 6)
      disc(g, INK, 23, y - 24, 4)
      disc(g, '#fff', 23, y - 24, 3)
      box(g, INK, 23, y - 26, 1, 3)
      box(g, INK, 23, y - 24, 2, 1)
      for (const x of [5, 10, 34, 39]) {
        box(g, win, x, y - 11, 3, 5)
        box(g, '#fff6df', x, y - 6, 3, 1)
      }
      box(g, dk, 20, y - 10, 7, 10)
      box(g, mix(dk, '#ffffff', 0.3), 21, y - 9, 2, 9)
    }
    if (i === 2) {
      wall('#f3e6cf', 1, y - 19, 44, 19)
      roof('#2f8f6b', 0, y - 31, 46, 13)
      for (const x of [5, 15, 25, 35]) {
        box(g, '#cdb592', x - 1, y - 12, 8, 12)
        box(g, lit ? win : '#7f624a', x, y - 10, 6, 10)
        box(g, lit ? win : '#7f624a', x + 1, y - 12, 4, 2)
      }
      for (const x of [8, 18, 28, 38]) box(g, win, x - 1, y - 16, 3, 2)
    }
    if (i === 3) {
      wall('#ffffff', 4, y - 16, 32, 16)
      roof('#2fae66', 1, y - 29, 38, 14)
      box(g, '#c9c2b6', 28, y - 34, 5, 8)
      box(g, dk, 17, y - 10, 7, 10)
      for (const x of [8, 28]) {
        box(g, INK, x - 1, y - 11, 6, 6)
        box(g, lit ? win : '#ffd95c', x, y - 10, 4, 4)
      }
      box(g, dk, 41, y - 36, 1, 36)
      box(g, '#2fae66', 42, y - 36, 4, 5)
    }
    outline(g, 46, 56, INK)
  })
}
export const palm = () =>
  canvas(24, 24, (g) => {
    for (let k = 0; k < 12; k++) box(g, k % 3 ? '#9a6a3a' : '#7a4b2a', 11 + Math.sin(k / 5) * 2, 10 + k, 2, 1)
    for (let a = 0; a < 7; a++) {
      const t = (a / 7) * 6.283 + 0.3
      for (let r = 1; r < 9; r++) {
        const x = 12 + Math.cos(t) * r * 1.15,
          y = 9 + Math.sin(t) * r * 0.75 + r * r * 0.035
        box(g, r % 3 === 0 ? '#7fd069' : '#3f9f4d', x, y, 2, 1)
        box(g, '#2c7a3d', x, y + 1, 1, 1)
      }
    }
    disc(g, '#8a5a2c', 12, 9, 1)
    outline(g, 24, 24, '#1c4a35')
  })
export const pierTile = () =>
  canvas(24, 14, (g) => {
    box(g, '#c98f52', 0, 0, 24, 11)
    for (let x = 0; x < 24; x += 6) {
      box(g, '#dca768', x, 0, 5, 11)
      box(g, '#8d5c2e', x + 5, 0, 1, 11)
      box(g, '#c4894b', x + 1 + (x % 4), 3, 3, 1)
      box(g, '#c4894b', x + 1, 7, 2, 1)
    }
    box(g, '#f0c284', 0, 0, 24, 1)
    box(g, '#8d5c2e', 0, 10, 24, 1)
    box(g, '#5d3a1c', 0, 11, 24, 1)
    box(g, '#4a2e18', 2, 1, 2, 3)
    box(g, '#e9dcc0', 2, 1, 2, 1)
    box(g, '#4a2e18', 14, 8, 2, 5)
    box(g, '#e9dcc0', 14, 8, 2, 1)
    g.fillStyle = '#12263f44'
    g.fillRect(0, 12, 24, 2)
  })
const THUMB = ['....##...', '....##...', '...###...', '..######.', '#.#######', '#.#######', '#.######.', '#.######.']
export const thumb = (down: boolean) => {
  const c = canvas(9, 8, (g) =>
    THUMB.forEach((r, y) => [...r].forEach((v, x) => v === '#' && box(g, INK, x, down ? 7 - y : y, 1, 1))),
  )
  c.style.width = '18px'
  c.style.height = '16px'
  return c
}
