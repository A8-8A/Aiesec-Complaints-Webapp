import type { Complaint, Tag } from '../lib/complaint'

export const KINDS = ['sail', 'steam', 'cargo', 'ferry', 'tall'] as const
export type Kind = (typeof KINDS)[number]
export type Direction = 'up' | 'down' | 'right'
export interface ShipLook {
  kind: Kind
  hex: string
  flag: string
}

export const DOCKS = ['MC', 'LC AUB', 'LC LAU', 'Resolved'] as const
export type Dock = (typeof DOCKS)[number]
export const dockOf = (c: Pick<Complaint, 'tag' | 'status'>): Dock => (c.status === 'resolved' ? 'Resolved' : c.tag)

const DOCK_FLAG: Record<Tag, string> = { MC: '#ffd23f', 'LC AUB': '#e5383b', 'LC LAU': '#2fae66' }

/** Votes (up and down together) a ship needs for each size. */
export const SIZE_STEPS = [0, 5, 12, 25, 45]
export const sizeOf = (c: Pick<Complaint, 'up' | 'down'>) => SIZE_STEPS.filter((n) => c.up + c.down >= n).length - 1

function hashId(id: string) {
  let h = 2166136261
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

/** Design and colour come from the complaint's random ID, so everyone sees the same ship. */
export function lookOf(c: Pick<Complaint, 'id' | 'tag' | 'status' | 'identity'>): ShipLook {
  return {
    kind: KINDS[hashId(`${c.id}k`) % KINDS.length],
    hex: `#${(hashId(c.id) & 0xffffff).toString(16).padStart(6, '0')}`,
    flag: c.status === 'resolved' ? DOCK_FLAG[c.tag] : c.identity === 'anonymous' ? '#ffffff' : '#ff4f81',
  }
}
