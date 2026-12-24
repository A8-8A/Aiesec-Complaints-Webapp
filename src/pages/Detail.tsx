import { AnimatePresence, motion } from 'motion/react'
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
    <section aria-labelledby="admin-tools" className="card mt-4 grid gap-4 border-brand p-5">
      <h2 id="admin-tools" className="font-semibold">Admin tools</h2>
      <p className="break-words">
        {c.identity === 'anonymous' ? 'Submitted anonymously. No contact details were saved.'
          : contact ? <>From <strong>{contact.name}</strong>, <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a> (unverified)</>
          : 'Contact details…'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-plain" disabled={busy}
          onClick={() => void run(() => setStatus(c.id, c.status === 'open' ? 'resolved' : 'open'))}>
          {c.status === 'open' ? 'Mark as resolved' : 'Reopen'}
        </button>
        <button className="btn btn-plain" disabled={busy} onClick={() => void run(() => setHidden(c.id, !c.hidden))}>
          {c.hidden ? 'Show to the public' : 'Hide from the public'}
        </button>
      </div>
      <form onSubmit={reply} className="grid gap-2">
        <label htmlFor="reply" className="font-medium">Official reply</label>
        <textarea id="reply" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="field" />
        <button className="btn btn-primary justify-self-start" disabled={busy || !text.trim()}>Post reply</button>
      </form>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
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
    <section aria-labelledby="replies" className="mt-8">
      <h2 id="replies" className="text-lg font-semibold">Official replies</h2>
      {error && <p role="alert" className="mt-2 text-bad">{error}</p>}
      {replies?.length === 0 && <p className="mt-2 text-muted">No replies yet.</p>}
      <ul className="mt-3 grid gap-3">
        <AnimatePresence initial={false}>
          {replies?.map((r) => (
            <motion.li key={r.id} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} className="card p-4">
              <p className="text-sm text-muted">Admin · <Timestamp date={r.createdAt} /></p>
              <p className="mt-1 break-words whitespace-pre-wrap">{r.text}</p>
              {admin && <button className="mt-1 min-h-11 text-sm text-bad underline" onClick={() => remove(r.id)}>Delete reply</button>}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export function Detail() {
  const { id = '' } = useParams()
  const { complaints, failed, admin } = useApp()
  if (failed) return <NotFound message="This complaint couldn't load." />
  if (!complaints) return <p role="status" className="p-8 text-center text-muted">Loading complaint…</p>
  const c = complaints.find((x) => x.id === id)
  if (!c) return <NotFound message="This complaint isn't available." />

  return (
    <>
      <Link to="/" className="inline-block py-2 text-brand-strong underline">All complaints</Link>
      <article className="card mt-2 p-5">
        <Badges complaint={c} />
        <h1 className="mt-3 text-2xl font-semibold break-words">{c.title}</h1>
        <p className="mt-1 text-sm break-words text-muted">{byline(c)} · <Timestamp date={c.createdAt} /></p>
        <p className="mt-4 break-words whitespace-pre-wrap">{c.description}</p>
        {c.happenedOn && <p className="mt-4"><strong>Happened on:</strong> {calendarDate(c.happenedOn)}</p>}
        {c.solution && (
          <div className="mt-4">
            <h2 className="font-semibold">Suggested solution</h2>
            <p className="break-words whitespace-pre-wrap">{c.solution}</p>
          </div>
        )}
        <div className="mt-5"><Votes complaint={c} /></div>
      </article>
      {admin && <AdminPanel key={c.id} c={c} />}
      <Replies key={`${c.id}-${admin}`} id={c.id} />
    </>
  )
}
