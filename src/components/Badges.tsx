import type { Complaint } from '../lib/complaint'

export function Badges({ complaint: c }: { complaint: Complaint }) {
  return (
    <p>
      {c.tag} · {c.status === 'resolved' ? 'Resolved' : 'Open'}
      {c.hidden && ' · Hidden from the public'}
    </p>
  )
}
