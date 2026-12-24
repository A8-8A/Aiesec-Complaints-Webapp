import { describe, expect, it } from 'vitest'
import { findSimilar, parseTag, validateDraft, type Complaint, type Draft } from './complaint'
import { exactTime, timeAgo } from './time'

describe('timeAgo', () => {
  const now = Date.UTC(2026, 11, 24)
  const s = 1000, m = 60 * s, h = 60 * m, d = 24 * h
  it.each([
    [-5 * s, 'now'], [59 * s, 'now'], [m, '1m'], [59 * m, '59m'], [h, '1h'], [23 * h, '23h'], [d, '1d'],
    [6 * d, '6d'], [7 * d, '1w'], [29 * d, '4w'], [30 * d, '1mo'], [364 * d, '11mo'], [365 * d, '1y'], [800 * d, '2y'],
  ])('%d ms ago is %s', (age, label) => expect(timeAgo(new Date(now - age), now)).toBe(label))
  it('gives admins the exact time to the second', () =>
    expect(exactTime(new Date('2026-12-24T12:58:42Z'), 'Asia/Beirut')).toMatch(/24 Dec 2026.*14:58:42 (EET|GMT\+2)/))
})

describe('parseTag', () => {
  it('ignores capitals and spacing', () => expect(parseTag('  lc   aub ')).toBe('LC AUB'))
  it.each(['', 'LC', 'AUB', 'LCAUB', 'LC USJ'])('rejects "%s"', (t) => expect(parseTag(t)).toBeNull())
})

describe('validateDraft', () => {
  const draft: Draft = {
    tag: 'mc', title: 'Late meetings', description: 'They end an hour late.', solution: '', happenedOn: '',
    identity: 'public', name: 'Sample Member', email: ' Sample@AIESECLB.org ',
  }
  const check = (over: Partial<Draft>) => Object.keys(validateDraft({ ...draft, ...over }, '2026-12-24'))
  it('accepts a valid draft', () => expect(check({})).toEqual([]))
  it('needs no contact details when anonymous', () =>
    expect(check({ identity: 'anonymous', name: '', email: '' })).toEqual([]))
  it.each(['a@gmail.com', 'a@aieseclb.org.co', 'a@sub.aieseclb.org', ''])('rejects email "%s"', (email) =>
    expect(check({ email, identity: 'admins' })).toEqual(['email']))
  it('rejects future dates', () => expect(check({ happenedOn: '2026-12-25' })).toEqual(['happenedOn']))
})

it('finds similar complaints', () => {
  const list = [
    { id: 'a', title: 'Meetings always run late', description: 'Every weekly meeting ends late.' },
    { id: 'b', title: 'No reimbursement', description: 'Transport was never paid back.' },
  ] as Complaint[]
  expect(findSimilar('weekly meeting running late', list).map((c) => c.id)).toEqual(['a'])
  expect(findSimilar('late', list)).toEqual([])
})
