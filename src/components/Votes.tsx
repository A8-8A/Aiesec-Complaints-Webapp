import { useState } from 'react'
import { useApp } from '../AppContext'
import { castVote } from '../lib/api'
import type { Complaint, Vote } from '../lib/complaint'

const LABELS = { up: ['👍', 'Thumbs up'], down: ['👎', 'Thumbs down'] } as const

export function Votes({ complaint }: { complaint: Complaint }) {
  const mine = useApp().votes[complaint.id]
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function vote(choice: Vote) {
    setBusy(true)
    setFailed(false)
    try {
      await castVote(complaint.id, choice)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {(['up', 'down'] as const).map((choice) => {
        const count = complaint[choice]
        const [icon, label] = LABELS[choice]
        return (
          <button
            key={choice}
            disabled={busy || complaint.hidden}
            aria-pressed={mine === choice}
            aria-label={`${label}, ${count}`}
            onClick={() => void vote(choice)}
          >
            <span aria-hidden>{icon}</span>{' '}
            {count}
          </button>
        )
      })}
      {failed && <span role="alert">Your vote didn't save. Try again.</span>}
    </div>
  )
}
