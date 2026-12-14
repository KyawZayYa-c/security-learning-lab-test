# 00 — Architecture and Folder Structure

**Project:** Cybersecurity Vulnerability Training Lab
**Phase:** 1 of 8 — architecture and folder structure
**Date:** 2026-12-10
**Language policy:** English is the canonical technical language. Burmese words in parentheses are
short glosses to help you connect the term to its meaning. They are not a full translation.

---

## 1. What we are building

A local training dashboard with seven security labs. Every lab demonstrates the same feature twice:

- **Vulnerable Mode** — an intentionally insecure implementation, clearly labelled, reachable only
  from your own machine and only when you explicitly enable it.
- **Secure Mode** — the corrected implementation, using the standard defence.

For each lab you get an explanation, a request/response view, a hands-on test panel, the vulnerable
and secure code, a fix checklist, and a knowledge check. Progress is stored in MySQL.

The goal is understanding, not a large product: small files, few dependencies, no hidden magic.
The app is deliberately boring in architecture so the security lessons stay in focus.

---

## 2. Environment verified before designing

| Check | Result | Consequence for the design |
|---|---|---|
| Node.js | v24.16.0 | Native `fetch`, `node --watch`, `node --test`, and `node:crypto` are available; no build tooling needed for the API |
| npm | 11.13.0, registry reachable | Next.js and Express can be installed locally |
| MySQL | MySQL 8.0.44, service `MYSQL80` running on port 3306 | One dedicated schema `security_lab`; `mysql2` driver |
| MySQL client | `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe` | Setup scripts can be run without installing anything else |
| Ports 3000 / 4000 | Free | Next.js on 3000, Express on 4000 |
| C compiler | Not found (`gcc`, `clang`, `cl`, `tcc` absent) | Lab 05's interactive path is a **JS memory simulation**; C source is provided for optional later compilation. We will not pretend JS has native buffer overflows |
| Existing code | Folder was empty | Greenfield; no legacy structure to preserve |

---

## 3. Big picture

```
┌──────────────────────────────┐        REST / JSON        ┌──────────────────────────────┐
│  Next.js frontend (:3000)    │  ──────────────────────▶  │  Express API (:4000)         │
│  localhost only              │  ◀──────────────────────  │  127.0.0.1 only              │
│                              │                           │                              │
│  • dashboard + progress      │                           │  • all security logic        │
│  • lab pages (10 sections)   │                           │  • vulnerable + secure routes│
│  • mode toggle               │                           │  • validation, authz, files  │
│  • test panels (fetch)       │                           │  • teaching metadata         │
└──────────────────────────────┘                           └──────────────┬───────────────┘
                                                                          │ mysql2 pool
                                                                          ▼
                                                           ┌──────────────────────────────┐
                                                           │  MySQL 8 :3306               │
                                                           │  database: security_lab      │
                                                           │  per-lab prefixed tables     │
                                                           └──────────────────────────────┘
```

Trust boundary (ယုံကြည်မှု နယ်နိမိတ်): the browser is **not** trusted. Anything a user types can be
hostile, and any check that happens only in the browser can be bypassed with DevTools or `curl`.
Therefore every validation, authorization check, and query decision lives in Express. The frontend
is a teaching surface and a convenient client, never a security control.

---

## 4. Why two applications instead of one

Next.js can run server code, and Next.js API routes could host the labs. We deliberately do not.

1. **Realism.** Most web applications you will audit have a browser UI talking to a separate API.
   CORS, cookies, preflight requests, and "frontend validation is not security" only make sense when
   the browser and the API are genuinely separate origins.
2. **Clear labels.** Every insecure endpoint starts with `/api/labs/<lab>/vulnerable/…`. Keeping
   them in one Express app makes the vulnerable surface easy to see, guard, and disable.
3. **Isolation.** The SQL injection lab needs to display the exact SQL string that ran. That debug
   information belongs on the API, not mixed into React server components.
4. **Teaching value.** You will practise reading a `fetch` call, a request body, a status code, and a
   JSON response — the same skills used when testing real APIs.

Frontend (frontend = ရှေ့ပိုင်း UI): Next.js App Router, JavaScript, plain CSS.
Backend (backend = နောက်ခံ API): Express, JavaScript, `mysql2`.

---

## 5. Planned folder structure

Labels show the phase that fills each area. Phase 1 creates the empty folders and documents only.

```
SecurityLearning/
├── README.md                          # overview, status, quick start
├── .gitignore
├── docs/
│   ├── 00-architecture.md             # this document
│   ├── 01-safety-model.md             # safety controls and why
│   ├── glossary.md                    # English ↔ Burmese terminology
│   ├── labs/                          # lab01-sqli.md … lab07-encryption.md (Phases 4–7)
│   └── testing/                       # manual test cases + results (Phase 8)
│
├── database/                          # Phase 2 (implemented)
│   ├── README.md                      # step-by-step manual run instructions
│   ├── setup.sql                      # schema + tables + seeds + least-privilege lab_app (idempotent)
│   └── reset.sql                      # clear experiment rows + restore seeds; never drops the schema
│
├── server/                            # Express API, Phase 2 onwards
│   ├── package.json
│   ├── .env                           # local values (gitignored)
│   ├── .env.example                   # documented variables, no real secrets
│   ├── tests/                         # node:test + supertest (guard, meta, CORS, health)
│   └── src/
│       ├── index.js                   # binds 127.0.0.1, refuses production, starts app
│       ├── app.js                     # middleware order, CORS, routes, error handler
│       ├── config/
│       │   ├── env.js                 # reads/validates environment variables
│       │   └── labs.js                # single lab registry (id, slug, title, category, modes)
│       ├── db/
│       │   └── pool.js                # mysql2 pool + checkDatabase (multipleStatements:false)
│       ├── middleware/
│       │   ├── localOnly.js           # loopback/Host checks + vulnerable-lab guard
│       │   ├── rateLimit.js           # 30/min limit for vulnerable routes
│       │   ├── validate.js            # tiny reusable validators (labs 02, 06, 07 — later)
│       │   ├── upload.js              # multer config (memory storage, 512 KB limit — later)
│       │   ├── requestLog.js          # console log: method, path, status, duration
│       │   └── errorHandler.js        # JSON error envelope, no stack traces to the browser
│       ├── utils/
│       │   ├── errors.js              # HttpError with stable code + safe message
│       │   └── asyncHandler.js        # forwards rejected promises to the error handler
│       ├── routes/
│       │   ├── meta.routes.js         # GET /api/health, /api/meta, /api/labs
│       │   ├── progress.routes.js     # GET/POST progress
│       │   ├── app/                   # the real playground application (Lab 01 sign-in)
│       │   │   ├── auth/
│       │   │   │   ├── vulnerable.routes.js  # concatenated SQL login (guarded)
│       │   │   │   ├── secure.routes.js      # prepared-statement login
│       │   │   │   └── session.routes.js     # GET session, POST logout
│       │   │   └── me.routes.js       # GET /api/app/me through the session cookie
│       │   └── labs/
│       │       ├── index.js           # mounts all lab routers
│       │       ├── 01-sqli/
│       │       │   ├── vulnerable.routes.js
│       │       │   ├── secure.routes.js
│       │       │   └── service.js      # query building, deliberately split by mode
│       │       ├── 02-input-validation/   (vulnerable.routes.js, secure.routes.js, validation.js)
│       │       ├── 03-file-upload/        (vulnerable.routes.js, secure.routes.js, fileChecks.js)
│       │       ├── 04-xss/                (vulnerable.routes.js, secure.routes.js)
│       │       ├── 05-buffer-overflow/    (simulate.routes.js — JS simulation only)
│       │       ├── 06-authorization/      (vulnerable.routes.js, secure.routes.js, service.js, validation.js)
│       │       └── 07-encryption/         (vulnerable.routes.js, secure.routes.js, crypto.js)
│       ├── services/                  # added in later phases
│       │   ├── sessionStore.js        # real in-memory playground sessions (cookie IDs)
│       │   └── files.js               # safe filenames, magic-byte checks, storage paths
│       └── storage/
│           └── uploads/               # uploaded files; outside any public/static directory
│
├── web/                               # Next.js 16 App Router (Phase 4 implemented)
│   ├── package.json                   # dev/build/start bound to 127.0.0.1
│   ├── next.config.mjs                # CSP + security headers
│   ├── .env.local.example             # NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000
│   ├── app/
│   │   ├── layout.js                  # shell, sidebar, topbar status pills, footer
│   │   ├── page.js                    # dashboard: stats, categories, lab cards, reset
│   │   ├── login/page.js              # real sign-in feature (Lab 01 target)
│   │   ├── dashboard/page.js          # session-protected account page (reads MySQL)
│   │   ├── globals.css                # design tokens, layout, components, responsive
│   │   ├── labs/[slug]/page.js        # one data-driven page for all labs
│   │   ├── learn/cors/page.js         # CORS teaching page
│   │   ├── learn/mysql/page.js        # MySQL / prepared statements teaching page
│   │   ├── learn/glossary/page.js     # bilingual terminology
│   │   └── not-found.js
│   ├── components/
│   │   ├── playground/                # LoginForm, LogoutButton (real sign-in UI)
│   │   ├── dashboard/                 # ProgressRing, StatCard, LabCard, ResetProgressButton, sync
│   │   ├── lab/                       # Panel (10-section wrapper), ModeToggle
│   │   ├── lab/studio/                # LabStudio + Learn/Practice/Challenge/Fix/Assessment/Instructor
│   │   ├── layout/                    # SidebarNav (active route highlighting)
│   │   └── ui/                        # Badge
│   ├── content/
│   │   ├── labs.js                    # all seven labs: lesson text, flow, expected, fixes
│   │   └── studio/                    # 01-sqli.js, 02-input-validation.js (six-mode data)
│   ├── lib/
│   │   ├── api.js                     # server-side fetch wrapper (base URL, timeout)
│   │   ├── playground.js              # browser calls to /app-api (login, session, me, logout)
│   │   ├── sessionCookie.js           # shared cookie name
│   │   ├── serverApi.js               # server components forward the session cookie
│   │   ├── progress.js                # localStorage record + summary computation
│   │   ├── useLabProgress.js          # client hook (hydrate, subscribe, summarise)
│   │   └── studioJudge.js             # declarative practice judge (all/any conditions)
│   └── scripts/
│       └── audit-playground.mjs       # headless Chrome checks for sign-in/dashboard
│
└── labs/
    └── buffer-overflow-c/             # Lab 05 optional demonstration (Phase 7)
        ├── README.md                  # how to compile manually, safe inputs only
        ├── vulnerable.c
        └── secure.c
```

---

## 6. How a lab works

### 6.1 Two separate route files per lab

```
server/src/routes/labs/01-sqli/
├── vulnerable.routes.js   →  POST /api/labs/01-sqli/vulnerable/login
└── secure.routes.js       →  POST /api/labs/01-sqli/secure/login
```

They are separate files on purpose. Security bugs often happen when "fix" logic is bolted onto the
old branch with `if (safe) … else …`. Separate files make the difference visible, testable, and
impossible to enable by accident. They may share read-only helpers (e.g. fetching demo users), but
never the insecure query construction.

### 6.2 URL convention

```
/api/labs/<number>-<slug>/<mode>/<action>
                       │        │
                       │        └── "vulnerable" or "secure"
                       └── 01-sqli, 02-input-validation, …

Example: POST /api/labs/01-sqli/vulnerable/login
```

The mode is part of the path, not a boolean in the body. That means:
- the server can choose behaviour before parsing user input;
- logs and tests name the mode explicitly;
- a secure endpoint cannot silently call vulnerable code.

### 6.3 Guard chain for vulnerable routes

Request → `localOnly` → `vulnerableGuard` → route handler
1. **Loopback check:** `req.socket.remoteAddress` must be `127.0.0.1`, `::1`, or `::ffff:127.0.0.1`.
2. **Host header check:** the `Host` must be `127.0.0.1` or `localhost` (port allowed).
3. **Feature flag:** `ALLOW_VULNERABLE_LABS=true` must be set. Default is `false`, so the lab does
   not work until you consciously enable it.
4. **Process check:** the server refuses to start when `NODE_ENV=production`.

If any check fails → `403 { ok:false, error:{ code:'VULNERABLE_LAB_DISABLED' } }` with no vulnerable
code executed. `GET /api/meta` tells the frontend whether vulnerable mode is available so the
ModeToggle can be disabled with an explanation instead of failing mysteriously.

### 6.4 Lab registry

`server/src/config/labs.js` is the server-side source of truth for lab identity:

```js
{ id: '01-sqli', number: 1, slug: 'sqli', title: 'SQL Injection',
  category: 'Injection', difficulty: 'beginner',
  modes: ['vulnerable', 'secure'] }
```

`GET /api/labs` returns this list plus the vulnerable-enabled flag. The frontend keeps the long
teaching content in `web/content/labs/*.js`, keyed by the same id. Identity and availability come from
the API; prose and quizzes stay in the frontend as static, reviewable files. No prose is stored in
MySQL, which keeps the database schema focused on the labs.

---

## 7. Request lifecycle examples

### 7.1 Lab 01 — vulnerable login (SQL Injection)

Request:

```http
POST http://127.0.0.1:4000/api/labs/01-sqli/vulnerable/login
Content-Type: application/json

{ "username": "' OR '1'='1' -- ", "password": "anything" }
```

What the vulnerable handler builds (conceptually):

```js
const sql = `SELECT id, username, role FROM lab01_users
             WHERE username = '${username}' AND password = '${password}'`;
const [rows] = await pool.query(sql);          // query(), not execute()
```

The database receives one string. Because the input closed the quote and added a comment marker, the
password condition is never checked:

```sql
SELECT id, username, role FROM lab01_users
WHERE username = '' OR '1'='1' -- ' AND password = 'anything'
```

`-- ` (dash-dash-space) starts a MySQL comment, so everything after it is ignored. If one row comes
back, the dummy login treats it as success. The API returns the rows **and** the executed SQL text so
you can see exactly what happened:

```json
{
  "ok": true,
  "data": { "authenticated": true, "user": { "id": 1, "username": "alice", "role": "student" } },
  "teaching": {
    "mode": "vulnerable",
    "executedQuery": "SELECT id, username, role FROM lab01_users WHERE username = '' OR '1'='1' -- ' AND password = 'anything'",
    "note": "The password check became a comment. A returned row was treated as a successful login."
  }
}
```

### 7.2 Same intent, secure endpoint

```js
const [rows] = await pool.execute(
  'SELECT id, username, role FROM lab01_users WHERE username = ? AND password = ?',
  [username, password]
);
```

`execute()` with `?` placeholders sends the SQL template and the values separately. The driver tells
MySQL "this is the query; these are data". The payload is compared literally as a username and no row
matches:

```json
{
  "ok": true,
  "data": { "authenticated": false, "user": null },
  "teaching": {
    "mode": "secure",
    "queryTemplate": "SELECT id, username, role FROM lab01_users WHERE username = ? AND password = ?",
    "params": ["' OR '1'='1' -- ", "anything"],
    "note": "The payload stayed data. Parameter binding is the fix, not string escaping."
  }
}
```

Lab 01 deliberately uses plaintext dummy passwords so that SQL injection is the only lesson. Hashing
is Lab 07's topic; combining them now would blur which defence stopped which attack.

### 7.3 Failure envelope (all labs)

```json
{ "ok": false, "error": { "code": "VALIDATION_FAILED", "message": "Email format is invalid.", "fields": { "email": "…" } } }
```

Codes are stable so the UI and tests can assert on them. Stack traces stay in the server console.

---

## 8. API map

Meta (always available):

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | process + DB reachability |
| GET | `/api/meta` | environment mode, `vulnerableEnabled`, limits |
| GET | `/api/labs` | lab registry for dashboard/navigation |
| GET | `/api/progress` | completed labs + percentage |
| POST | `/api/progress/:labId/complete` | mark complete after knowledge check |
| POST | `/api/progress/reset` | clear only `lab_progress` (safe reset) |

Lab endpoints (`{mode}` = `vulnerable` | `secure`):

Playground app endpoints (these power the real UI; the browser reaches them through the Next
`/app-api/*` rewrite, which forwards to `http://127.0.0.1:4000/api/app/*`):

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/app/auth/vulnerable/login` | real sign-in, concatenated SQL, guarded by the vulnerable flag |
| POST | `/api/app/auth/secure/login` | real sign-in, prepared statement, generic failure message |
| GET | `/api/app/auth/session` | signed-in or signed-out state |
| POST | `/api/app/auth/logout` | destroy the server-side session and clear the cookie |
| GET | `/api/app/me` | account row from MySQL, requires the session cookie |
| POST | `/api/app/profile/update` | signed-in user edits their own display name (session-owned row) |
| GET | `/api/app/admin/users` | admin-only list of accounts, no password columns |
| POST | `/api/app/admin/users/:id/update` | admin-only edit; role re-read from MySQL, self-role change blocked |

| Lab | Method + path | Demonstrates |
|---|---|---|
| 01 | `POST /api/labs/01-sqli/{mode}/login` | string-built query vs prepared statement |
| 02 | `POST /api/labs/02-input-validation/{mode}/register` | missing vs strict server-side validation |
| 03 | `POST /api/labs/03-file-upload/{mode}/upload` | extension-only vs extension + MIME + magic bytes + size |
| 03 | `GET /api/labs/03-file-upload/{mode}/files`, `…/download/:id` | stored metadata, safe attachment download |
| 04 | `POST|GET /api/labs/04-xss/{mode}/comments` | stored XSS: raw HTML render vs escaped text |
| 04 | `GET /api/labs/04-xss/{mode}/search?q=` | reflected XSS |
| 05 | `POST /api/labs/05-buffer-overflow/simulate` | simulated fixed-size buffer, bounds check on/off |
| 06 | `POST /api/labs/06-authorization/{mode}/profiles/:id` | IDOR read: no ownership check vs `p.user_id = viewer` |
| 06 | `POST /api/labs/06-authorization/{mode}/profiles/:id/update` | IDOR write: update any id vs ownership-checked update |
| 07 | `POST /api/labs/07-encryption/{mode}/accounts` | plaintext vs bcrypt-hashed password storage |
| 07 | `GET /api/labs/07-encryption/{mode}/accounts/:username` | what a leaked row looks like |
| 07 | `POST /api/labs/07-encryption/{mode}/notes`, `…/notes/:id/decrypt` | AES-256-GCM + tamper detection |

Lab 05 has no mode split on the server: the simulation accepts `{ mode: 'vulnerable' | 'secure',
length }` because the difference is a single bounds check inside one function. Lab 06 authenticates
the demo account inside each request (`username` and `password` in the JSON body) so one practise
request proves both authentication and authorization; both modes share that authentication and
differ only in the ownership check, which is the lesson. Lab 07's encryption endpoints use a dummy
key from `.env`; nothing real is stored.

---

## 9. Frontend structure

### 9.1 Pages

| Route | Content |
|---|---|
| `/` | Dashboard: total labs, completed, progress %, categories, per-lab status |
| `/labs/[slug]` | Full lab page; `?mode=vulnerable|secure` keeps the toggle refresh-safe |
| `/learn/cors` | What CORS is, same-origin policy, preflight, credentials, why it is not auth |
| `/learn/mysql` | How Express talks to MySQL, prepared statements, SQL vs NoSQL comparison |
| `/learn/glossary` | Terminology page, readable version of `docs/glossary.md` |

### 9.2 Anatomy of a lab page (all 10 required sections)

| # | Required section | Component / source |
|---|---|---|
| 1 | Vulnerability overview | `OverviewCard` — title, category, difficulty, one-paragraph summary |
| 2 | Technical explanation | `Prose` — beginner-friendly text with Burmese glosses |
| 3 | How it works | `FlowDiagram` — data-flow blocks + optional request/response sample |
| 4 | Vulnerable code example | `CodeExample` — annotated SQL/JS, red "VULNERABLE" badge |
| 5 | Hands-on testing area | `TestPanel` — inputs, payload presets, send button, request preview |
| 6 | Expected testing result | `ResultExpectation` — what you should see in vulnerable vs secure mode |
| 7 | Why it happens | `Callout` + `Prose` — root cause and enabling conditions |
| 8 | Secure code example | `CodeExample` — green "SECURE" badge, diff-style annotations |
| 9 | How to fix it | `FixChecklist` — actionable list |
| 10 | Knowledge check | `KnowledgeCheck` — multiple choice, explanations, completion trigger |

The ModeToggle changes the code examples, expected result, test endpoint, and badges together. Content
files store both mode variants so a lab page needs no mode-specific page files.

### 9.3 Dashboard data flow

```
GET /api/labs      ─┐
GET /api/progress  ─┼─▶ dashboard computes: total, completed, percent, categories, statuses
GET /api/meta      ─┘
```

Completion is recorded server-side in `lab_progress` by `POST /api/progress/:labId/complete`.
The app is single-user, so there is no account system here; the unique row per lab is enough. A
"Reset progress" button calls the safe reset endpoint (it touches only that table).

### 9.4 Phase 4 implementation state

Labs 01–02 render the six-mode studio; Labs 03–07 still render the ten-section reading shell:

- `components/lab/Panel.js` renders any of the ten sections with a number, title, and optional badge.
- `components/lab/ModeToggle.js` links to `?mode=` so the choice survives refresh and can be shared.
- `content/labs.js` holds the bilingual lesson text; the page renders it directly (no markdown or
  `dangerouslySetInnerHTML`, which keeps the teaching surface XSS-safe by construction).
- The API status and vulnerable flag come from `GET /api/meta`; MySQL progress comes from
  `GET /api/progress`. When either fails, the UI says so and never invents a percentage.
- `web/package.json` runs `next dev/start --hostname 127.0.0.1`, so the UI is loopback-only as well.

### 9.5 Interactive studio (spec section 12)

```
LabStudio (client component)
├── useLabProgress(labId, studio, vulnerableEnabled)
│      ├── reads localStorage key seclab.progress.v2 after mount
│      ├── subscribes to the seclab:progress event
│      └── computeLabSummary → five modes, percent, best scores
├── LearnView        numbered steps, terms, diagrams, code, mark complete
├── PracticeView     real request → apiPost → judge → best-of record
├── ChallengeView    choice/short items, hints, best score, explanations after check
├── FixView          diff tabs, highlighted code, line notes, retest callback
├── AssessmentView   MCQ/practical/short, 80% pass, MySQL sync on pass
└── InstructorView   notes, scenarios, mistakes, teach-back prompts
```

Design decisions:

- **Content is data.** Every view reads plain objects from `web/content/studio/*.js`. No HTML is
  injected; prose is rendered as React text nodes.
- **Practice judges are declarative.** An exercise stores `judge.vulnerable` / `judge.secure` trees
  (`all` / `any` with `eq`, `includes`, `truthy`, `lengthGt`). `studioJudge.js` evaluates the actual
  response, so the UI never pretends an exercise passed.
- **Progress is local-first.** Detailed activity lives in the browser so a MySQL outage does not
  block learning. Passing the assessment also posts `{ score }` to
  `POST /api/progress/:labId/complete`; the dashboard merges MySQL rows with local records and
  labels the local-only state honestly.
- **No simulated results.** Practice sends every request to the real API; the API queries the real
  lab database. If either is down, the page says so and shows no result. There is no offline
  simulator and no canned "attack succeeded" message.
- **Answers stay hidden.** Challenge/assessment explanations render only after a committed answer;
  hints reveal one level per click; challenge retries keep the best score.
- **Browser verification.** The studio was exercised in headless Chrome at 320, 390, 768, and
  1280 px: no horizontal overflow, code/JSON blocks scroll internally, tabs expose ARIA roles and
  arrow-key navigation, practice/challenge/assessment completion flows work, and the dashboard
  shows "Completed locally" while MySQL is unavailable.

---

## 10. Database design at a glance

One schema: `security_lab`. One table prefix per lab prevents cross-lab data mixing and makes the
seed file readable. Details, column types, and foreign keys arrive in Phase 2.

| Table | Purpose |
|---|---|
| `lab01_users` | dummy login accounts (plaintext dummy passwords, SQLi teaching only) |
| `lab02_registrations` | records created by the validation lab |
| `lab03_files` | upload metadata: original name, stored name, MIME, size, checks passed |
| `lab04_comments` | stored-XSS comment box content |
| `lab06_users` | demo accounts with roles `admin` and `user` |
| `lab06_profiles` | profile records owned by those users (IDOR targets) |
| `lab07_accounts` | side-by-side plaintext vs bcrypt password storage demo |
| `lab07_secrets` | AES-256-GCM ciphertext + IV + auth tag for dummy notes |
| `lab_progress` | one row per completed lab |

MySQL is chosen because the SQLi lesson needs a real query parser and real prepared statements.
MongoDB cannot teach SQL injection, and using both databases would double the setup for no learning
gain. All application queries run through `mysql2`'s pool with `multipleStatements` left **off**, so
even a successful injection cannot chain a second statement.

Connectivity from Express: one pool, host `127.0.0.1`, user `lab_app`, privileges limited to
`security_lab.*`, `utf8mb4` charset. The setup script is run once by you as the MySQL administrator;
the app never uses the `root` account.

---

## 11. Teaching content model

Each lab content file is plain JavaScript data, not Markdown rendered to HTML:

```js
export const lab01 = {
  id: '01-sqli',
  title: { en: 'SQL Injection', my: 'SQL ထည့်သွင်းတိုက်ခိုက်မှု' },
  category: 'Injection',
  overview: { en: '…', my: '…' },
  sections: [
    { type: 'prose', en: '…', my: '…' },
    { type: 'flow', steps: ['Browser input', 'Express builds a string', 'MySQL parses it'] },
    { type: 'code', language: 'js', badge: 'vulnerable', code: '…', notes: ['…'] }
  ],
  quiz: [ { question: '…', options: ['…'], answer: 1, explanation: '…' } ]
};
```

Benefits:
- React renders text nodes, so **no `dangerouslySetInnerHTML` anywhere** — the training app does not
  itself ship an XSS hole.
- Burmese and English sit side by side in the same object; the UI can show the Burmese gloss in a
  muted style next to the English sentence.
- The quiz is data, so the knowledge check component is written once.

---

## 12. Dependencies (planned, deliberately small)

**Backend:** `express`, `cors`, `dotenv`, `mysql2`, `multer`, `bcryptjs`, `express-rate-limit`,
`helmet`. Dev: `supertest`.

**Frontend:** `next`, `react`, `react-dom` only.

Decisions and rejected alternatives:

| Decision | Reason |
|---|---|
| No TypeScript | Explicit project requirement; plain JS keeps the lab approachable |
| No ORM (Prisma/Sequelize) | An ORM hides the SQL string, which is the entire SQLi lesson |
| No `bcrypt` native module | `bcryptjs` is pure JS: same bcrypt format, no Windows build tools |
| No `argon2` native module | Requires compilation; bcrypt satisfies the lab requirement |
| No Tailwind / component library | One hand-written stylesheet with design tokens keeps the tree readable and avoids config layers |
| No Markdown-to-HTML library | Structured content objects render safely and avoid an injection surface |
| No Redux / React Query | One dashboard fetch and one lab page; `useState`/`useEffect` is enough |
| No Docker | You have a local MySQL install; adding containers hides how the DB connection works |
| No C execution server | Uploaded or submitted code must never be executed by the API |

`node:test` and `supertest` cover secure endpoints and the vulnerable-mode guard. Tests are part of
the deliverable, not an afterthought.

---

## 13. Configuration (planned)

`server/.env` (gitignored; `.env.example` documents every key):

```
HOST=127.0.0.1
PORT=4000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=lab_app
DB_PASSWORD=<set during setup>
DB_NAME=security_lab
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
ALLOW_VULNERABLE_LABS=false
LAB_UPLOAD_MAX_BYTES=524288
LAB_SESSION_TTL_MINUTES=30
LAB07_AES_KEY_HEX=<64 hex chars, generated during setup>
```

`web/.env.local`:

```
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000
```

No credential is hardcoded. The API rejects startup if a required database variable is missing, and
the database user has rights only on `security_lab`.

---

## 14. Safety architecture

The full model is in [01-safety-model.md](01-safety-model.md). Key properties baked into this design:

- API binds to `127.0.0.1`; the frontend runs on `localhost`; nothing listens on a LAN interface.
- Vulnerable routes are off by default and guarded by loopback + Host + flag checks.
- No outbound network calls from the API; no payloads ever leave the machine.
- Uploaded files go to `server/src/storage/uploads/` (not public), are renamed with random names, and
  are downloadable only as attachments. Nothing executes them.
- XSS payloads are limited to a harmless `alert()`; React output escaping is the fix.
- Buffer overflow is simulated in JS; the C files are compiled and run manually by you, if at all.
- All data is dummy data; no real personal information, credentials, or production database.
- Destructive SQL is absent: the reset script re-seeds the lab tables only.

---

## 15. Phases and acceptance checks

| Phase | Deliverable | How we verify it |
|---|---|---|
| 1 | This architecture, safety model, glossary, empty skeleton | Files exist; `web/` absent intentionally; no code installed |
| 2 | Express app, env validation, MySQL pool, `setup.sql`/`reset.sql`, health + meta + progress endpoints, tests | `npm test` green; after you run `setup.sql`, `GET /api/health` reports `database: "up"`; 9 tables and dummy rows visible in Workbench |
| 3 | Next.js dashboard, navigation, lab shell, mode toggle (disabled when off) | Dashboard loads, shows 7 labs, 0% progress; API unreachable state handled |
| 4 | Lab 01 + Lab 02: live endpoints, six-mode interactive studio (Learn, Practice, Challenge, Fix, Assessment, Instructor), local progress | Bypass works only in vulnerable mode; secure login rejects it; validation judge checks real responses; 29 API tests green (9 live auth tests); studio flows exercised in headless Chrome at 320/390/768/1280 px with no horizontal overflow |
| 4b | Real playground sign-in: `/login`, `/dashboard`, server-side sessions, same-origin `/app-api` proxy | Live MySQL: secure login 200, injection 401, vulnerable injection 200 as admin with a real session; 17/17 browser checks at 320/390/768/1280 px |
| 5 | Lab 03 + Lab 04 | Extension-only upload bypass shown; secure upload rejects; XSS payload runs only raw |
| 6 | Lab 06 + Lab 07 | IDOR reproduces and is blocked; plaintext vs hash visible; AES tamper detection works |
| 7 | Lab 05 simulation + C sources + diagram | Simulation demonstrates overflow vs bounds check; no native execution |
| 8 | Automated tests, testing guide, security review | All tests green; every test case has expected/actual/lesson; review checklist signed off |

Each phase ends with: what was implemented, how it works, file tree, run/test commands, and a stop for
your confirmation. No phase starts early.

---

## 16. Deliberate non-goals

- No deployment, no public URL, no HTTPS termination inside this project (HTTPS is taught, not hosted).
- No real authentication provider, OAuth, or user registration for the dashboard.
- No scanning of external hosts, no fuzzing tools, no payload delivery to third parties.
- No shellcode, privilege escalation, or exploit payloads in Lab 05.
- No destructive database operations; no DROP/TRUNCATE of the schema from application code.
- No production use. If this code ever needs to be exposed, the vulnerable lab routers must be deleted,
  not merely flagged off.

---

## 17. Phase status and open input

Resolved:

1. **Architecture approved** (2026-12-10): ports 3000/4000, separate Express API, per-lab table
   prefixes, `web/` added in Phase 3.
2. **Database scripts written and run manually.** `database/setup.sql` is self-contained and
   idempotent; `database/README.md` documents the three-step run. The application password is a
   placeholder in `setup.sql` until the learner replaces it.
3. **Phase 2 code verified.** The Express API test suite is green (29 tests as of the sign-in
   increment); loopback guard, Host check, CORS allowlist, 404 JSON, and health/meta/labs routes
   were exercised live.
4. **Phase 3 UI complete.** Dashboard, sidebar navigation, seven lab shells with the required ten
   sections, mode toggle, three learning pages, 404 page, responsive CSS, and CSP headers.
   `npm run lint` and `npm run build` pass; dashboard/lab pages were checked at 1440 px and 390 px
   with no horizontal overflow.
5. **Phase 4 complete (2026-12-10).** Labs 01 and 02 have working vulnerable/secure endpoints,
   declarative practice judges, challenge and assessment scoring, fix comparison, instructor notes,
   local-first progress. `npm run lint` and `npm run build` pass; the studio was driven end to end
   in headless Chrome at 320/390/768/1280 px.
6. **Isolated database provisioned (2026-12-10).** A private MySQL 8.0.44 instance runs on
   `127.0.0.1:3307` (data in `database/.labdb/`, generated `lab_app` password only in
   `server/.env`). `MYSQL80` on 3306 is untouched. Health reports `database: "up"`.
7. **Real sign-in increment complete (2026-12-10).** Lab 01 now lives in the app: `/login` calls
   `/app-api/auth/{vulnerable|secure}/login`, MySQL-backed sessions, `/dashboard` reads `/me`.
   `npm test` passes 29 tests (9 of them live auth tests), 17/17 browser checks pass, and the
   injection was verified live: `admin' -- ` returns the admin row and a working session.
