// Everything the admin dashboard counts. Pure functions, so they are easy to test.
import { NOISE, stem, TAGS, type Complaint, type Identity, type Tag } from './complaint'

export type Contacts = Record<string, { name: string; email: string }>

export interface Filters {
  search: string
  /** First and last day submitted, as YYYY-MM-DD in the viewer's time zone. Empty means no limit. */
  from: string
  to: string
  tag: 'all' | Tag
  status: 'all' | Complaint['status']
  visibility: 'all' | 'public' | 'hidden'
  identity: 'all' | Identity
  reply: 'all' | 'yes' | 'no'
  /** A topic's name, or a keyword's stem. */
  topic: string
  keyword: string
}
export const NO_FILTERS: Filters = {
  search: '', from: '', to: '', tag: 'all', status: 'all', visibility: 'all', identity: 'all', reply: 'all', topic: '', keyword: '',
}

/** Edit these lists to change how keywords are grouped. Plurals and endings such as -ing are matched by themselves. */
const TOPIC_WORDS: Record<string, string> = {
  'Meetings and time': 'meeting schedule time timing late delay agenda hour weekly deadline punctual clash calendar timekeeper',
  Communication: 'announcement message chat group whatsapp email reply response inform update communication unclear information notice',
  Money: 'money finance financial payment pay paid reimbursement receipt fee budget cost refund price expensive transport',
  'Workload and roles': 'work workload task role responsibility overload overwhelmed burnout busy pressure carry assign',
  Leadership: 'leader leadership president manager management board team decision unfair favoritism bias transparency feedback',
  'Events and places': 'event conference venue room food logistics photo space crowded organize',
  'Training and new members': 'training session onboarding learn mentor new newcomer workshop content slide guidance',
  'Tools and files': 'drive file form platform website system document link password account sheet search',
  'Respect and wellbeing': 'respect disrespect rude harassment harass shout bully stress mental ignore toxic insult attitude uncomfortable',
}
export const OTHER = 'Other words'
const TOPIC_OF = new Map(
  Object.entries(TOPIC_WORDS).flatMap(([topic, list]) => list.split(' ').map((word) => [stem(word), topic] as const)),
)

/** The meaningful words of a complaint: stem to the words actually written. */
function keywordsOf(c: Complaint) {
  const found = new Map<string, Set<string>>()
  for (const word of `${c.title} ${c.description} ${c.solution}`.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []) {
    if (NOISE.has(word) || /^\d+$/.test(word)) continue
    const key = stem(word)
    found.set(key, (found.get(key) ?? new Set()).add(word))
  }
  return found
}

export interface Keyword { key: string; label: string; forms: string[]; count: number }
export interface Topic { name: string; count: number; keywords: Keyword[] }

/** Counts complaints, not repeats: a word used five times in one complaint counts once. */
export function topicsOf(list: Complaint[]): Topic[] {
  const words = new Map<string, { count: number; forms: Map<string, number> }>()
  const topics = new Map<string, number>()
  for (const c of list) {
    const seen = new Set<string>()
    for (const [key, forms] of keywordsOf(c)) {
      const word = words.get(key) ?? { count: 0, forms: new Map() }
      word.count++
      for (const form of forms) word.forms.set(form, (word.forms.get(form) ?? 0) + 1)
      words.set(key, word)
      const topic = TOPIC_OF.get(key)
      if (topic) seen.add(topic)
    }
    for (const topic of seen) topics.set(topic, (topics.get(topic) ?? 0) + 1)
  }
  const keywords = [...words].map(([key, { count, forms }]) => {
    const sorted = [...forms].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map(([form]) => form)
    return { key, label: sorted[0], forms: sorted, count }
  }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))

  const grouped = [...topics].map(([name, count]) => ({ name, count, keywords: keywords.filter((k) => TOPIC_OF.get(k.key) === name) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  // Outside the topics, a word is only telling once several complaints share it.
  const rest = keywords.filter((k) => !TOPIC_OF.has(k.key) && k.count > 1).slice(0, 20)
  return rest.length ? [...grouped, { name: OTHER, count: 0, keywords: rest }] : grouped
}

export function dayOf(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function applyFilters(list: Complaint[], f: Filters, contacts: Contacts): Complaint[] {
  const needle = f.search.trim().toLowerCase()
  return list.filter((c) => {
    const day = dayOf(c.createdAt)
    if ((f.from && day < f.from) || (f.to && day > f.to)) return false
    if (f.tag !== 'all' && c.tag !== f.tag) return false
    if (f.status !== 'all' && c.status !== f.status) return false
    if (f.visibility !== 'all' && c.hidden !== (f.visibility === 'hidden')) return false
    if (f.identity !== 'all' && c.identity !== f.identity) return false
    if (f.reply !== 'all' && c.replyCount > 0 !== (f.reply === 'yes')) return false
    if (f.topic || f.keyword) {
      const keys = [...keywordsOf(c).keys()]
      if (f.topic && !keys.some((k) => TOPIC_OF.get(k) === f.topic)) return false
      if (f.keyword && !keys.includes(f.keyword)) return false
    }
    const who = contacts[c.id]
    return !needle || `${c.title} ${c.description} ${c.solution} ${who?.name ?? ''} ${who?.email ?? ''}`.toLowerCase().includes(needle)
  })
}

export interface Split { open: number; resolved: number }
const split = (list: Complaint[]): Split => {
  const resolved = list.filter((c) => c.status === 'resolved').length
  return { open: list.length - resolved, resolved }
}
export const byFunction = (list: Complaint[]) => TAGS.map((tag) => ({ label: tag as string, ...split(list.filter((c) => c.tag === tag)) }))

export function summary(list: Complaint[], now: number) {
  const { open, resolved } = split(list)
  const ages = list.filter((c) => c.status === 'open').map((c) => (now - c.createdAt.getTime()) / 86_400_000).sort((a, b) => a - b)
  const mid = Math.floor(ages.length / 2)
  const sum = (pick: (c: Complaint) => number) => list.reduce((total, c) => total + pick(c), 0)
  return {
    total: list.length, open, resolved,
    hidden: list.filter((c) => c.hidden).length,
    waiting: list.filter((c) => c.status === 'open' && c.replyCount === 0).length,
    up: sum((c) => c.up), down: sum((c) => c.down), replies: sum((c) => c.replyCount),
    openDays: ages.length ? Math.max(0, Math.floor(ages.length % 2 ? ages[mid] : (ages[mid - 1] + ages[mid]) / 2)) : null,
  }
}

/** Submissions per day, week (from Monday) or month, whichever suits the span. Quiet periods stay in as zeros. */
export function overTime(list: Complaint[], now: Date): { unit: 'day' | 'week' | 'month'; points: ({ start: Date } & Split)[] } {
  if (!list.length) return { unit: 'day', points: [] }
  const first = new Date(Math.min(...list.map((c) => c.createdAt.getTime())))
  const last = new Date(Math.max(...list.map((c) => c.createdAt.getTime())))
  const days = (now.getTime() - first.getTime()) / 86_400_000
  const unit = days <= 31 ? 'day' : days <= 183 ? 'week' : 'month'
  const startOf = (d: Date) => unit === 'month' ? new Date(d.getFullYear(), d.getMonth(), 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() - (unit === 'week' ? (d.getDay() + 6) % 7 : 0))
  const next = (d: Date) => unit === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() + (unit === 'week' ? 7 : 1))
  const points = []
  for (let start = startOf(first); start <= last; start = next(start)) {
    const end = next(start)
    points.push({ start, ...split(list.filter((c) => c.createdAt >= start && c.createdAt < end)) })
  }
  return { unit, points }
}

/** A spreadsheet file. Names and emails only when asked for. */
export function toCsv(list: Complaint[], contacts: Contacts | null): string {
  const cell = (value: string | number | boolean) => {
    // Complaints are written by strangers: a leading quote stops spreadsheets from running them as formulas.
    const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
    return `"${text.replaceAll('"', '""')}"`
  }
  const head = ['Submitted', 'Function', 'Title', 'Description', 'Suggested solution', 'Happened on', 'Status', 'Hidden', 'Identity',
    'Thumbs up', 'Thumbs down', 'Official replies', ...(contacts ? ['Name', 'Email'] : [])]
  const rows = list.map((c) => [c.createdAt.toISOString(), c.tag, c.title, c.description, c.solution, c.happenedOn, c.status, c.hidden ? 'yes' : 'no',
    c.identity, c.up, c.down, c.replyCount, ...(contacts ? [contacts[c.id]?.name ?? '', contacts[c.id]?.email ?? ''] : [])])
  // The invisible mark first makes Excel read Arabic correctly.
  return `\uFEFF${[head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}`
}
