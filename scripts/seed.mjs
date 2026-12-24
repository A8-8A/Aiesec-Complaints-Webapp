// Fills the local emulators with sample data. It cannot reach a real project.
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, Timestamp } from 'firebase/firestore'

const email = 'admin@example.com'
const password = 'local-admin'
const call = (method) =>
  fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:${method}?key=demo`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  }).then((r) => r.json())
const created = await call('signUp')
const uid = created.localId ?? (await call('signInWithPassword')).localId

const env = await initializeTestEnvironment({
  projectId: 'demo-complaints',
  firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
})
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR
const ago = (ms) => Timestamp.fromMillis(Date.now() - ms)
const base = { solution: '', happenedOn: '', identity: 'anonymous', displayName: '', status: 'open', hidden: false, up: 0, down: 0, replyCount: 0 }
const samples = [
  { tag: 'LC AUB', title: 'Weekly meetings run an hour late', description: 'Every weekly meeting ends about an hour after the planned time, so people miss their buses.', solution: 'Share an agenda and assign a timekeeper.', up: 12, down: 3, createdAt: ago(5 * MIN) },
  { tag: 'MC', title: 'Announcements are spread over too many groups', description: 'Important updates are posted in different chats and many of us miss them.', identity: 'admins', up: 8, down: 1, replyCount: 1, createdAt: ago(3 * HOUR) },
  { tag: 'LC LAU', title: 'Transport reimbursements take too long', description: 'Receipts from the last event have not been paid back yet.', identity: 'public', displayName: 'Sample Member', status: 'resolved', up: 5, createdAt: ago(16 * DAY) },
  { tag: 'MC', title: 'Deadlines arrive a day before they are due', description: 'We often hear about national deadlines too late to do them well.', up: 17, down: 2, createdAt: ago(2 * DAY) },
  { tag: 'MC', title: 'The shared drive is hard to search', description: 'Files have unclear names and there are several copies of each.', up: 40, down: 8, createdAt: ago(9 * DAY) },
  { tag: 'LC AUB', title: 'New members do not know who to ask', description: 'The first month is confusing and nobody is assigned to help.', up: 28, down: 1, createdAt: ago(6 * HOUR) },
  { tag: 'LC AUB', title: 'Too many tasks fall on the same people', description: 'A few members carry every event while others wait to be asked.', up: 3, down: 1, createdAt: ago(3 * DAY) },
  { tag: 'LC LAU', title: 'Training sessions repeat the same content', description: 'The last three sessions covered the same slides.', up: 7, createdAt: ago(8 * DAY) },
  { tag: 'LC AUB', title: 'Hidden sample complaint', description: 'Only admins can see this one.', hidden: true, createdAt: ago(400 * DAY) },
]
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore()
  await setDoc(doc(db, 'admins', uid), {})
  for (const [i, sample] of samples.entries()) {
    const data = { ...base, ...sample }
    await setDoc(doc(db, 'complaints', `sample-${i}`), data)
    if (data.identity !== 'anonymous') await setDoc(doc(db, 'contacts', `sample-${i}`), { name: 'Sample Member', email: 'sample@aieseclb.org' })
    if (data.replyCount) await setDoc(doc(db, 'complaints', `sample-${i}`, 'replies', 'r1'), { text: 'Thanks. We are moving everything to one channel this month.', createdAt: ago(HOUR) })
  }
})
await env.cleanup()
console.log(`Seeded. Local admin: ${email} / ${password}`)
process.exit(0)
