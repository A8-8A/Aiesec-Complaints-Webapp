import type { Complaint } from '../lib/complaint'

export function Badges({ complaint: c }: { complaint: Complaint }) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="badge bg-brand-soft text-brand-strong">{c.tag}</span>
      <span className={`badge ${c.status === 'resolved' ? 'bg-good-soft text-good' : 'border border-line'}`}>
        {c.status === 'resolved' ? 'Resolved' : 'Open'}
      </span>
      {c.hidden && <span className="badge bg-bad-soft text-bad">Hidden from the public</span>}
    </div>
  )
}
