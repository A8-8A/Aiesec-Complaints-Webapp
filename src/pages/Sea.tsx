import { useEffect, useRef, useState } from 'react'
import { Link, Outlet } from 'react-router'
import { useApp } from '../AppContext'
import { List } from '../components/List'
import { Piers } from '../components/Piers'
import { adminSignOut, BOARD_LIMIT } from '../lib/api'
import { startSea, type Sea as Engine } from '../sea/engine'

/** The whole site: the sea is always there, and complaints, the form and admin sign-in open on top of it. */
export function Sea() {
  const { complaints, failed, admin } = useApp()
  const [asList, setAsList] = useState(false)
  const page = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLCanvasElement>(null)
  const life = useRef<HTMLCanvasElement>(null)
  const birds = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine | null>(null)

  useEffect(() => {
    const sea = startSea(page.current!, world.current!, life.current!, birds.current!)
    engine.current = sea
    return () => { sea.stop(); engine.current = null }
  }, [])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else engine.current?.repaint()
  }, [asList])

  return (
    <>
      <div className="page" ref={page}>
        <canvas ref={world} className="world" aria-hidden />
        <canvas ref={life} className="life" aria-hidden />
        <canvas ref={birds} className="birds" aria-hidden />
        <header>
          <h1>AIESEC Complaints</h1>
          <p>Every ship is a complaint on its way to being solved. Tap one to see what it carries.</p>
          <div className="row">
            <Link to="/new" className="btn go">Launch a complaint</Link>
            <button className="btn" onClick={() => setAsList(!asList)}>{asList ? 'See the sea' : 'See as a list'}</button>
            {admin && <Link to="/dashboard" className="btn">Dashboard</Link>}
            {admin && <button className="btn" onClick={() => void adminSignOut()}>Sign out of admin</button>}
          </div>
          {failed ? <p role="alert" className="notice">Complaints couldn't load. Refresh the page to try again.</p>
            : !complaints && <p role="status">Loading complaints…</p>}
        </header>
        {asList ? <List complaints={complaints} /> : <Piers complaints={complaints} sea={engine} />}
        <footer>
          {!admin && complaints?.length === BOARD_LIMIT && <p>Showing the {BOARD_LIMIT} newest complaints.</p>}
          {!admin && <Link to="/admin">Admin sign in</Link>}
        </footer>
      </div>
      <Outlet />
    </>
  )
}
