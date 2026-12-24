// The four island buildings. They use finer pixels than the sea (one per screen pixel) under a
// thick outline, so they look crisp but still belong to the same drawing.
import { box, INK, mix } from './art'

type Ctx = CanvasRenderingContext2D
export const BUILDING = { width: 116, height: 124 }
/** Where lightning meets the MC lighthouse, in the pixels above. */
export const LIGHTNING_ROD = { x: 36, y: 5 }

const BASE = 121
const STONE = '#e6c48a'
const BRICK = '#b9563f'
const TRIM = '#fff4dc'
const DARK = '#3a2a22'

function wall(g: Ctx, colour: string, x: number, y: number, w: number, h: number, brick: boolean) {
  box(g, colour, x, y, w, h)
  // Courses of stone or brick, picked out here and there rather than line by line.
  for (let j = 2, row = 0; j < h - 1; j += 3, row++) {
    for (let i = (row % 2) * 4 + 1; i < w - 4; i += 8) {
      const pick = (i * 7 + row * 13 + x) % 5
      if (pick < 2) box(g, mix(colour, pick ? '#ffffff' : INK, brick ? 0.16 : 0.13), x + i, y + j, brick ? 3 : 4, 1)
    }
  }
  box(g, mix(colour, '#ffffff', 0.4), x, y, 2, h)
  box(g, mix(colour, INK, 0.22), x + w - 3, y, 3, h)
}

/** An opening with a round or pointed top inside a pale stone frame. */
function arch(g: Ctx, fill: string, x: number, y: number, w: number, h: number, pointed: boolean, frame = 1) {
  const shape = (colour: string, grow: number) => {
    const r = w / 2 + grow
    for (let j = -grow; j < h; j++) {
      const t = (j + grow + 1) / r
      const half = t >= 1 ? r : pointed ? r * Math.pow(t, 0.7) : r * Math.sqrt(1 - (1 - t) ** 2)
      box(g, colour, x + w / 2 - half, y + j, half * 2, 1)
    }
  }
  if (frame) shape(TRIM, frame)
  shape(fill, 0)
}

function gable(g: Ctx, colour: string, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < h; j++) {
    const half = ((j + 1) / h) * (w / 2)
    box(g, colour, x + w / 2 - half, y + j, half * 2, 1)
    box(g, TRIM, x + w / 2 - half, y + j, 2, 1)
    box(g, mix(TRIM, INK, 0.15), x + w / 2 + half - 2, y + j, 2, 1)
  }
}

function tiles(g: Ctx, colour: string, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < h; j++) {
    const inset = Math.max(0, h - j) * 0.7
    box(g, j % 4 === 3 ? mix(colour, INK, 0.28) : colour, x + inset, y + j, w - inset * 2, 1)
    if (j % 4 === 1)
      for (let i = x + inset + 3 + (j % 8); i < x + w - inset - 4; i += 7)
        box(g, mix(colour, '#ffffff', 0.3), i, y + j, 3, 1)
  }
  box(g, mix(colour, '#ffffff', 0.45), x + h * 0.7 + 1, y, w - h * 1.4 - 2, 1)
}

function lighthouse(g: Ctx, glass: string) {
  wall(g, '#efe5d2', 62, BASE - 26, 44, 26, false)
  tiles(g, '#d94f43', 57, BASE - 43, 54, 18)
  for (const x of [68, 92]) {
    box(g, TRIM, x - 1, BASE - 19, 9, 9)
    box(g, glass, x, BASE - 18, 7, 7)
    box(g, TRIM, x + 3, BASE - 18, 1, 7)
  }
  arch(g, '#7a4b2a', 79, BASE - 17, 9, 17, false)
  box(g, '#f0c23c', 85, BASE - 8, 1, 2)

  for (let k = 0; k < 80; k++) {
    const half = 10 + k / 10,
      y = BASE - 80 + k
    const colour = Math.floor(k / 14) % 2 ? '#ffffff' : '#e5383b'
    box(g, colour, 36 - half, y, half * 2, 1)
    box(g, mix(colour, '#ffffff', 0.5), 36 - half + 2, y, 3, 1)
    box(g, mix(colour, INK, 0.18), 36 + half - 7, y, 7, 1)
  }
  for (const y of [BASE - 62, BASE - 38]) arch(g, glass, 34, y, 5, 9, false)
  arch(g, '#7a4b2a', 31, BASE - 17, 11, 17, false)
  box(g, '#2b3440', 21, BASE - 83, 30, 4)
  for (let x = 22; x < 51; x += 4) box(g, '#2b3440', x, BASE - 89, 1, 6)
  box(g, '#2b3440', 21, BASE - 90, 30, 1)
  box(g, '#ffd95c', 27, BASE - 99, 18, 16)
  box(g, '#fff7c8', 29, BASE - 98, 5, 14)
  for (const x of [27, 35, 44]) box(g, '#2b3440', x, BASE - 99, 1, 16)
  tiles(g, '#e5383b', 23, BASE - 109, 26, 10)
  box(g, '#2b3440', 35, 5, 2, 8)
}

/** AUB's College Hall: sandstone, gabled wings, an arcade of pointed arches and the square clock tower. */
function collegeHall(g: Ctx, glass: string) {
  // The tower stands behind the main block, right of the middle.
  wall(g, STONE, 63, 12, 20, 56, false)
  box(g, mix(STONE, INK, 0.25), 61, 9, 24, 3)
  box(g, TRIM, 60, 6, 26, 3)
  for (let x = 62; x < 85; x += 4) box(g, mix(STONE, INK, 0.3), x, 12, 2, 2)
  box(g, TRIM, 63, 33, 20, 1)
  for (let j = -6; j <= 6; j++) {
    const half = Math.sqrt(42 - j * j)
    box(g, INK, 73 - half, 23 + j, half * 2, 1)
    if (Math.abs(j) < 6) box(g, '#ffffff', 73 - half + 1, 23 + j, half * 2 - 2, 1)
  }
  box(g, INK, 72, 19, 2, 5)
  box(g, INK, 73, 23, 4, 1)

  wall(g, STONE, 28, 50, 60, BASE - 50, false)
  box(g, mix(STONE, INK, 0.3), 26, 50, 64, 1)
  box(g, TRIM, 26, 47, 64, 3)
  for (const y of [56, 69, 82]) for (let i = 0; i < 7; i++) arch(g, glass, 32 + i * 8, y, 4, 7, false)
  for (const y of [66, 79, 93]) box(g, TRIM, 28, y, 60, 1)
  for (let i = 0; i < 6; i++) {
    arch(g, DARK, 30 + i * 9.5, 98, 8, BASE - 98, true)
    if (glass !== '#4a6a80') box(g, '#c98a3a', 32 + i * 9.5, 107, 4, BASE - 107)
  }

  for (const x of [1, 87]) {
    wall(g, STONE, x, 52, 28, BASE - 52, false)
    gable(g, STONE, x - 1, 37, 30, 16)
    box(g, TRIM, x + 13, 33, 2, 5)
    arch(g, DARK, x + 12, 44, 4, 5, true)
  }
  for (const y of [59, 74]) for (const x of [6, 13, 20]) arch(g, glass, x, y, 4, 9, false)
  for (const x of [93, 104]) arch(g, glass, x, 60, 5, 23, false)
  for (const x of [6, 18, 93, 105]) arch(g, glass, x, 99, 5, 17, false)
  for (const x of [1, 87]) box(g, TRIM, x, 91, 28, 1)
}

/** LAU's Sage Hall: red brick with arched stone doorways and windows. */
function sageHall(g: Ctx, glass: string) {
  const corner = (x: number, top: number) => {
    for (let y = top, k = 0; y < BASE - 6; y += 5, k++)
      box(g, k % 2 ? TRIM : mix(TRIM, INK, 0.12), x, y, k % 2 ? 5 : 3, 4)
  }
  const wing = (x: number) => {
    wall(g, BRICK, x, 50, 41, BASE - 50, true)
    box(g, TRIM, x - 1, 45, 43, 5)
    box(g, mix(TRIM, INK, 0.25), x, 50, 41, 1)
    box(g, TRIM, x, 83, 41, 2)
    for (const at of [x + 6, x + 17, x + 28]) {
      for (const y of [57, 90]) {
        arch(g, glass, at, y, 7, 19, false, 2)
        box(g, TRIM, at + 3, y + 3, 1, 16)
        box(g, TRIM, at, y + 9, 7, 1)
      }
    }
  }
  wing(1)
  wing(74)
  corner(1, 52)
  corner(110, 52)

  // The entrance stands forward, one step taller than the wings.
  wall(g, mix(BRICK, '#ffffff', 0.06), 38, 38, 40, BASE - 38, true)
  box(g, TRIM, 36, 33, 44, 5)
  box(g, mix(TRIM, INK, 0.25), 38, 38, 40, 1)
  box(g, TRIM, 48, 28, 20, 5)
  corner(38, 41)
  corner(73, 41)
  for (const x of [46, 55, 64]) {
    arch(g, glass, x, 46, 6, 22, false, 2)
    box(g, TRIM, x, 56, 6, 1)
  }
  box(g, TRIM, 40, 74, 36, 2)
  arch(g, DARK, 48, 82, 20, BASE - 86, false, 4)
  box(g, '#7a4b2a', 50, 98, 7, BASE - 102)
  box(g, '#7a4b2a', 59, 98, 7, BASE - 102)
  box(g, glass, 50, 91, 16, 5)
  box(g, '#f0c23c', 55, 107, 1, 2)
  box(g, '#f0c23c', 60, 107, 1, 2)
  box(g, TRIM, 42, BASE - 4, 32, 2)
  box(g, mix(TRIM, INK, 0.18), 39, BASE - 2, 38, 2)
}

/** Where solved complaints rest: a white pavilion with bunting and a flag with a tick. */
function pavilion(g: Ctx, glass: string) {
  box(g, '#7a4b2a', 57, 6, 2, 34)
  box(g, '#2fae66', 59, 7, 26, 16)
  for (const [x, y] of [
    [65, 14],
    [67, 16],
    [69, 18],
    [71, 16],
    [73, 14],
    [75, 12],
    [77, 10],
  ])
    box(g, '#ffffff', x, y, 3, 3)
  tiles(g, '#2fae66', 26, 38, 64, 20)
  wall(g, '#fffaf0', 34, 58, 48, 16, false)
  for (let x = 39; x < 78; x += 10) arch(g, glass, x, 62, 6, 9, false)
  tiles(g, '#2fae66', 4, 73, 108, 16)
  wall(g, '#fffaf0', 10, 89, 96, BASE - 89, false)
  for (let i = 0; i < 7; i++) {
    const middle = i === 3
    arch(g, middle ? '#7a4b2a' : glass, 14 + i * 13, 97, 9, BASE - 97, false)
  }
  const flags = ['#ff7a9c', '#ffd23f', '#41b8d9', '#ff9f43']
  for (let i = 0; i < 12; i++) {
    const x = 11 + i * 8,
      sag = Math.round(Math.sin((i % 4) * 1.05) * 2)
    box(g, flags[i % 4], x, 90 + sag, 5, 2)
    box(g, flags[i % 4], x + 1, 92 + sag, 3, 1)
    box(g, flags[i % 4], x + 2, 93 + sag, 1, 1)
  }
}

/** Two pixels thick, in keeping with the coarser outlines of the ships. */
function outline(g: Ctx, w: number, h: number) {
  for (let pass = 0; pass < 2; pass++) {
    const { data } = g.getImageData(0, 0, w, h)
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)))
          box(g, INK, x, y, 1, 1)
      }
  }
}

const DRAWINGS = [lighthouse, collegeHall, sageHall, pavilion]
export function drawBuilding(canvas: HTMLCanvasElement, index: number, lit: boolean) {
  const { width, height } = BUILDING
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')!
  DRAWINGS[index](g, lit ? '#ffe07a' : '#4a6a80')
  outline(g, width, height)
}
