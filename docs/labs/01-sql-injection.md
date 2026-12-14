# Lab 01 — SQL Injection in the sign-in feature

This is the hands-on walkthrough for the playground's **real login**, not a mock. You will sign in
normally, then bypass authentication with SQL injection against the real MySQL database, inspect the
session it creates, and repeat the same input against the fixed handler.

- **Feature:** Sign in (`/login`)
- **Target route (vulnerable):** `POST /api/app/auth/vulnerable/login`
- **Target route (secure):** `POST /api/app/auth/secure/login`
- **Session-protected page:** `/dashboard` → `GET /api/app/me`
- **Database table:** `lab01_users` (dummy accounts only)

> Local only. The API binds to `127.0.0.1`, refuses non-loopback hosts and origins, and the
> vulnerable route only exists while `ALLOW_VULNERABLE_LABS=true` in `server/.env`.

---

## 1. Files involved

| File | Role |
|---|---|
| `web/app/login/page.js` | Server page: reads `meta`, redirects signed-in users, seeds the account table |
| `web/components/playground/LoginForm.js` | The real form; mode switch, presets, raw response viewer |
| `web/lib/playground.js` | Browser calls to `/app-api/...` |
| `web/next.config.mjs` | `/app-api/*` rewrite to `http://127.0.0.1:4000/api/app/*` |
| `server/src/routes/app/auth/vulnerable.routes.js` | Broken login handler |
| `server/src/routes/app/auth/secure.routes.js` | Fixed login handler |
| `server/src/routes/labs/01-sqli/service.js` | Both query builders and input guard |
| `server/src/services/sessionStore.js` | In-memory sessions keyed by a random 32-byte ID |
| `server/src/utils/cookies.js` | HttpOnly, SameSite=Lax session cookie |
| `server/src/routes/app/me.routes.js` | Reads the account from MySQL through the session |
| `server/tests/app-auth.test.js` | Live database-backed regression tests |

The vulnerable query is built here (`service.js`):

```js
// vulnerable: the input becomes SQL syntax
const sql = `SELECT id, username, role, display_name FROM lab01_users
             WHERE username = '${username}' AND password_plain = '${password}' LIMIT 5`;
return { sql, params: [] };
```

The secure query is built here:

```js
// secure: the input stays data
const sql = `SELECT id, username, role, display_name FROM lab01_users
             WHERE username = ? AND password_plain = ? LIMIT 1`;
return { sql, params: [username, password] };
```

The vulnerable route runs `pool.query(sql)`; the secure route runs `pool.execute(sql, params)`.

---

## 2. Before you start

```bat
database\start-lab-db.cmd
```

Then in `server/.env`:

```env
ALLOW_VULNERABLE_LABS=true
```

Restart the API (`Ctrl+C`, then `npm run dev`). Check:

- `http://127.0.0.1:4000/api/health` → `"database":"up"`
- `http://127.0.0.1:4000/api/meta` → `"vulnerableEnabled":true`

If you skip this, the vulnerable login returns **403 `VULNERABLE_LAB_DISABLED`** and the UI keeps
the Vulnerable button disabled. That guard is the safety control.

Seeded dummy accounts:

| Username | Password | Role |
|---|---|---|
| `alice` | `Password123!` | student |
| `bob` | `hunter2` | student |
| `teacher` | `TeachMe123!` | teacher |
| `admin` | `AdminPass123!` | admin |

---

## 3. Test 1 — normal sign-in (both modes)

Open `http://127.0.0.1:3000/login`.

1. Keep **Secure** selected.
2. Enter `alice` / `Password123!`.
3. Click **Sign in with secure login**.

**Expected:** redirect to `/dashboard`, which shows `alice`, role `student`, the MySQL `created_at`
value, and a session with `via: secure`.

**Actual (verified 2026-12-10):** HTTP 200; `/api/app/me` returns

```json
{"user":{"id":1,"username":"alice","role":"student","displayName":"Alice Aung",
 "createdAt":"2026-12-10 16:03:17"},"session":{"via":"secure"}}
```

Now switch to **Vulnerable** and repeat. The same credentials also succeed — a correct password is
not the bug.

---

## 4. Test 2 — SQL injection in secure mode (should fail)

With **Secure** selected, use the **Admin bypass** preset or type:

```
Username: admin' -- 
Password: anything
```

**Expected:** `401 INVALID_CREDENTIALS`, no `Set-Cookie`, no executed SQL in the response.

**Actual (verified):** 401. The `?` placeholder binds the whole string as a username, so the
database looks for a user literally named `admin' -- ` and finds nothing.

---

## 5. Test 3 — SQL injection in vulnerable mode (succeeds)

Switch to **Vulnerable**, choose **Admin bypass**, submit.

**Expected:** HTTP 200 and a redirect to `/dashboard` as **admin**, without the admin password.

**Actual (verified):**

```json
{"ok":true,
 "data":{"authenticated":true,
         "user":{"id":4,"username":"admin","role":"admin","displayName":"U Admin"},
         "session":{"via":"vulnerable"}},
 "teaching":{"mode":"vulnerable",
   "executedQuery":"SELECT id, username, role, display_name FROM lab01_users WHERE username = 'admin' -- ' AND password_plain = 'anything' LIMIT 5"}}
```

The password condition never runs: `-- ` comments out the rest of the line. The handler treats the
returned row as a successful login and creates a real session. `/dashboard` then loads the admin row
from MySQL through that session.

Other presets:

| Input | Result |
|---|---|
| `alice' -- ` | Logs in as alice |
| `' OR '1'='1' -- ` | Logs in as the first row returned (alice) |
| `admin' -- ` | Logs in as admin |
| Any wrong password without injection | 401, response shows the executed SQL |

Try it from a terminal too (PowerShell/curl), with the API on `127.0.0.1:4000`:

```bash
curl -s -c cookies.txt -H "Content-Type: application/json" \
  -d '{"username":"admin'\'' -- ","password":"anything"}' \
  http://127.0.0.1:4000/api/app/auth/vulnerable/login

curl -s -b cookies.txt http://127.0.0.1:4000/api/app/me
```

---

## 6. What to observe

- **The executed SQL is the evidence.** In the UI, expand **Executed SQL**. Your text appears inside
  the quotes, and the closing quote plus `--` changes the query's meaning.
- **The HTTP status is the second piece of evidence.** 200 + a `playground_session` cookie means a
  real authenticated session, not a message on the page.
- **The session is real.** `/dashboard` re-reads the account from MySQL; it does not reuse the login
  response. If the session were not created, the dashboard would redirect to `/login`.
- **The cookie is HttpOnly.** Run `document.cookie` in DevTools: `playground_session` is absent, so
  JavaScript cannot read it.
- **Secure mode leaks nothing.** It returns the same generic 401 for a wrong password and an
  unknown username, and it does not echo SQL.

---

## 7. The fix

The root cause is that user input is concatenated into SQL text. Filtering quotes is not the fix;
separating code from data is.

```js
// fixed handler
const { sql, params } = buildSecureLoginQuery(username, password); // placeholders
const [rows] = await pool.execute(sql, params);                    // bound values
```

What changed and why:

1. **Placeholders (`?`)** — MySQL parses the statement first; the values are sent separately and can
   never become keywords, quotes, or comments.
2. **One generic failure message** — `Invalid username or password.` prevents username enumeration.
3. **A single-row `LIMIT 1`** — the secure query expects exactly one match.
4. **Input shape checks** — both routes reject non-strings and values over 200 characters before
   touching MySQL (`readLoginInput`).
5. **Session only after a real match** — the secure handler creates a session only for a row returned
   by the bound query.
6. **Vulnerable route is opt-in and loopback-only** — `vulnerableGuard` returns 403 unless
   `ALLOW_VULNERABLE_LABS=true`; the server binds to `127.0.0.1` and rejects foreign `Host` headers.

Real applications should also hash passwords (Lab 07) — this lab stores plaintext dummy passwords on
purpose so the injection lesson stays isolated.

---

## 8. Regression checks

```bash
cd server
npm test
```

`tests/app-auth.test.js` runs against the live lab database and asserts:

- secure login with `alice` / `Password123!` → 200, real session, `/me` returns id 1;
- secure login with `admin' -- ` → 401 and no cookie;
- vulnerable login with `admin' -- ` → 200 as admin, executed SQL contains the payload;
- the forged session is accepted by `/me` (proving real impact);
- logout destroys the server-side session, so replaying the old cookie → 401;
- oversized input → 400 before MySQL.

Current suite: **50 tests, 50 pass** (the count grew as Labs 02, 06 and account management were
added). Browser flow: **17/17 checks** via `node web/scripts/audit-playground.mjs` (needs the UI on
port 3000).

---

## 9. Burmese summary (brief)

- **ပြဿနာ:** အသုံးပြုသူ ရိုက်ထည့်သော စာသားကို SQL စာကြောင်းထဲ တိုက်ရိုက် ပေါင်းထည့်ထားသည်။
- **တိုက်ခိုက်မှု:** `admin' -- ` သည် quote ကို ပိတ်ပြီး ကျန်စာကြောင်းကို comment ဖြစ်စေသည်။ ထို့ကြောင့်
  password စစ်ဆေးမှု မလုပ်တော့ဘဲ admin အဖြစ် ဝင်ရောက်နိုင်သည်။
- **ပြင်ဆင်နည်း:** `?` placeholder ဖြင့် တန်ဖိုးများကို data အဖြစ်သာ ပို့ပါ (`pool.execute`)။
  quote ဖျက်ခြင်းသည် အတုအပြင်ဖြစ်သည်; code နှင့် data ကို သီးခြားခွဲထားခြင်းသာ အမှန်တကယ် ပြင်ဆင်မှုဖြစ်သည်။
- **သတိပြုရန်:** ဤ lab သည် local only ဖြစ်သည်။ Vulnerable mode ကို ပြီးလျှင် ပြန်ပိတ်ပါ။
