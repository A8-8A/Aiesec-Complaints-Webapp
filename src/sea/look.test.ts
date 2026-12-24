import { expect, it } from 'vitest'
import { phaseAt } from './engine'
import { dockOf, lookOf, sizeOf } from './look'

const ship = { id: 'abc123', tag: 'LC AUB', status: 'open', identity: 'anonymous' } as const

it('gives a complaint the same ship every time, and others different ones', () => {
  expect(lookOf(ship)).toEqual(lookOf({ ...ship }))
  expect(lookOf(ship).hex).toMatch(/^#[0-9a-f]{6}$/)
  const looks = Array.from({ length: 200 }, (_, i) => lookOf({ ...ship, id: `ship${i}` }))
  expect(new Set(looks.map((l) => l.hex)).size).toBeGreaterThan(195)
  expect(new Set(looks.map((l) => l.kind)).size).toBe(5)
})
it('flies white for anonymous and never reveals more', () => {
  expect(lookOf(ship).flag).toBe('#ffffff')
  expect(lookOf({ ...ship, identity: 'admins' }).flag).toBe(lookOf({ ...ship, identity: 'public' }).flag)
})
it.each([
  [0, 0, 0],
  [3, 1, 0],
  [3, 2, 1],
  [0, 12, 2],
  [30, 15, 4],
  [900, 0, 4],
])('%d up and %d down is size %d', (up, down, size) => expect(sizeOf({ up, down })).toBe(size))
it('docks resolved ships together', () => {
  expect(dockOf(ship)).toBe('LC AUB')
  expect(dockOf({ ...ship, status: 'resolved' })).toBe('Resolved')
})
it.each([
  ['T02:00Z', 'night'],
  ['T04:00Z', 'dawn'],
  ['T10:00Z', 'day'],
  ['T15:00Z', 'sunset'],
  ['T17:00Z', 'night'],
])('uses Lebanon time: %s is %s', (time, phase) =>
  expect(phaseAt(new Date(`2026-12-24${time.replace('Z', ':00Z')}`))).toBe(phase),
)
