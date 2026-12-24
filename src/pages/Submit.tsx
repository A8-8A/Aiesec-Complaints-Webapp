import { AnimatePresence, motion } from 'motion/react'
import { useDeferredValue, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApp } from '../AppContext'
import { submitComplaint } from '../lib/api'
import {
  byline, cleanDraft, findSimilar, parseTag, validateDraft, type Draft, type DraftErrors, type Identity,
} from '../lib/complaint'

const EMPTY: Draft = {
  tag: '', title: '', description: '', solution: '', happenedOn: '', identity: 'public', name: '', email: '',
}
const FIELDS = ['tag', 'title', 'description', 'solution', 'happenedOn', 'name', 'email'] as const

function localToday() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function Field({ id, label, hint, error, children }: {
  id: string; label: string; hint?: string; error?: string; children: ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-medium">{label}</label>
      {children}
      <p id={`${id}-note`} className={`text-sm ${error ? 'text-bad' : 'text-muted'}`}>{error ?? hint}</p>
    </div>
  )
}

export function Submit() {
  const { complaints } = useApp()
  const navigate = useNavigate()
  const [draft, setDraft] = useState(EMPTY)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [preview, setPreview] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)

  const typed = useDeferredValue(`${draft.title} ${draft.description}`)
  const similar = useMemo(() => findSimilar(typed, complaints ?? []), [typed, complaints])

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const bind = (key: (typeof FIELDS)[number]) => ({
    id: key,
    className: 'field',
    value: draft[key],
    'aria-invalid': !!errors[key],
    'aria-describedby': `${key}-note`,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  })
  const toggle = (identity: Identity) => set('identity', draft.identity === identity ? 'public' : identity)

  function review(e: FormEvent) {
    e.preventDefault()
    const found = validateDraft(draft, localToday())
    setErrors(found)
    const first = FIELDS.find((f) => found[f])
    if (first) document.getElementById(first)?.focus()
    else {
      setPreview(true)
      window.scrollTo(0, 0)
    }
  }
  async function send() {
    setSending(true)
    setFailed(false)
    try {
      navigate(`/c/${await submitComplaint(draft)}`, { replace: true })
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  if (preview) {
    const d = cleanDraft(draft)
    return (
      <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}>
        <h1 className="text-2xl font-semibold">Check before posting</h1>
        <p className="mt-1 text-muted">You can't edit it afterwards. Only an admin can hide it.</p>
        <dl className="card mt-5 grid gap-4 p-5 [&_dd]:break-words [&_dd]:whitespace-pre-wrap [&_dt]:text-sm [&_dt]:text-muted">
          <div><dt>Function</dt><dd>{parseTag(d.tag)}</dd></div>
          <div><dt>Title</dt><dd className="font-semibold">{d.title}</dd></div>
          <div><dt>What happened</dt><dd>{d.description}</dd></div>
          {d.happenedOn && <div><dt>Date it happened</dt><dd>{d.happenedOn}</dd></div>}
          {d.solution && <div><dt>Suggested solution</dt><dd>{d.solution}</dd></div>}
          <div><dt>Everyone will see</dt><dd>{byline({ identity: d.identity, displayName: d.name })}</dd></div>
          <div><dt>Admins will also see</dt>
            <dd>{d.identity === 'anonymous' ? 'No name or email. None is saved.' : `${d.name}, ${d.email}`}</dd></div>
        </dl>
        {failed && <p role="alert" className="mt-4 text-bad">Your complaint wasn't posted. Check your connection and try again.</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-primary" disabled={sending} onClick={() => void send()}>
            {sending ? 'Posting…' : 'Post complaint'}
          </button>
          <button className="btn btn-plain" disabled={sending} onClick={() => setPreview(false)}>Back to edit</button>
        </div>
      </motion.div>
    )
  }

  return (
    <form onSubmit={review} noValidate className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold">New complaint</h1>
        <p className="mt-1 text-muted">Everyone with the link can read this. Please describe the problem without naming individuals.</p>
      </div>
      <Field id="tag" label="Your function" hint="Type the committee this belongs to." error={errors.tag}>
        <input {...bind('tag')} maxLength={20} autoComplete="off" autoCapitalize="characters" />
      </Field>
      <Field id="title" label="Title" error={errors.title}>
        <input {...bind('title')} maxLength={120} autoComplete="off" />
      </Field>
      <Field id="description" label="What happened?" error={errors.description}>
        <textarea {...bind('description')} rows={5} maxLength={4000} />
      </Field>
      <AnimatePresence>
        {similar.length > 0 && (
          <motion.aside aria-label="Similar complaints" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }} className="rounded-xl bg-brand-soft p-4">
            <p className="font-medium">Is it one of these? A thumbs up helps more than a duplicate.</p>
            <ul className="mt-1">
              {similar.map((c) => (
                <li key={c.id}>
                  <Link to={`/c/${c.id}`} target="_blank" className="inline-block py-2 break-words text-brand-strong underline">
                    {c.title}
                  </Link>{' '}
                  <span className="text-sm text-muted">{c.tag}, {c.up} 👍</span>
                </li>
              ))}
            </ul>
          </motion.aside>
        )}
      </AnimatePresence>
      <Field id="happenedOn" label="Date it happened (optional)" error={errors.happenedOn}>
        <input {...bind('happenedOn')} type="date" max={localToday()} />
      </Field>
      <Field id="solution" label="Suggested solution (optional)">
        <textarea {...bind('solution')} rows={3} maxLength={2000} />
      </Field>

      <fieldset className="card grid gap-3 p-5">
        <legend className="sr-only">Your identity</legend>
        {([
          ['anonymous', 'Completely anonymous', "Nobody sees who you are, including admins. We don't save a name or email."],
          ['admins', 'Only admins know me', 'Admins see your name and email. The public sees neither.'],
        ] as const).map(([value, label, hint]) => (
          <label key={value} className="flex gap-3">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand"
              checked={draft.identity === value} onChange={() => toggle(value)} />
            <span><span className="font-medium">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
          </label>
        ))}
        {draft.identity === 'public' && (
          <p className="text-sm">With neither ticked, <strong>your name is shown to everyone</strong>. Only admins see your email.</p>
        )}
        {draft.identity !== 'anonymous' && (
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Name" error={errors.name}>
              <input {...bind('name')} maxLength={80} autoComplete="name" />
            </Field>
            <Field id="email" label="AIESEC email" hint="Must end with @aieseclb.org." error={errors.email}>
              <input {...bind('email')} type="email" maxLength={120} autoComplete="email" />
            </Field>
          </div>
        )}
      </fieldset>
      <button className="btn btn-primary justify-self-start">Preview complaint</button>
    </form>
  )
}
