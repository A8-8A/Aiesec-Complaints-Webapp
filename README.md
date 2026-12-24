# AIESEC Complaints

A pixel art sea where every complaint is a ship. Members launch complaints, vote on existing ones, and read
official replies. Ships moor at the MC, LC AUB or LC LAU island and sail to a fourth one when resolved.
React + Vite on Firebase (Hosting, Firestore, Auth). There is no server of our own:
`firestore.rules` is what protects the data.

## How it works

- Anyone with the link can read and vote. Posting requires typing a function: `MC`, `LC AUB` or `LC LAU`.
- A complaint is completely anonymous, known only to admins, or shows the person's name. The last two need an
  email ending in `@aieseclb.org`. Names and emails are **not verified**.
- Everyone sees short ages: `now`, `5m`, `3h`, `2d`, `1w`, `4mo`, `1y`. Admins also see the exact timestamp.
- Admins reply, mark complaints resolved, and hide them. They cannot rewrite a complaint or change votes.
- Ships grow at 5, 12, 25 and 45 votes, up and down together. Design and colour come from the complaint's random ID.
- White flags mean anonymous, pink ones identified. Resolved ships fly the colour of the dock they came from.
- AUB's island shows College Hall and LAU's shows Sage Hall. Resolved lies across the water, with its own look.
- Every 20 seconds or so, lightning strikes the MC lighthouse. It never flashes more than twice in a row.
- The light follows the time in Lebanon. People who ask their device for less motion get a still sea.
- Votes are limited to one per browser, so clearing browser data allows another.

## Admin dashboard

Admins open it with the Dashboard button, or at `/dashboard`: numbers, charts, keywords grouped by topic, and a table of every
complaint, all following one set of filters. The table can be downloaded for Excel. The topic lists are in `src/lib/insights.ts`.

## Run it locally

Needs Node 24.12+ and Java 25+ (for the Firebase emulators). No Firebase account is needed.

```bash
npm install
npm run emulators   # terminal 1
npm run seed        # terminal 2, sample data and a local admin
npm run dev         # terminal 2
```

The seed command prints the local admin login. Local data disappears when the emulators stop.

```bash
npm test            # unit tests
npm run test:rules  # security rules (stop the emulators first)
```

## Launch

The site belongs to the Firebase project `aiesec-complain`, on the free Spark plan. It uses Firestore, and Authentication
with **Email/Password** (admins) and **Anonymous** (used only to limit votes).

```bash
npm install
npx firebase login
npm run deploy      # database rules, indexes and the site
```

Pushing to the repository's default branch puts the site online automatically, once the tests pass (see
`.github/workflows/deploy.yml`). `npx firebase init hosting:github` connected the two. This covers the site only: after
changing `firestore.rules` or `firestore.indexes.json`, run `npm run deploy` as well.

To move to another project, change `.env.production`, `.firebaserc` and the workflow, and run that command again.

### Add an admin

1. In Authentication > Users, add the person's email and a password, then copy their User UID.
2. In Firestore, add a document to the `admins` collection with that UID as its document ID. It can be empty.

To remove an admin, delete that document.

## Where things are

| Path | What |
|---|---|
| `firestore.rules` | Who can read and write what |
| `tests/rules.test.ts` | Tests for those rules |
| `src/sea/` | The pixel art, the sea and what moves on it, and how ships look and grow |
| `src/index.css` | Styles for the page and pop-ups |
| `src/lib/` | Validation, times and Firebase calls |
| `src/pages/` | The sea, and the pop-ups on it: form, complaint, admin sign-in |

The functions and the email ending are set in both `src/lib/complaint.ts` and `firestore.rules`; change both together.
