import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useApp } from '../AppContext'
import { Ship } from '../components/Art'
import { Dialog } from '../components/Dialog'
import { follow } from '../components/Piers'
import { Timestamp } from '../components/Timestamp'
import { Votes } from '../components/Votes'
import { addReply, getContact, removeReply, setHidden, setStatus, watchReplies } from '../lib/api'
import { byline, type Complaint, type Reply } from '../lib/complaint'
import { NotFound } from './NotFound'

function calendarDate(day: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
}

function AdminPanel({ c }: { c: Complaint }) {
  const navigate = useNavigate()
  const [contact, setContact] = useState<{ name: string; email: string } | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (c.identity === 'anonymous') return
    let active = true
    getContact(c.id).then(
      (found) => active && setContact(found ?? null),
      () => active && setError("The contact details couldn't load."),
    )
    return () => { active = false }
  }, [c.id, c.identity])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch {
      setError("That didn't save. Try again.")
    } finally {
      setBusy(false)
    }
  }
  /** Then back to the sea, to watch the ship sail to its new dock. */
  async function changeStatus() {
    await setStatus(c.id, c.status === 'open' ? 'resolved' : 'open')
    follow(c.id)
    await navigate('/')
  }
  function reply(e: FormEvent) {
    e.preventDefault()
    if (text.trim()) void run(async () => { await addReply(c.id, text); setText('') })
  }

  return (
    <section aria-labelledby="admin-tools" className="admin">
      <h3 id="admin-tools">Admin tools</h3>
      <p>
        {c.identity === 'anonymous' ? 'Submitted anonymously. No contact details were saved.'
          : contact ? <>From <strong>{contact.name}</strong>, <a href={`mailto:${contact.email}`}>{contact.email}</a> (unverified)</>
          : 'Contact details…'}
      </p>
      <div className="row">
        <button className="btn" disabled={busy}
          onClick={() => void run(changeStatus)}>
          {c.status === 'open' ? 'Mark as resolved' : 'Reopen'}
        </button>
        <button className="btn" disabled={busy} onClick={() => void run(() => setHidden(c.id, !c.hidden))}>
          {c.hidden ? 'Show to the public' : 'Hide from the public'}
        </button>
      </div>
      <form onSubmit={reply} className="stack">
        <label htmlFor="reply">Official reply</label>
        <textarea id="reply" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn go" disabled={busy || !text.trim()}>Post reply</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  )
}

function Replies({ id }: { id: string }) {
  const { admin } = useApp()
  const [replies, setReplies] = useState<Reply[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setError('')
    return watchReplies(id, setReplies, () => setError("Replies couldn't load. Refresh the page to try again."))
  }, [id])

  function remove(replyId: string) {
    if (window.confirm('Delete this reply? This cannot be undone.')) {
      removeReply(id, replyId).catch(() => setError("The reply wasn't deleted. Try again."))
    }
  }

  return (
    <section aria-labelledby="replies" className="stack">
      <h3 id="replies">Official replies</h3>
      {error && <p role="alert" className="error">{error}</p>}
      {replies?.length === 0 && <p className="meta">No replies yet.</p>}
      <ul>
          {replies?.map((r) => (
            <li key={r.id} className="reply">
              <p className="meta">Admin · <Timestamp date={r.createdAt} /></p>
              <p className="text">{r.text}</p>
              {admin && <button className="link" onClick={() => remove(r.id)}>Delete reply</button>}
            </li>
          ))}
      </ul>
    </section>
  )
}

export function Detail() {
  const { id = '' } = useParams()
  const { complaints, failed, admin } = useApp()
  if (failed) return <NotFound message="This complaint couldn't load." />
  // The sea underneath says that it is loading.
  if (!complaints) return null
  const c = complaints.find((x) => x.id === id)
  if (!c) return <NotFound message="This complaint isn't available." />

  return (
    <Dialog key={c.id} label={c.title} scene={<Ship complaint={c} />}>
      <div>
        <p className="meta">{c.tag} · {c.status === 'resolved' ? 'Resolved' : 'Open'}{c.hidden && ' · Hidden from the public'}</p>
        <h2>{c.title}</h2>
        <p className="meta">{byline(c)} · <Timestamp date={c.createdAt} /></p>
      </div>
      <p className="text">{c.description}</p>
      {c.happenedOn && <p><b>Happened on:</b> {calendarDate(c.happenedOn)}</p>}
      {c.solution && <div><h3>Suggested solution</h3><p className="text">{c.solution}</p></div>}
      <Votes complaint={c} />
      <Replies key={String(admin)} id={c.id} />
      {admin && <AdminPanel c={c} />}
    </Dialog>
  )
}
