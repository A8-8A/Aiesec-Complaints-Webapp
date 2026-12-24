import { motion } from 'motion/react'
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
    <div className="flex flex-wrap items-center gap-2">
      {(['up', 'down'] as const).map((choice) => {
        const count = complaint[choice]
        const [icon, label] = LABELS[choice]
        return (
          <motion.button
            key={choice}
            whileTap={{ scale: 0.92 }}
            disabled={busy || complaint.hidden}
            aria-pressed={mine === choice}
            aria-label={`${label}, ${count}`}
            onClick={() => void vote(choice)}
            className={`inline-flex min-h-11 min-w-16 items-center justify-center gap-2 rounded-lg border px-3 tabular-nums ${
              mine === choice ? 'border-brand bg-brand-soft font-semibold text-brand-strong' : 'border-line hover:bg-page'}`}
          >
            <span aria-hidden>{icon}</span>
            <motion.span key={count} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{count}</motion.span>
          </motion.button>
        )
      })}
      {failed && <span role="alert" className="text-sm text-bad">Your vote didn't save. Try again.</span>}
    </div>
  )
}
