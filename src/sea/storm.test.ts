import { expect, it } from 'vitest'
import { createStorm } from './storm'

const ctx = { fillStyle: '', fillRect() {} } as unknown as CanvasRenderingContext2D
/** Plays a minute at 15 frames a second and counts how often the lighthouse is hit. */
function hits(rod: { x: number; y: number } | null) {
  const storm = createStorm()
  let count = 0
  let before = false
  for (let t = 0; t < 60; t += 1 / 15) {
    const now = storm.draw(ctx, t, rod)
    if (now && !before) count++
    before = now
  }
  return count
}

it('strikes now and then, not constantly', () => {
  const count = hits({ x: 50, y: 100 })
  expect(count).toBeGreaterThanOrEqual(2)
  expect(count).toBeLessThanOrEqual(4)
})
it('stays quiet while the lighthouse is out of sight', () => expect(hits(null)).toBe(0))
