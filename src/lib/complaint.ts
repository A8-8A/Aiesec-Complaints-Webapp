export const TAGS = ['MC', 'LC AUB', 'LC LAU'] as const
export type Tag = (typeof TAGS)[number]
export type Identity = 'anonymous' | 'admins' | 'public'
export type Vote = 'up' | 'down'

export interface Complaint {
  id: string
  tag: Tag
  title: string
  description: string
  solution: string
  happenedOn: string
  identity: Identity
  displayName: string
  status: 'open' | 'resolved'
  hidden: boolean
  up: number
  down: number
  replyCount: number
  createdAt: Date
}
export interface Reply { id: string; text: string; createdAt: Date }

export interface Draft {
  tag: string
  title: string
  description: string
  solution: string
  happenedOn: string
  identity: Identity
  name: string
  email: string
}
export type DraftErrors = Partial<Record<keyof Draft, string>>

/** Accepts any capitals and spacing, e.g. " lc  aub ". */
export function parseTag(input: string): Tag | null {
  const clean = input.trim().replace(/\s+/g, ' ').toUpperCase()
  return TAGS.find((tag) => tag === clean) ?? null
}

// Keep in step with firestore.rules, which has the final say.
const EMAIL = /^[a-z0-9._%+-]+@aieseclb\.org$/i

export function cleanDraft(d: Draft): Draft {
  return {
    ...d, title: d.title.trim(), description: d.description.trim(), solution: d.solution.trim(),
    name: d.name.trim(), email: d.email.trim().toLowerCase(),
  }
}

export function validateDraft(draft: Draft, today: string): DraftErrors {
  const d = cleanDraft(draft)
  const errors: DraftErrors = {}
  // Deliberately doesn't list the valid functions.
  if (!parseTag(d.tag)) errors.tag = "We don't recognise that function. Check how it's written and try again."
  if (d.title.length < 5) errors.title = 'Write a title of at least 5 characters.'
  if (d.description.length < 10) errors.description = 'Describe what happened in at least 10 characters.'
  if (d.happenedOn && d.happenedOn > today) errors.happenedOn = "The date can't be in the future."
  if (d.identity !== 'anonymous') {
    if (d.name.length < 2) errors.name = 'Enter your name.'
    if (!EMAIL.test(d.email)) errors.email = 'Enter an email that ends with @aieseclb.org.'
  }
  return errors
}

export function byline(c: Pick<Complaint, 'identity' | 'displayName'>): string {
  if (c.identity === 'public') return `${c.displayName} (unverified)`
  return c.identity === 'admins' ? 'Identified to admins' : 'Anonymous'
}

const STOP = new Set(('the and for are was were that this with from have has had not but they them their our your you ' +
  'too very its about when what who why how all any can will just there been does did always never').split(' '))

function words(text: string): Set<string> {
  const found = text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
  return new Set(found.filter((w) => !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w)))
}

/** Complaints sharing at least two meaningful words with the text; title words count double. */
export function findSimilar(text: string, complaints: Complaint[], max = 3): Complaint[] {
  const typed = words(text)
  return complaints
    .map((c) => {
      const title = words(c.title)
      const all = words(`${c.title} ${c.description}`)
      let shared = 0
      let score = 0
      for (const w of typed) if (all.has(w)) { shared++; score += title.has(w) ? 2 : 1 }
      return { c, shared, score }
    })
    .filter((m) => m.shared >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((m) => m.c)
}
