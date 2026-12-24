// The four island buildings. They use finer pixels than the sea (one per screen pixel) under a
// thick outline, so they look crisp but still belong to the same drawing.
import { box, INK, mix } from './art'

type Ctx = CanvasRenderingContext2D
export const BUILDING = { width: 116, height: 124 }
/** Where lightning meets the MC lighthouse, in the pixels above. */
export const LIGHTNING_ROD = { x: 36, y: 5 }

const BASE = 121
const STONE = '#e6c48a'
const TRIM = '#fff4dc'
const DARK = '#3a2a22'

function wall(g: Ctx, colour: string, x: number, y: number, w: number, h: number) {
  box(g, colour, x, y, w, h)
  // Courses of stone, picked out here and there rather than line by line.
  for (let j = 2, row = 0; j < h - 1; j += 3, row++) {
    for (let i = (row % 2) * 4 + 1; i < w - 4; i += 8) {
      const pick = (i * 7 + row * 13 + x) % 5
      if (pick < 2) box(g, mix(colour, pick ? '#ffffff' : INK, 0.13), x + i, y + j, 4, 1)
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
  wall(g, '#efe5d2', 62, BASE - 26, 44, 26)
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
  wall(g, STONE, 63, 12, 20, 56)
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

  wall(g, STONE, 28, 50, 60, BASE - 50)
  box(g, mix(STONE, INK, 0.3), 26, 50, 64, 1)
  box(g, TRIM, 26, 47, 64, 3)
  for (const y of [56, 69, 82]) for (let i = 0; i < 7; i++) arch(g, glass, 32 + i * 8, y, 4, 7, false)
  for (const y of [66, 79, 93]) box(g, TRIM, 28, y, 60, 1)
  for (let i = 0; i < 6; i++) {
    arch(g, DARK, 30 + i * 9.5, 98, 8, BASE - 98, true)
    if (glass !== '#4a6a80') box(g, '#c98a3a', 32 + i * 9.5, 107, 4, BASE - 107)
  }

  for (const x of [1, 87]) {
    wall(g, STONE, x, 52, 28, BASE - 52)
    gable(g, STONE, x - 1, 37, 30, 16)
    box(g, TRIM, x + 13, 33, 2, 5)
    arch(g, DARK, x + 12, 44, 4, 5, true)
  }
  for (const y of [59, 74]) for (const x of [6, 13, 20]) arch(g, glass, x, y, 4, 9, false)
  for (const x of [93, 104]) arch(g, glass, x, 60, 5, 23, false)
  for (const x of [6, 18, 93, 105]) arch(g, glass, x, 99, 5, 17, false)
  for (const x of [1, 87]) box(g, TRIM, x, 91, 28, 1)
}

/** LAU's Sage Hall: two floors of rough honey stone, paired arched windows, a red tiled roof and a hedge. */
function sageHall(g: Ctx, glass: string) {
  const smooth = '#efd49b'
  const rough = '#bf8d50'
  // The hipped roof, seen a little from above.
  for (let j = 0; j < 30; j++) {
    const inset = (30 - j) * 0.6
    box(g, j % 5 === 4 ? '#b8443a' : '#d9614f', 1 + inset, 24 + j, 114 - inset * 2, 1)
    for (let x = 4 + inset + (j % 10 > 4 ? 3 : 0); x < 112 - inset; x += 6)
      box(g, j % 5 === 0 ? '#f08a74' : '#c64f42', x, 24 + j, j % 5 === 0 ? 3 : 1, 1)
  }
  box(g, '#f5a08a', 19, 24, 78, 1)
  box(g, smooth, 0, 54, 116, 3)
  box(g, mix(rough, INK, 0.4), 2, 57, 112, 1)

  box(g, rough, 3, 58, 110, BASE - 58)
  // Big rough blocks, each catching the light on its top edge.
  for (let y = 59, row = 0; y < BASE - 4; y += 5, row++) {
    for (let x = 3 - (row % 2) * 5; x < 113; x += 10) {
      const left = Math.max(3, x),
        width = Math.min(113, x + 9) - left
      if (width < 2) continue
      box(g, mix(rough, '#ffffff', ((x + row * 3) % 4) * 0.05), left, y, width, 4)
      box(g, mix(rough, '#ffffff', 0.32), left, y, width - 1, 1)
    }
    box(g, mix(rough, INK, 0.24), 3, y + 4, 110, 1)
  }
  for (let x = 6; x < 112; x += 6) box(g, mix(smooth, INK, 0.3), x, 58, 2, 2)
  for (const [x, w] of [
    [2, 6],
    [108, 6],
    [46, 3],
    [67, 3],
  ]) {
    box(g, smooth, x, 58, w, BASE - 58)
    box(g, mix(smooth, INK, 0.25), x + w - 1, 58, 1, BASE - 58)
  }

  const pair = (x: number, y: number, h: number, bars: boolean) => {
    for (const at of [x, x + 8]) arch(g, smooth, at - 2, y - 2, 9, h + 2, true, 0)
    for (const at of [x, x + 8]) {
      arch(g, glass, at, y, 5, h, true, 0)
      box(g, '#ffffff', at + 2, y + 2, 1, h - 2)
      for (let j = 5; j < h; j += bars ? 4 : 7) box(g, '#ffffff', at, y + j, 5, 1)
    }
    box(g, smooth, x - 3, y + h, 19, 2)
    box(g, mix(smooth, INK, 0.28), x - 3, y + h + 2, 19, 1)
  }
  for (const x of [11, 30, 52, 74, 92]) pair(x, 64, 16, false)
  for (const x of [11, 30, 74, 92]) pair(x, 91, 19, true)

  arch(g, smooth, 50, 89, 16, BASE - 89, true, 0)
  arch(g, DARK, 53, 92, 10, BASE - 96, true, 0)
  box(g, '#7a4b2a', 53, 102, 4, BASE - 106)
  box(g, '#7a4b2a', 59, 102, 4, BASE - 106)
  box(g, TRIM, 50, BASE - 4, 16, 2)
  box(g, mix(TRIM, INK, 0.2), 48, BASE - 2, 20, 2)

  for (const [x, w] of [
    [1, 46],
    [69, 46],
  ]) {
    box(g, '#3f8f3f', x, BASE - 9, w, 9)
    box(g, '#6cc05a', x, BASE - 9, w, 2)
    for (let k = 0; k < w; k += 3) box(g, k % 2 ? '#6cc05a' : '#2c6f33', x + k, BASE - 6 + (k % 4), 2, 1)
  }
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
  wall(g, '#fffaf0', 34, 58, 48, 16)
  for (let x = 39; x < 78; x += 10) arch(g, glass, x, 62, 6, 9, false)
  tiles(g, '#2fae66', 4, 73, 108, 16)
  wall(g, '#fffaf0', 10, 89, 96, BASE - 89)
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
