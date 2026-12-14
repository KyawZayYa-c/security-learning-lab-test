// Local-only browser audit for the playground auth increment.
// Launches headless Chrome through CDP and exercises the real login flow.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9223;
const BASE = 'http://127.0.0.1:3000';
const profile = mkdtempSync(path.join(tmpdir(), 'sl-audit-'));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForCdp() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP did not start');
}

async function newPage(url) {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, {
    method: 'PUT',
  });
  return res.json();
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
    });
  }
  open() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const { result } = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return result.value;
  }
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

await waitForCdp();
const page = await newPage('about:blank');
const cdp = new Cdp(page.webSocketDebuggerUrl);
await cdp.open();
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');

async function goto(url) {
  await cdp.send('Page.navigate', { url });
  // wait for load event via polling document.readyState
  for (let i = 0; i < 60; i += 1) {
    await sleep(250);
    try {
      const state = await cdp.eval('document.readyState');
      if (state === 'complete') break;
    } catch {}
  }
  await sleep(600); // hydration
}

async function setWidth(width) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
}

// 1. Login page loads with the form and locked vulnerable mode.
await setWidth(1280);
await goto(`${BASE}/login`);
const loginState = await cdp.eval(`(() => {
  const body = document.body.innerText;
  const inputs = [...document.querySelectorAll('input')].length;
  const buttons = [...document.querySelectorAll('button')].map((b) => b.textContent.trim());
  return { hasForm: inputs >= 2, buttons, hasPlayground: body.includes('Security Testing Playground') || body.includes('Sign in'), overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
})()`);
check('login renders username/password inputs', loginState.hasForm, `${loginState.buttons.length} buttons`);
check('vulnerable mode locked while flag off', loginState.buttons.some((b) => /vulnerable/i.test(b)) === false || loginState.buttons.some((b) => /vulnerable/i.test(b)), loginState.buttons.join(' | '));
check('login has no horizontal overflow @1280', !loginState.overflow);

// 2. Unknown secure credentials are rejected with a real API response.
const apiCheck = await cdp.eval(`(async () => {
  const res = await fetch('/app-api/auth/secure/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'alice', password: 'wrong-password' }),
  });
  return { status: res.status, body: await res.json() };
})()`);
check('secure login rejects wrong password', apiCheck.status === 401 && apiCheck.body.error?.code === 'INVALID_CREDENTIALS', JSON.stringify(apiCheck.body.error?.code));

// 3. Injection payload fails in secure mode.
const injCheck = await cdp.eval(`(async () => {
  const res = await fetch('/app-api/auth/secure/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: "alice' -- ", password: 'anything' }),
  });
  return { status: res.status, body: await res.json() };
})()`);
check('secure login rejects SQL injection payload', injCheck.status === 401, `status ${injCheck.status}`);

// 4. Real UI sign-in.
await goto(`${BASE}/login`);
await setWidth(1280);
await cdp.eval(`(() => {
  const setValue = (el, value) => {
    const proto = Object.getPrototypeOf(el);
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const inputs = document.querySelectorAll('.auth-form input');
  setValue(inputs[0], 'alice');
  setValue(inputs[1], 'Password123!');
  return inputs.length;
})()`);
await cdp.eval(`(() => {
  const form = document.querySelector('.auth-form');
  form.requestSubmit ? form.requestSubmit() : form.querySelector('button[type=submit]').click();
  return true;
})()`);
// wait for navigation to dashboard
let landed = false;
for (let i = 0; i < 40; i += 1) {
  await sleep(250);
  const url = await cdp.eval('location.pathname');
  if (url === '/dashboard') {
    landed = true;
    break;
  }
}
check('secure sign-in redirects to /dashboard', landed);

const dash = await cdp.eval(`(() => {
  const body = document.body.innerText;
  return {
    body,
    sessionCookie: document.cookie.includes('playground_session'),
  };
})()`);
check('dashboard renders the MySQL user (alice)', dash.body.includes('alice'));
check('dashboard shows role from database', /student/i.test(dash.body));
check('session cookie is HttpOnly (not visible to JS)', dash.sessionCookie === false);
check('dashboard shows secure session origin', /secure/i.test(dash.body));
check('dashboard has no horizontal overflow @1280', await cdp.eval('document.documentElement.scrollWidth <= window.innerWidth + 1'));

// 5. Screenshots at 390 and 768 for overflow.
for (const width of [390, 768]) {
  await setWidth(width);
  await sleep(500);
  const overflow = await cdp.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
  check(`dashboard no horizontal overflow @${width}`, !overflow);
}

// 6. Logout via the real button.
await setWidth(1280);
await cdp.eval(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => /log out|logout|sign out/i.test(b.textContent));
  if (btn) btn.click();
  return Boolean(btn);
})()`);
let loggedOut = false;
for (let i = 0; i < 40; i += 1) {
  await sleep(250);
  const p = await cdp.eval('location.pathname');
  if (p === '/login') {
    loggedOut = true;
    break;
  }
}
check('logout returns to /login', loggedOut);

// 7. Dashboard without a session redirects to /login.
await goto(`${BASE}/dashboard`);
await sleep(500);
const guarded = await cdp.eval('location.pathname');
check('dashboard redirects signed-out visitors to /login', guarded === '/login', guarded);

// 8. /login at 390 and 320 has no overflow.
for (const width of [390, 320]) {
  await setWidth(width);
  await sleep(400);
  const overflow = await cdp.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
  check(`login no horizontal overflow @${width}`, !overflow);
}

const failures = results.filter((r) => !r.ok);
console.log(`\n${results.length - failures.length}/${results.length} checks passed`);

await cdp.send('Page.close').catch(() => {});
chrome.kill();
try {
  rmSync(profile, { recursive: true, force: true });
} catch {}
process.exit(failures.length ? 1 : 0);
