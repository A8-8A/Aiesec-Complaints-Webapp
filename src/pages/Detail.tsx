import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { useApp } from '../AppContext'
import { Badges } from '../components/Badges'
import { Timestamp } from '../components/Timestamp'
import { Votes } from '../components/Votes'
import { addReply, getContact, removeReply, setHidden, setStatus, watchReplies } from '../lib/api'
import { byline, type Complaint, type Reply } from '../lib/complaint'
import { NotFound } from './NotFound'

function calendarDate(day: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
}

function AdminPanel({ c }: { c: Complaint }) {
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
  function reply(e: FormEvent) {
    e.preventDefault()
    if (text.trim()) void run(async () => { await addReply(c.id, text); setText('') })
  }

  return (
    <section aria-labelledby="admin-tools">
      <h2 id="admin-tools">Admin tools</h2>
      <p>
        {c.identity === 'anonymous' ? 'Submitted anonymously. No contact details were saved.'
          : contact ? <>From <strong>{contact.name}</strong>, <a href={`mailto:${contact.email}`}>{contact.email}</a> (unverified)</>
          : 'Contact details…'}
      </p>
      <div>
        <button disabled={busy}
          onClick={() => void run(() => setStatus(c.id, c.status === 'open' ? 'resolved' : 'open'))}>
          {c.status === 'open' ? 'Mark as resolved' : 'Reopen'}
        </button>
        <button disabled={busy} onClick={() => void run(() => setHidden(c.id, !c.hidden))}>
          {c.hidden ? 'Show to the public' : 'Hide from the public'}
        </button>
      </div>
      <form onSubmit={reply}>
        <label htmlFor="reply">Official reply</label>
        <textarea id="reply" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={busy || !text.trim()}>Post reply</button>
      </form>
      {error && <p role="alert">{error}</p>}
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
    <section aria-labelledby="replies">
      <h2 id="replies">Official replies</h2>
      {error && <p role="alert">{error}</p>}
      {replies?.length === 0 && <p>No replies yet.</p>}
      <ul>
          {replies?.map((r) => (
            <li key={r.id}>
              <p>Admin · <Timestamp date={r.createdAt} /></p>
              <p>{r.text}</p>
              {admin && <button onClick={() => remove(r.id)}>Delete reply</button>}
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
  if (!complaints) return <p role="status">Loading complaint…</p>
  const c = complaints.find((x) => x.id === id)
  if (!c) return <NotFound message="This complaint isn't available." />

  return (
    <>
      <Link to="/">All complaints</Link>
      <article>
        <Badges complaint={c} />
        <h1>{c.title}</h1>
        <p>{byline(c)} · <Timestamp date={c.createdAt} /></p>
        <p>{c.description}</p>
        {c.happenedOn && <p><strong>Happened on:</strong> {calendarDate(c.happenedOn)}</p>}
        {c.solution && (
          <div>
            <h2>Suggested solution</h2>
            <p>{c.solution}</p>
          </div>
        )}
        <div><Votes complaint={c} /></div>
      </article>
      {admin && <AdminPanel key={c.id} c={c} />}
      <Replies key={`${c.id}-${admin}`} id={c.id} />
    </>
  )
}
