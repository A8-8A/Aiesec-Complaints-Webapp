import { Component, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Link, useLocation } from 'react-router'
import type { Complaint } from '../lib/complaint'
import { pierTile, shipArt } from '../sea/art'
import type { Sea } from '../sea/engine'
import { DOCKS, dockOf, lookOf, sizeOf, type Dock } from '../sea/look'
import { Ship } from './Art'

interface Voyage { id: string; from: { x: number; y: number; flipped: boolean } | null }

const following = new Set<string>()
/** Scroll along with this ship on its next voyage. For the person who caused it, not for onlookers. */
export const follow = (id: string) => following.add(id)

const pier = pierTile().toDataURL()
const shipElement = (id: string) => document.querySelector<HTMLElement>(`.ship[data-id="${CSS.escape(id)}"]`)

/** Runs `capture` just before React moves things on screen, while old positions can still be measured. */
class BeforeMove extends Component<{ capture: () => void }> {
  getSnapshotBeforeUpdate() { this.props.capture(); return null }
  componentDidUpdate() {}
  render() { return null }
}

async function sail(complaint: Complaint, voyage: Voyage, sea: Sea | null) {
  const ship = shipElement(complaint.id)
  const lane = ship?.closest<HTMLElement>('.lane')
  if (!ship || !lane) return
  const followed = following.delete(complaint.id)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (followed) lane.scrollIntoView({ block: 'center' })
    return
  }
  const ghost = document.createElement('div')
  ghost.className = 'ghost'
  ghost.append(shipArt(lookOf(complaint), sizeOf(complaint), 'up'))
  document.body.append(ghost)
  sea?.setTrail(ghost)
  const at = (x: number, y: number, turn: number) => `translate(${x}px, ${y}px) rotate(${turn}deg)`
  const move = (a: string, b: string, duration: number) =>
    ghost.animate([{ transform: a }, { transform: b }], { duration, easing: `steps(${Math.round(duration / 50)})`, fill: 'forwards' }).finished
  // Ships leave to the right. The Resolved pier is reached from the other side.
  const away = innerWidth + 80
  const mirrored = lane.classList.contains('mirrored')
  const entry = mirrored ? -160 : away
  const heading = mirrored ? 90 : -90
  try {
    if (voyage.from) {
      const { x, flipped } = voyage.from, y = voyage.from.y - scrollY
      await move(at(x, y, flipped ? 180 : 0), at(x, y, 90), 350)
      await move(at(x, y, 90), at(away, y, 90), 1500)
    }
    ghost.style.transform = at(entry, 0, heading)
    if (followed) lane.scrollIntoView({ block: 'center' })
    lane.querySelector('.water')?.scrollTo({ left: 0 })
    const berth = (ship.querySelector('canvas') ?? ship).getBoundingClientRect()
    await move(at(entry, berth.top, heading), at(berth.left, berth.top, heading), 1900)
    await move(at(berth.left, berth.top, heading), at(berth.left, berth.top, ship.dataset.direction === 'down' ? heading * 2 : 0), 350)
  } finally {
    sea?.setTrail(null)
    ghost.remove()
  }
}

function Lane({ dock, ships, sailing }: { dock: Dock; ships: Complaint[] | null; sailing: Set<string> }) {
  const water = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const check = () => {
    const w = water.current
    // Scrolling runs backwards (below zero) on the mirrored pier.
    if (w) setMore(Math.abs(w.scrollLeft) + w.clientWidth < w.scrollWidth - 24)
  }
  useEffect(() => {
    check()
    addEventListener('resize', check)
    return () => removeEventListener('resize', check)
  }, [ships])

  const berth = (c: Complaint, i: number) => {
    const direction = i % 2 ? 'down' : 'up'
    return (
      <Link key={c.id} to={`/c/${c.id}`} className={`ship${c.hidden ? ' hidden-ship' : ''}`} data-id={c.id} data-direction={direction}
        style={{ animationDelay: `${-(i * 0.7) % 3}s`, visibility: sailing.has(c.id) ? 'hidden' : undefined }}
        aria-label={`${c.title}. ${c.up} thumbs up, ${c.down} thumbs down${c.hidden ? '. Hidden from the public' : ''}`}>
        <Ship complaint={c} direction={direction} />
      </Link>
    )
  }
  const mirrored = dock === 'Resolved'
  return (
    <section className={mirrored ? 'lane mirrored' : 'lane'} aria-label={`${dock} dock`}>
      <div className={mirrored ? 'isle goal' : 'isle'}>
        <canvas className="building" aria-hidden />
        <h2 className="sign">{dock} {ships && <span>{ships.length}</span>}</h2>
      </div>
      <div className="water" ref={water} onScroll={check}>
        <div className="up">{ships?.map((c, i) => (i % 2 ? null : berth(c, i)))}</div>
        <div className="pier" style={{ backgroundImage: `url(${pier})` }} />
        <div className="down">{ships?.map((c, i) => (i % 2 ? berth(c, i) : null))}</div>
      </div>
      {more && (
        <button className="more" aria-label={`More ships at ${dock}`}
          onClick={() => water.current?.scrollBy({ left: water.current.clientWidth * (mirrored ? -0.6 : 0.6), behavior: 'smooth' })}>{mirrored ? '<' : '>'}</button>
      )}
    </section>
  )
}

export function Piers({ complaints, sea }: { complaints: Complaint[] | null; sea: RefObject<Sea | null> }) {
  const docks = useRef<Map<string, Dock> | null>(null)
  const left = useRef(new Map<string, Voyage['from']>())
  const [queue, setQueue] = useState<Voyage[]>([])
  const running = useRef(false)
  // Voyages wait until the pop-up is closed, so nobody misses them.
  const onSea = useLocation().pathname === '/'

  function capture() {
    left.current.clear()
    for (const c of complaints ?? []) {
      const before = docks.current?.get(c.id)
      if (!before || before === dockOf(c)) continue
      const ship = shipElement(c.id), box = ship?.querySelector('canvas')?.getBoundingClientRect()
      if (box) left.current.set(c.id, { x: box.left, y: box.top + scrollY, flipped: ship?.dataset.direction === 'down' })
    }
  }

  useLayoutEffect(() => {
    const before = docks.current
    docks.current = complaints && new Map(complaints.map((c) => [c.id, dockOf(c)]))
    if (!before || !complaints) return
    const moved = complaints.filter((c) => before.get(c.id) !== dockOf(c))
    // A crowd arriving at once is a reload, not news.
    if (!moved.length || moved.length > 3) return
    setQueue((q) => [
      ...q.filter((v) => !moved.some((c) => c.id === v.id)),
      ...moved.map((c) => ({ id: c.id, from: left.current.get(c.id) ?? null })),
    ])
  }, [complaints])

  useEffect(() => {
    const voyage = queue[0]
    if (!voyage || !onSea || running.current) return
    running.current = true
    const complaint = complaints?.find((c) => c.id === voyage.id)
    void (complaint ? sail(complaint, voyage, sea.current) : Promise.resolve())
      .catch(() => {})
      .then(() => {
        running.current = false
        setQueue((q) => q.filter((v) => v !== voyage))
      })
  }, [queue, onSea])

  const sailing = new Set(queue.map((v) => v.id))
  return (
    <main className="piers">
      <BeforeMove capture={capture} />
      {DOCKS.map((dock) => (
        <Lane key={dock} dock={dock} ships={complaints && complaints.filter((c) => dockOf(c) === dock)} sailing={sailing} />
      ))}
    </main>
  )
}
