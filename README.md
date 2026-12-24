# AIESEC Complaints

A live board where members post complaints, back existing ones, and read official replies.
React + Vite + Tailwind on Firebase (Hosting, Firestore, Auth). There is no server of our own:
`firestore.rules` is what protects the data.

## How it works

- Anyone with the link can read and vote. Posting requires typing a function: `MC`, `LC AUB` or `LC LAU`.
- A complaint is completely anonymous, known only to admins, or shows the person's name. The last two need an
  email ending in `@aieseclb.org`. Names and emails are **not verified**.
- Everyone sees short ages: `now`, `5m`, `3h`, `2d`, `1w`, `4mo`, `1y`. Admins also see the exact timestamp.
- Admins reply, mark complaints resolved, and hide them. They cannot rewrite a complaint or change votes.
- Votes are limited to one per browser, so clearing browser data allows another.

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

1. Create a project in the [Firebase console](https://console.firebase.google.com) on the free Spark plan and add a Web app.
2. Create a Firestore database in production mode. Its location can't be changed later.
3. In Authentication > Sign-in method, enable **Email/Password** and **Anonymous** (used only to limit votes).
4. Copy `.env.example` to `.env.production.local` and fill it in from the Web app's settings.
5. Run `npx firebase login`, then `npx firebase use --add`, then `npm run deploy`.

### Add an admin

1. In Authentication > Users, add the person's email and a password, then copy their User UID.
2. In Firestore, add a document to the `admins` collection with that UID as its document ID. It can be empty.

To remove an admin, delete that document.

## Where things are

| Path | What |
|---|---|
| `firestore.rules` | Who can read and write what |
| `tests/rules.test.ts` | Tests for those rules |
| `src/index.css` | Colours and fonts for the whole site |
| `src/lib/` | Validation, times and Firebase calls |
| `src/pages/` | Board, form, complaint page, admin sign-in |

The functions and the email ending are set in both `src/lib/complaint.ts` and `firestore.rules`; change both together.
