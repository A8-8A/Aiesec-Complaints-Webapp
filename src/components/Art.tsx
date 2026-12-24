import { useLayoutEffect, useRef } from 'react'
import type { Complaint } from '../lib/complaint'
import { shipArt, thumb } from '../sea/art'
import { lookOf, sizeOf, type Direction, type ShipLook } from '../sea/look'

/** Holds a canvas drawn in code. It is decoration: whatever contains it carries the words. */
function Drawing({ draw, id }: { draw: () => HTMLCanvasElement; id: string }) {
  const host = useRef<HTMLSpanElement>(null)
  // `id` stands for everything the drawing depends on.
  useLayoutEffect(() => host.current?.replaceChildren(draw()), [id])
  return <span ref={host} className="art" aria-hidden />
}

export function ShipDrawing({ look, size, direction = 'right' }: { look: ShipLook; size: number; direction?: Direction }) {
  return <Drawing id={`${look.kind}${look.hex}${look.flag}${size}${direction}`} draw={() => shipArt(look, size, direction)} />
}
export function Ship({ complaint, direction }: { complaint: Complaint; direction?: Direction }) {
  return <ShipDrawing look={lookOf(complaint)} size={sizeOf(complaint)} direction={direction} />
}
export function Thumb({ down = false }: { down?: boolean }) {
  return <Drawing id={String(down)} draw={() => thumb(down)} />
}
