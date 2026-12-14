# Security Learning Lab

A local-only, intentionally vulnerable web application for learning application security by
doing: exploit a real feature, read the code that allowed it, apply the fix, and prove the fix
with the same request.

Every result comes from a real Express API and a real MySQL database. Nothing is simulated,
hardcoded, or faked for the lesson.

**WARNING — LOCAL LAB ONLY.** Run this project on `127.0.0.1` / `localhost` only. It contains
routes that are vulnerable on purpose. Never expose the API, the database, or the UI to a
network, never deploy it, and never put real data or real credentials in it.

---

## What is this?

Security Learning Lab is a small user-management application with real sign-in, profiles, and
admin account editing. Each vulnerability is taught on the feature where it actually happens:

- the same feature has two separate server routes, `vulnerable` and `secure`;
- the learner sends the same request to both and compares the status code, the JSON, and the SQL
  that ran;
- the secure route is checked on the backend, not only hidden in the UI;
- a six-mode studio turns each lab into a complete lesson: understand, practice, identify, fix,
  assess, and teach it back.

It is built for a single learner or a classroom on one machine, not for attacking anything else.

## Why it is different

- **Real backend, real database.** Sign-in reads `lab01_users` in MySQL and creates a real
  HttpOnly session. Profile and admin edits change real rows.
- **Vulnerable and secure are separate code paths.** The secure handler uses prepared statements,
  server-side validation, ownership checks, or role checks that the vulnerable handler omits.
- **No canned "attack succeeded" message.** If the API or MySQL is down, the page says so and
  shows no result.
- **Bilingual teaching.** Explanations are in English with Burmese glosses, written for learners
  who want the internals explained plainly.
- **Proof, not vibes.** The API test suite hits the live database and asserts both the vulnerable
  behaviour and the secure refusal.

## Labs

| # | Lab | Route | Status |
|---|---|---|---|
| 01 | SQL Injection | `/labs/sqli` | Live - real sign-in feature, six-mode studio |
| 02 | Lack of Input Validation | `/labs/input-validation` | Live - vulnerable/secure API, six-mode studio |
| 03 | Unrestricted File Upload | `/labs/file-upload` | Reading shell - roadmap |
| 04 | Cross-Site Scripting (XSS) | `/labs/xss` | Reading shell - roadmap |
| 05 | Buffer Overflow | `/labs/buffer-overflow` | Reading shell - roadmap |
| 06 | Missing Authorization / IDOR | `/labs/authorization` | Live - profiles, admin editing, six-mode studio |
| 07 | Unencrypted Data | `/labs/encryption` | Reading shell - roadmap |

Labs 01, 02, and 06 have real vulnerable and secure endpoints. The other lab pages currently teach
the concept and will gain endpoints and studio content in later increments.

## The six studio modes

| Mode | What the learner does |
|---|---|
| Learn | Follows numbered steps with diagrams, code, and Burmese glosses |
| Practice | Sends a real request to the vulnerable or secure endpoint and compares the response |
| Challenge | Identifies the flaw, explains the cause, and chooses the correct fix |
| Fix | Compares the two implementations line by line, then retests the same request |
| Assessment | Answers multiple-choice, practical, and short-answer questions; pass mark 80% |
| Instructor | Reads teaching notes, classroom scenarios, common mistakes, and teach-back prompts |

Progress is stored locally in the browser, so it survives a database outage. Passing an assessment
also writes a one-line completion summary to MySQL when the database is reachable.

---

## Tech stack

| Layer | Technology |
|---|---|
| UI | Next.js 16 (App Router), React 19, plain CSS |
| API | Node.js, Express 4 (ESM) |
| Database | MySQL 8 with `mysql2` |
| Auth | Real server-side sessions, HttpOnly `playground_session` cookie |
| Tests | `node:test` + `supertest`, including live MySQL tests |
| Security headers | Helmet, exact-origin CORS, CSP, loopback request guard |

Architecture: Next.js on `localhost:3000` calls its own `/app-api/*` rewrite, which proxies to the
Express API on `127.0.0.1:4000`. The rewrite keeps the session cookie first-party. The API talks to
the isolated lab database on `127.0.0.1:3307`.

## Requirements

- Windows 10/11 with Git for Windows (the database helper scripts are `.cmd`)
- Node.js 20 or newer and npm (verified with Node 24.16.0 / npm 11.13.0)
- MySQL 8 installed locally (the scripts use the default MySQL installation path)
- A second terminal window for the UI

The project does not use your existing `MYSQL80` service on port 3306 unless you choose to.

---

## Quick start

### 1. Get the code

```bat
git clone https://github.com/KyawZayYa-c/security-learning-lab-test.git
cd security-learning-lab-test
```

### 2. Prepare the lab database (one time)

The MySQL data directory (`database/.labdb/`) is gitignored and must be created on your machine.
Follow [database/README.md](database/README.md). In short:

1. Create the empty folder `database/.labdb/data`.
2. Initialise it with the installed MySQL 8 binaries (`mysqld --initialize-insecure`, see the
   database README for the exact command).
3. Start it with `database\start-lab-db.cmd`.
4. Copy `database/setup.sql`, replace every `__LAB_DB_PASSWORD__` placeholder with a new local
   password (16+ characters), and run the file as the isolated `root` on port 3307.
5. Keep that password only in `server/.env`. Never commit it or paste it into a public issue.

### 3. Configure the API

```bat
copy server\.env.example server\.env
```

Open `server/.env` and set `DB_PASSWORD` to the password you chose above. Leave
`ALLOW_VULNERABLE_LABS=false` for now. The API reads `.env` once at start-up, so restart it after
any edit.

### 4. Install dependencies

```bat
cd server
npm install
cd ..\web
npm install
cd ..
```

### 5. Start the database and the API

Terminal 1, from the project root:

```bat
database\start-lab-db.cmd
```

Then:

```bat
cd server
npm test
npm run dev
```

Expected: **50 tests, 50 pass**. The suite hits the live database for the auth, account-management,
and IDOR tests. After the API starts it listens on `http://127.0.0.1:4000`.

Check it:

```bat
curl.exe -s http://127.0.0.1:4000/api/health
```

Expected: `"server":"up","database":"up"`.

### 6. Start the UI

Terminal 2, from the project root:

```bat
cd web
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or `http://127.0.0.1:3000`). Both stay on this
machine.

### 7. Sign in

| Account | Password | Role | Used by |
|---|---|---|---|
| `alice` | `Password123!` | student | Dashboard, self-service profile |
| `bob` | `hunter2` | student | A second user for comparison |
| `teacher` | `TeachMe123!` | teacher | Role checks |
| `admin` | `AdminPass123!` | admin | `/admin/users` account editing |

These are seeded dummy accounts that exist only in your local copy of the lab. They are not
credentials for anything real.

Lab 06 uses its own demo accounts inside the lab practice form:

| Account | Password | Role |
|---|---|---|
| `alice` | `Alice123!` | user |
| `bob` | `Bob123!` | user |
| `admin` | `Admin123!` | admin |

---

## How to use the lab

1. **Start with a normal sign-in.** Open `/login`, sign in as `alice`, and look at `/dashboard`.
   That row is read from MySQL through the session cookie, not from the form.
2. **Open a lab.** For example, `/labs/sqli`. Read the Learn mode first so you know what the
   request is supposed to do.
3. **Turn on vulnerable mode deliberately.** Edit `server/.env`:

   ```bat
   ALLOW_VULNERABLE_LABS=true
   ```

   Restart the API (Ctrl+C, then `npm run dev`). `node --watch` does not reload `.env`. Confirm:

   ```bat
   curl.exe -s http://127.0.0.1:4000/api/meta
   ```

   Expected: `"vulnerableEnabled":true`.
4. **Practice.** Use the Practice tab. It sends the body you see to the real endpoint. Compare the
   vulnerable response with the secure one, then read the Fix tab.
5. **Turn it off again.** Set the flag back to `false`, restart, and repeat the request. The
   vulnerable route now returns `403 VULNERABLE_LAB_DISABLED` before any SQL runs. That is a safety
   gate, not a code fix.
6. **Prove the fix.** `npm test` in `server/` and the secure request both matter more than a hidden
   button in the UI.

### Example: SQL injection, end to end

The vulnerable login glues input into the SQL string. The secure login binds it as data:

```sql
-- vulnerable
SELECT ... FROM lab01_users WHERE username = '<input>' AND password_plain = '<input>' LIMIT 5

-- secure
SELECT ... FROM lab01_users WHERE username = ? AND password_plain = ? LIMIT 1
```

Send the username `admin' -- ` with any password to the vulnerable route. The quote closes the
string and `-- ` comments out the password check, so the API logs you in as the admin row and
creates a real session. The secure route returns `401` for the exact same bytes because the payload
is now only a value.

The impact is real inside this lab: with that forged admin session, open `/admin/users` and edit a
real MySQL row. The dashboard then shows the change for that user. The step-by-step cmd walkthrough
with expected output is in
[docs/testing/sql-injection-cmd.txt](docs/testing/sql-injection-cmd.txt).

Status codes worth remembering:

| Response | Meaning |
|---|---|
| `403 VULNERABLE_LAB_DISABLED` | The safety gate blocked the request; no SQL ran |
| `401` | The route ran and rejected the credentials |
| `200` + session | The route ran and matched a row |

---

## Project structure

```text
SecurityLearning/
|-- database/            setup.sql, reset.sql, start/stop scripts, lab DB notes
|-- docs/                architecture, safety model, glossary, lab and cmd walkthroughs
|-- server/              Express API (all security logic)
|   |-- src/config/      environment and lab registry
|   |-- src/db/          MySQL pool
|   |-- src/middleware/  loopback guard, vulnerable guard, session, errors
|   |-- src/routes/app/  real features: auth, me, profile, admin
|   |-- src/routes/labs/ vulnerable + secure lab endpoints (01, 02, 06)
|   |-- src/services/    in-memory session store
|   `-- tests/           API, auth, account-management, and IDOR tests
|-- web/                 Next.js 16 App Router UI
|   |-- app/             login, dashboard, profile, admin, labs, learn pages
|   |-- components/      forms, tables, studio views, layout
|   |-- content/         lab prose and six-mode studio content
|   `-- lib/             API clients, progress, session cookie helpers
`-- labs/                optional native demonstration material
```

## API overview

The UI reaches app routes through the Next.js `/app-api/*` proxy. From the command line, call the
API directly on `127.0.0.1:4000`. `{mode}` is `vulnerable` or `secure`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | API and database status |
| GET | `/api/meta` | Environment, limits, vulnerable-flag state |
| GET | `/api/labs` | Lab registry |
| POST | `/api/app/auth/{mode}/login` | Real sign-in; vulnerable SQL vs prepared statement |
| GET | `/api/app/auth/session` | Current session state |
| POST | `/api/app/auth/logout` | Destroy the server-side session |
| GET | `/api/app/me` | Signed-in account row from MySQL |
| GET | `/api/app/profile` | Own profile, selected by the session user id |
| POST | `/api/app/profile/update` | Update your own display name |
| GET | `/api/app/admin/users` | Admin-only account list; passwords never selected |
| POST | `/api/app/admin/users/:id/update` | Admin-only edit; role re-read from MySQL |
| POST | `/api/labs/01-sqli/{mode}/login` | Lab 01: string-built SQL vs placeholders |
| POST | `/api/labs/02-input-validation/{mode}/register` | Lab 02: no validation vs strict validation |
| POST | `/api/labs/06-authorization/{mode}/profiles/:id` | Lab 06: read any profile vs ownership check |
| POST | `/api/labs/06-authorization/{mode}/profiles/:id/update` | Lab 06: update any profile vs ownership check |
| GET | `/api/progress` | Completion summary from MySQL |
| POST | `/api/progress/:labId/complete` | Record an assessment completion |
| POST | `/api/progress/reset` | Clear progress rows only |

Every error is JSON: `{ "ok": false, "error": { "code", "message", "details?" } }`.

---

## Security design of the lab itself

- **Loopback only.** The API rejects non-loopback requests and binds to `127.0.0.1`. The Next dev
  server is also bound to loopback.
- **Vulnerable routes are off by default.** `ALLOW_VULNERABLE_LABS=false` makes every vulnerable
  route return `403` from a guard placed before the handler.
- **Dummy data only.** Accounts, profiles, comments, uploads, and notes are seeded demo values.
  `database/reset.sql` restores them.
- **No password exposure.** Account APIs never select password columns.
- **Least privilege.** The app connects as `lab_app`, which cannot change the schema.
- **Session safety.** Sessions are random, HttpOnly, SameSite=Lax, expire after 30 minutes, and die
  when the API restarts (they live in process memory).
- **Safe file and script handling.** Uploads, when implemented, stay outside public directories and
  are never executed; XSS lessons use harmless `alert()` payloads only; no shellcode, no privilege
  escalation, no external scanning.
- **The server guard is the control.** Hiding a button is never presented as a fix.

Read the full model in [docs/01-safety-model.md](docs/01-safety-model.md).

## Tests and verification

From `server/`, with the lab database running:

```bat
npm test
```

Current verified state (2026-12-13): **50 tests, 50 pass**, including live database-backed tests
for SQL-injection sign-in, self-service and admin account editing, and Lab 06 IDOR read/write.

From `web/`:

```bat
npm run lint
npm run build
```

Both pass. An optional headless-Chrome check for the sign-in and dashboard flow lives at
`web/scripts/audit-playground.mjs` and needs both servers running.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `503 DATABASE_UNAVAILABLE` | The lab MySQL on port 3307 is stopped. Run `database\start-lab-db.cmd`. |
| Vulnerable route still returns `403` after editing `.env` | The API was started before the edit. Restart it; `.env` is read once per process. |
| Login works, then `/dashboard` redirects to `/login` | The session expired (30 minutes) or the API restarted. Sign in again. |
| `EADDRINUSE` on 3000 or 4000 | Another process owns the port. Stop it or change `PORT` / the Next dev port. |
| `ECONNREFUSED 127.0.0.1:4000` | The API is not running, or MySQL is down and the API failed to start. |
| Tests fail on `AUTH_FAILED` or missing rows | The database is not running or was reset with different seed data. Run `database/reset.sql`. |

## Documentation

| File | Contents |
|---|---|
| [docs/00-architecture.md](docs/00-architecture.md) | System design, request flows, API map, frontend structure |
| [docs/01-safety-model.md](docs/01-safety-model.md) | Guards, safe data, file and crypto rules |
| [docs/glossary.md](docs/glossary.md) | English terms with Burmese explanations |
| [docs/labs/01-sql-injection.md](docs/labs/01-sql-injection.md) | The full SQL-injection attack, impact, and fix |
| [docs/testing/sql-injection-cmd.txt](docs/testing/sql-injection-cmd.txt) | Copy-paste cmd and PowerShell walkthrough with expected output |
| [database/README.md](database/README.md) | Isolated database on port 3307, reset, and recovery |

## Roadmap

- Convert Lab 02 (registration) into a real registration feature.
- Build Labs 03, 04, and 07 endpoints and studio content: upload, XSS, encryption.
- Expand Lab 05 into a bounds-check demonstration with an optional native example.
- Keep the test suite live-database based, not mocked.

---

## မြန်မာဘာသာ အကျဉ်းချုပ်

ဒီ project က **ကိုယ့်စက်ပေါ်မှာပဲ** run ပြီး security vulnerability တွေကို လက်တွေ့ လေ့လာတဲ့ lab
ဖြစ်ပါတယ်။ တူတူ feature ကို vulnerable route နဲ့ secure route နှစ်ခု ခွဲထားပြီး တူတူ request ကို
နှစ်ခုလုံးကို ပို့ကြည့်လို့ ရပါတယ်။ ရလဒ်တွေက တကယ့် Express API နဲ့ MySQL ကနေ လာတာပါ၊ mock
မဟုတ်ပါ။

Run လုပ်ရန် အဓိက သုံးဆင့်:

1. `database\start-lab-db.cmd` — 127.0.0.1:3307 ပေါ်က lab MySQL ကို စတင်ပါ
2. `cd server && npm run dev` — API ကို 127.0.0.1:4000 မှာ run ပါ
3. `cd web && npm run dev` — UI ကို http://localhost:3000 မှာ ဖွင့်ပါ

Demo အကောင့်တွေက `alice` / `Password123!`, `bob` / `hunter2`, `admin` / `AdminPass123!` ပါ။
အားလုံး dummy ပါ၊ တကယ့် အကောင့် မဟုတ်ပါ။

Vulnerable lab ကို စမ်းချင်ရင် `server/.env` မှာ `ALLOW_VULNERABLE_LABS=true` ထားပြီး API ကို
**restart** လုပ်ပါ (`.env` ပြောင်းတာကို `node --watch` မသိပါ)။ ပြီးရင်
http://127.0.0.1:4000/api/meta မှာ `"vulnerableEnabled":true` ဖြစ်တာ စစ်ပါ။ စမ်းပြီးတာနဲ့
`false` ပြန်ထားပြီး restart လုပ်ပါ — အဲ့အခါ vulnerable route က 403 ပြန်ပါမယ်။

**ဒီ app ကို network ပေါ် ဘယ်တော့မှ မဖွင့်ပါနဲ့၊ deploy မလုပ်ပါနဲ့။** ရည်ရွယ်ချက်ရှိရှိ
vulnerable လုပ်ထားတဲ့ lab ပါ။

---

## Author

**Kyaw Zay Ya**

- Portfolio: [kyawzayya.vercel.app](https://kyawzayya.vercel.app)

Built as a hands-on teaching aid for learning web application security locally.
