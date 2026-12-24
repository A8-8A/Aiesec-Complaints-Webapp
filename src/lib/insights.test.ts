import { describe, expect, it } from 'vitest'
import { stem, type Complaint } from './complaint'
import { applyFilters, byFunction, NO_FILTERS, overTime, summary, toCsv, topicsOf } from './insights'

const at = (iso: string) => new Date(`${iso}T12:00:00`)
const make = (id: string, over: Partial<Complaint>): Complaint => ({
  id, tag: 'MC', title: '', description: '', solution: '', happenedOn: '', identity: 'anonymous', displayName: '', status: 'open',
  hidden: false, up: 0, down: 0, replyCount: 0, createdAt: at('2026-12-20'), ...over,
})
const list = [
  make('a', { title: 'Meetings run late', description: 'The meeting, every meeting, is late.', up: 5, down: 2 }),
  make('b', { tag: 'LC AUB', title: 'Weekly meeting', description: 'Snacks are missing.', status: 'resolved', replyCount: 2, createdAt: at('2026-12-01') }),
  make('c', { tag: 'LC LAU', title: 'Reimbursement', description: 'Snacks were never paid.', identity: 'admins', hidden: true, createdAt: at('2026-12-10') }),
]
const contacts = { c: { name: 'Sample Member', email: 'sample@aieseclb.org' } }
const ids = (over: Partial<typeof NO_FILTERS>) => applyFilters(list, { ...NO_FILTERS, ...over }, contacts).map((c) => c.id).join('')

it('brings forms of a word together', () => {
  for (const group of [['meeting', 'meetings', 'meet'], ['task', 'tasks'], ['running', 'run'], ['deadline', 'deadlines'], ['party', 'parties'], ['bus', 'buses']]) {
    expect(new Set(group.map(stem)).size, group.join()).toBe(1)
  }
  expect(stem('process')).toBe('process')
})
it('groups keywords and counts complaints, not repeats', () => {
  const topics = topicsOf(list)
  expect(topics[0]).toMatchObject({ name: 'Meetings and time', count: 2 })
  expect(topics[0].keywords[0]).toMatchObject({ label: 'meeting', count: 2, forms: ['meeting', 'meetings'] })
  expect(topics.find((t) => t.name === 'Money')?.keywords.map((k) => k.label).sort()).toEqual(['paid', 'reimbursement'])
  expect(topics.at(-1)).toMatchObject({ name: 'Other words', keywords: [{ label: 'snacks', count: 2 }] })
})
describe('filters', () => {
  it.each([
    [{}, 'abc'], [{ tag: 'MC' }, 'a'], [{ status: 'resolved' }, 'b'], [{ visibility: 'hidden' }, 'c'], [{ visibility: 'public' }, 'ab'],
    [{ identity: 'admins' }, 'c'], [{ reply: 'yes' }, 'b'], [{ reply: 'no' }, 'ac'], [{ from: '2026-12-10' }, 'ac'], [{ to: '2026-12-10' }, 'bc'],
    [{ from: '2026-12-10', to: '2026-12-10' }, 'c'], [{ topic: 'Money' }, 'c'], [{ keyword: stem('meetings') }, 'ab'], [{ search: 'SNACKS' }, 'bc'],
    [{ search: 'sample@' }, 'c'], [{ keyword: stem('snacks'), tag: 'LC AUB' }, 'b'],
  ] as const)('%j keeps %s', (over, expected) => expect(ids(over)).toBe(expected))
})
it('adds up', () => {
  expect(summary(list, at('2026-12-24').getTime())).toEqual({ total: 3, open: 2, resolved: 1, hidden: 1, waiting: 2, up: 5, down: 2, replies: 2, openDays: 9 })
  expect(summary([], 0).openDays).toBeNull()
  expect(byFunction(list)).toEqual([{ label: 'MC', open: 1, resolved: 0 }, { label: 'LC AUB', open: 0, resolved: 1 }, { label: 'LC LAU', open: 1, resolved: 0 }])
})
it.each([['2026-12-24', 'day', 20], ['2027-02-15', 'week', 3], ['2027-12-24', 'month', 1]] as const)('over time, seen on %s, is per %s', (now, unit, count) => {
  const chart = overTime(list, at(now))
  expect(chart.unit).toBe(unit)
  expect(chart.points).toHaveLength(count)
  expect(chart.points.reduce((n, p) => n + p.open + p.resolved, 0)).toBe(3)
})
describe('download', () => {
  it('leaves out names and emails unless asked', () => {
    expect(toCsv(list, null)).not.toMatch(/sample/i)
    expect(toCsv(list, contacts)).toContain('"Sample Member","sample@aieseclb.org"')
  })
  it('disarms formulas and escapes quotes', () => {
    const csv = toCsv([make('x', { title: '=HYPERLINK("http://x")', description: 'He said "no"' })], null)
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`)
    expect(csv).toContain('"He said ""no"""')
  })
})
