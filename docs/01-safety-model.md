# 01 — Safety Model

**Purpose:** make the boundaries of this training lab explicit, so "intentionally vulnerable" never
becomes "accidentally exposed". This document is part of Phase 1 and is referenced by every later
phase.

Safety (လုံခြုံရေး) here means four separate things:

1. **Network safety** — the server is impossible to reach from another machine.
2. **Data safety** — only fake data; nothing destructive; no production database.
3. **File safety** — uploads cannot execute, cannot be served as active content, cannot overwrite app files.
4. **Lesson safety** — attacks are contained to harmless demonstrations (an `alert()`, a dummy bypass),
   with no payloads that would matter outside this app.

---

## 1. Threat model

| Asset | Risk if handled carelessly | Control |
|---|---|---|
| Your laptop / other local services | A vulnerable endpoint reachable by another device on the Wi-Fi | Bind Express to `127.0.0.1` only; loopback guard on vulnerable routes |
| Real personal data | Accidentally seeding real names, emails, passwords | Seed file contains only obviously fictional `example.com` data |
| Your MySQL installation | A lab endpoint damaging other schemas | Dedicated schema + least-privilege `lab_app` user + no destructive SQL |
| Uploaded files | Web shell / script execution | Files stored outside public dirs, never executed, downloaded as attachments |
| Browser session | Scripts escaping the lab origin | React escaping, CSP headers, `alert()`-only payloads, local-only API |
| The learner | Copying vulnerable patterns into real code | Every vulnerable file/section labelled, docs explain the fix, final review phase |

A lab that is off is still attack surface if its code is reachable. Therefore the guard is not just a
checkbox in the UI: it is enforced in the API middleware before any handler runs.

---

## 2. Network safety

### 2.1 Binding

- Express: `app.listen(PORT, '127.0.0.1')`. Listening on `0.0.0.0` is forbidden in this project.
- Next.js: started normally at `localhost:3000`; it is a UI only and holds no vulnerable logic.
- MySQL: remains on your existing local installation. The app connects to `127.0.0.1:3306`. The
  current service listens on all interfaces because of your MySQL configuration; do not open port 3306
  in the firewall, and do not expose it. We will not change your MySQL server settings.

### 2.2 Vulnerable-mode guard (in order)

Every `/vulnerable/` route passes through the same middleware chain:

1. **Process check** — refuse to start when `NODE_ENV=production`.
2. **Loopback check** — remote address must be `127.0.0.1`, `::1`, or `::ffff:127.0.0.1`.
3. **Host check** — the `Host` header must start with `127.0.0.1` or `localhost`.
4. **Feature flag** — `ALLOW_VULNERABLE_LABS=true`. Default in `.env.example` is `false`.
5. **Rate limit** — a small per-IP limit (e.g. 30 requests/minute) so a loop cannot hammer the lab
   or lock up MySQL.

Failure returns a generic `403` and the handler never executes. `GET /api/meta` reports
`vulnerableEnabled` so the UI can explain the state instead of showing a broken button.

### 2.3 Outbound traffic

The API makes no outbound HTTP requests. No lab sends payloads to third-party services, no target URLs
are accepted as input, and no external scanning is possible by design. The only network peers are the
local browser and the local MySQL server.

---

## 3. Data safety

- **Dummy data only.** Usernames like `alice`, `bob`, passwords like `Password123!`, emails at
  `example.com`, phone numbers in reserved ranges. No real names, addresses, or credentials.
- **Dedicated schema.** `security_lab` is created by `database/setup.sql`. The app user `lab_app` has
  privileges only on that schema.
- **No destructive SQL.** Application code only uses `SELECT`, `INSERT`, `UPDATE`, `DELETE` against
  lab tables. There is no `DROP DATABASE`, `TRUNCATE`, or schema-altering statement in Express.
- **Safe reset.** `POST /api/progress/reset` deletes rows only from `lab_progress`. Re-seeding is done
  by you with `database/reset.sql`, which re-creates lab rows and never drops the schema.
- **Single statement only.** `mysql2` pool is created with `multipleStatements: false`. Even the
  vulnerable SQLi lab cannot chain `; DROP …`. This is defence in depth: the lesson still works, the
  blast radius stays tiny.
- **No real secrets.** The AES key in Lab 07 encrypts a dummy note. It lives in `.env` (gitignored) and
  is clearly marked as a lab key. It must never be reused for anything real.

---

## 4. File upload safety (Lab 03)

Rules for both modes unless the lab deliberately shows the absence of a rule:

| Rule | Implementation |
|---|---|
| Size limit | 512 KB (`LAB_UPLOAD_MAX_BYTES`), enforced by multer before the handler |
| Memory storage | multer receives the bytes in memory; we decide whether to persist them |
| Extension allow-list (secure) | `.png`, `.jpg`, `.jpeg`, `.pdf`, `.txt` |
| MIME check (secure) | request-declared MIME must match the allow-list, but is never trusted alone |
| Magic-byte check (secure) | verify file signature (PNG/JPEG/PDF header bytes) against the extension |
| Random filename | `crypto.randomUUID()` + fixed extension; the original name is stored as metadata only |
| Storage location | `server/src/storage/uploads/`, outside any public/static directory |
| Download | `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`; never inline HTML/SVG |
| Execution | none. No `child_process`, no `exec`, no server-side rendering of uploaded content |

The vulnerable mode demonstrates the **absence** of extension/MIME/content checks and shows the stored
metadata (for example an `.html` file accepted as an image). It still does not serve that file as
active content and still does not execute it. You observe the validation gap, not a working web shell.

Files uploaded during experiments can be removed with a dedicated cleanup endpoint or by deleting the
storage folder contents; no uploaded file can overwrite application source because filenames are
random and the directory is fixed.

---

## 5. XSS safety (Lab 04)

- Payloads used in the guide are limited to `alert('XSS')` or a simple text injection. No cookie
  theft, no external `fetch`, no keylogging.
- Vulnerable mode renders comment text as raw HTML so the browser executes the harmless payload; that
  is the demonstration. The data comes only from your local input.
- Secure mode renders the same text as a React text node (escaped) and strips nothing silently — you
  see the literal payload, which proves escaping happened.
- The frontend sets security headers including a Content-Security-Policy. The CSP discussion explains
  why `'unsafe-inline'` weakens it and how nonces work in production. CSP is taught as an extra layer,
  not as the primary fix.
- `dangerouslySetInnerHTML` appears exactly once, inside the clearly labelled vulnerable component,
  and nowhere else.

---

## 6. Buffer overflow safety (Lab 05)

- JavaScript does not expose native memory. The interactive demo uses a `Uint8Array` of fixed length
  and a simulated adjacent region; corruption is faked and labelled as a simulation (သရုပ်ဖော်မှု).
- The C files (`vulnerable.c`, `secure.c`) are **not** executed by the API. You compile and run them
  manually if you install a compiler, with harmless inputs such as 8, 16, and 32 characters.
- No shellcode, no return-address overwriting, no privilege escalation, no instructions for
  compromising the machine. The lesson stops at "writes past the end corrupt neighbouring data;
  bounds checks prevent it", plus concepts (stack canary, ASLR, memory-safe languages).
- Nothing in the lab accepts or compiles user-supplied code.

---

## 7. Authorization safety (Lab 06)

- Demo accounts are dummy (`alice`, `bob`, `carol`, `admin`) in the `lab06_users` table. The lab
  authenticates the demo account inside each request from `username`/`password` in the JSON body,
  so a single request proves both authentication and authorization.
- That demo authentication is separate from the dashboard session. The dashboard's real session
  already exists, so the lab does not issue a second token, and no token is stored in the browser.
- The vulnerable endpoints ignore ownership on purpose; the secure endpoints load the profile with
  `WHERE p.id = ? AND p.user_id = ?`, so another user's id returns 403 `OWNERSHIP_REQUIRED` and the
  UPDATE never runs. Hiding buttons in the UI is presented as a usability choice, never as a control.
- Because the API is loopback-only and the accounts are dummy, a forged admin session has no real
  consequence. Password columns are never returned by any endpoint.

---

## 8. Cryptography safety (Lab 07)

- Passwords: `bcryptjs`, cost factor 12, per-user salt. Plaintext values are stored only in the
  vulnerable demo column for comparison, and are clearly labelled.
- Data at rest: AES-256-GCM with a random 12-byte IV per message and the auth tag stored beside the
  ciphertext. Tampering with ciphertext must fail decryption; that is the demonstration.
- Key: 32 random bytes, hex-encoded, generated during setup and stored in `server/.env` only. `.env`
  is gitignored; `.env.example` contains a placeholder.
- No real personal data is encrypted or displayed. The "leaked database" view is dummy data.

---

## 9. Secret handling

- `.env` and `.env.local` are gitignored. `.env.example` documents keys with fake values.
- No credentials in source code, seed files, docs, or screenshots.
- The MySQL `root` account is never used by the application. Setup is a one-time administrative step
  performed by you.
- If a real secret is ever pasted into this project by mistake, rotate it; do not treat deletion of the
  file as sufficient.

---

## 10. Rules for the learner

Do:

- Run both servers locally and keep the API on `127.0.0.1`.
- Use the provided payload presets or equally harmless inputs.
- Read the "why it happens" and "how to fix it" sections before moving on.
- Keep vulnerable mode off when you are not actively experimenting.

Do not:

- Change the bind address to `0.0.0.0`, port-forward, or use a tunnel (ngrok, Cloudflare Tunnel, etc.).
- Put real data, real credentials, or a production database connection in `.env`.
- Reuse any code from the `vulnerable` branches in another project.
- Add features that execute uploads, run shell commands, or send requests to external hosts.
- Deploy this repository. The safe deployment story is: do not deploy it.

If you suspect exposure: stop both dev servers, check `netstat -ano | findstr :4000`, and review your
firewall/router rules. Because the API binds to loopback, a remote device should never have been able
to connect in the first place.

---

## 11. Controls checklist (used again in Phase 8)

| # | Control | Phase introduced | Verification |
|---|---|---|---|
| 1 | `127.0.0.1` bind + production refusal | 2 | start server, check `netstat`; `NODE_ENV=production npm start` must exit |
| 2 | Vulnerable flag off by default | 2 | `/vulnerable/` returns 403 with flag unset |
| 3 | Loopback + Host guard | 2 | spoofed `Host` header is rejected |
| 4 | Least-privilege DB user | 2 | `lab_app` cannot read another schema |
| 5 | `multipleStatements: false` | 2 | injection cannot execute a second statement |
| 6 | CORS allow-list | 2 | request from `http://evil.localhost` is blocked |
| 7 | Body size + rate limits | 2 | oversized JSON rejected; burst gets 429 |
| 8 | Validation on the server | 4 | bypass UI, send bad body with `curl`, still rejected |
| 9 | Upload checks + non-public storage | 5 | `.html`/wrong-MIME files rejected in secure mode; files not reachable by URL |
| 10 | React escaping / single raw sink | 5 | secure comment shows literal payload; only one `dangerouslySetInnerHTML` |
| 11 | Ownership + role checks server-side | 6 | token from user A cannot read B's profile or admin list |
| 12 | bcrypt + AES-GCM + key hygiene | 6 | DB shows hashes/ciphertext; tampered ciphertext fails |
| 13 | Simulation-only overflow | 7 | no native execution path; source files contain no exploit payloads |
| 14 | Safety review documented | 8 | checklist with results and residual risks |
