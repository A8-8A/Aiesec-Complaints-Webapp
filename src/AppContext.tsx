import { onAuthStateChanged } from 'firebase/auth'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { isAdmin, watchComplaints, watchMyVotes } from './lib/api'
import type { Complaint, Vote } from './lib/complaint'
import { auth } from './lib/firebase'

interface AppState {
  complaints: Complaint[] | null
  failed: boolean
  /** False until we know who is signed in. */
  ready: boolean
  admin: boolean
  votes: Record<string, Vote>
  now: number
}
const Context = createContext<AppState | null>(null)

export function useApp() {
  const state = useContext(Context)
  if (!state) throw new Error('useApp needs AppProvider')
  return state
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState(false)
  const [ready, setReady] = useState(false)
  const [uid, setUid] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ admin: boolean; list: Complaint[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [votes, setVotes] = useState<Record<string, Vote>>({})
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    let current = 0
    return onAuthStateChanged(auth, async (user) => {
      const turn = ++current
      setUid(user?.uid ?? null)
      const allowed = !!user && !user.isAnonymous && (await isAdmin(user.uid).catch(() => false))
      if (turn !== current) return
      setAdmin(allowed)
      setReady(true)
    })
  }, [])

  useEffect(() => {
    setFailed(false)
    return watchComplaints(admin, (list) => setLoaded({ admin, list }), () => setFailed(true))
  }, [admin])

  useEffect(() => {
    setVotes({})
    if (uid) return watchMyVotes(uid, setVotes)
  }, [uid])

  // Keeps "5m", "2h" and so on moving while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  // Never show a list that was loaded with different access, such as right after an admin signs out.
  const complaints = loaded?.admin === admin ? loaded.list : null
  return <Context value={{ complaints, failed, ready, admin, votes, now }}>{children}</Context>
}
