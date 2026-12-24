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
    <div>
      <label htmlFor={id}>{label}</label>
      {children}
      <p id={`${id}-note`}>{error ?? hint}</p>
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
      <div>
        <h1>Check before posting</h1>
        <p>You can't edit it afterwards. Only an admin can hide it.</p>
        <dl>
          <div><dt>Function</dt><dd>{parseTag(d.tag)}</dd></div>
          <div><dt>Title</dt><dd>{d.title}</dd></div>
          <div><dt>What happened</dt><dd>{d.description}</dd></div>
          {d.happenedOn && <div><dt>Date it happened</dt><dd>{d.happenedOn}</dd></div>}
          {d.solution && <div><dt>Suggested solution</dt><dd>{d.solution}</dd></div>}
          <div><dt>Everyone will see</dt><dd>{byline({ identity: d.identity, displayName: d.name })}</dd></div>
          <div><dt>Admins will also see</dt>
            <dd>{d.identity === 'anonymous' ? 'No name or email. None is saved.' : `${d.name}, ${d.email}`}</dd></div>
        </dl>
        {failed && <p role="alert">Your complaint wasn't posted. Check your connection and try again.</p>}
        <div>
          <button disabled={sending} onClick={() => void send()}>
            {sending ? 'Posting…' : 'Post complaint'}
          </button>
          <button disabled={sending} onClick={() => setPreview(false)}>Back to edit</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={review} noValidate>
      <div>
        <h1>New complaint</h1>
        <p>Everyone with the link can read this. Please describe the problem without naming individuals.</p>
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
        {similar.length > 0 && (
          <aside aria-label="Similar complaints">
            <p>Is it one of these? A thumbs up helps more than a duplicate.</p>
            <ul>
              {similar.map((c) => (
                <li key={c.id}>
                  <Link to={`/c/${c.id}`} target="_blank">
                    {c.title}
                  </Link>{' '}
                  <span>{c.tag}, {c.up} 👍</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      <Field id="happenedOn" label="Date it happened (optional)" error={errors.happenedOn}>
        <input {...bind('happenedOn')} type="date" max={localToday()} />
      </Field>
      <Field id="solution" label="Suggested solution (optional)">
        <textarea {...bind('solution')} rows={3} maxLength={2000} />
      </Field>

      <fieldset>
        <legend>Your identity</legend>
        {([
          ['anonymous', 'Completely anonymous', "Nobody sees who you are, including admins. We don't save a name or email."],
          ['admins', 'Only admins know me', 'Admins see your name and email. The public sees neither.'],
        ] as const).map(([value, label, hint]) => (
          <label key={value}>
            <input type="checkbox"
              checked={draft.identity === value} onChange={() => toggle(value)} />
            {label}. {hint}
          </label>
        ))}
        {draft.identity === 'public' && (
          <p>With neither ticked, <strong>your name is shown to everyone</strong>. Only admins see your email.</p>
        )}
        {draft.identity !== 'anonymous' && (
          <div>
            <Field id="name" label="Name" error={errors.name}>
              <input {...bind('name')} maxLength={80} autoComplete="name" />
            </Field>
            <Field id="email" label="AIESEC email" hint="Must end with @aieseclb.org." error={errors.email}>
              <input {...bind('email')} type="email" maxLength={120} autoComplete="email" />
            </Field>
          </div>
        )}
      </fieldset>
      <button>Preview complaint</button>
    </form>
  )
}
