import { useState } from 'react'
import { useApp } from '../AppContext'
import { castVote } from '../lib/api'
import type { Complaint, Vote } from '../lib/complaint'
import { SIZE_STEPS, sizeOf } from '../sea/look'
import { Thumb } from './Art'

export function Votes({ complaint: c }: { complaint: Complaint }) {
  const mine = useApp().votes[c.id]
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const next = SIZE_STEPS[sizeOf(c) + 1]
  const left = next - c.up - c.down

  async function vote(choice: Vote) {
    setBusy(true)
    setFailed(false)
    try {
      await castVote(c.id, choice)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="row">
      {(['up', 'down'] as const).map((choice) => (
        <button key={choice} className="btn vote" disabled={busy || c.hidden} aria-pressed={mine === choice}
          aria-label={`Thumbs ${choice}, ${c[choice]}`} onClick={() => void vote(choice)}>
          <Thumb down={choice === 'down'} />{c[choice]}
        </button>
      ))}
      {failed ? <span role="alert" className="error">Your vote didn't save. Try again.</span>
        : <span className="meta">{next ? `${left} more ${left === 1 ? 'vote' : 'votes'} until it grows` : 'As big as ships get'}</span>}
    </div>
  )
}
