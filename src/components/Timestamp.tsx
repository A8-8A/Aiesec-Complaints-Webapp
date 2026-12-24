import { useApp } from '../AppContext'
import { exactTime, timeAgo } from '../lib/time'

/** "5m" for everyone; admins also get the exact date and time. */
export function Timestamp({ date }: { date: Date }) {
  const { admin, now } = useApp()
  return (
    <span className="tabular-nums">
      {timeAgo(date, now)}
      {admin && <> · <time dateTime={date.toISOString()}>{exactTime(date)}</time></>}
    </span>
  )
}
