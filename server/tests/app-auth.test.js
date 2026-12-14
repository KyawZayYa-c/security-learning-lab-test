// Live auth tests for the playground login feature (Lab 01 target).
//
// This file enables the vulnerable routes in its own test process and talks to
// the real MySQL lab instance: the injection tests must prove real database
// behaviour, not a hardcoded "attack succeeded" message. Start the isolated DB
// first (database/start-lab-db.cmd) or these tests will fail.
process.env.NODE_ENV = 'test';
process.env.ALLOW_VULNERABLE_LABS = 'true';

import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const { default: request } = await import('supertest');
const { app } = await import('../src/app.js');
const { closePool } = await import('../src/db/pool.js');

after(async () => {
  await closePool().catch(() => {});
});

function sessionCookieFrom(res) {
  const header = res.headers['set-cookie'];
  assert.ok(Array.isArray(header) && header.length > 0, 'expected a Set-Cookie header');
  const pair = String(header[0]).split(';')[0];
  assert.match(pair, /^playground_session=.+/, 'expected the playground session cookie');
  return pair;
}

const ALICE = { username: 'alice', password: 'Password123!' };
const ADMIN_BYPASS = { username: "admin' -- ", password: 'anything' };

test('database is reachable so these live tests are meaningful', async () => {
  const res = await request(app).get('/api/health');

  assert.equal(
    res.status,
    200,
    `MySQL is not reachable (${res.body?.data?.databaseCode ?? 'unknown'}). ` +
      'Run database/start-lab-db.cmd, then retry npm test.'
  );
  assert.equal(res.body.data.database, 'up');
});

test('secure login with real credentials creates a session and returns the MySQL user', async () => {
  const res = await request(app).post('/api/app/auth/secure/login').send(ALICE);

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.data.authenticated, true);
  assert.equal(res.body.data.user.username, 'alice');
  assert.equal(res.body.data.user.role, 'student');
  assert.equal(res.body.data.user.displayName, 'Alice Aung');
  // The secure route deliberately does not echo SQL or teaching internals.
  assert.equal(res.body.teaching, undefined);

  const cookie = sessionCookieFrom(res);

  const me = await request(app).get('/api/app/me').set('Cookie', cookie);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.id, 1);
  assert.equal(me.body.data.user.username, 'alice');
  assert.equal(me.body.data.session.via, 'secure');
  assert.ok(!('password' in me.body.data.user), '/me must never return a password field');
  assert.ok(!('password_plain' in me.body.data.user));
});

test('secure login rejects a wrong password without revealing which field failed', async () => {
  const res = await request(app)
    .post('/api/app/auth/secure/login')
    .send({ username: 'alice', password: 'definitely-wrong' });

  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  assert.match(res.body.error.message, /invalid username or password/i);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('secure login rejects the SQL injection payload against the real database', async () => {
  const res = await request(app).post('/api/app/auth/secure/login').send(ADMIN_BYPASS);

  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  assert.equal(res.headers['set-cookie'], undefined);
  // Placeholders mean the payload is compared as a literal username, never parsed.
  assert.ok(!JSON.stringify(res.body).includes("admin' -- "));
});

test('vulnerable login with a wrong password fails but exposes the executed SQL', async () => {
  const res = await request(app)
    .post('/api/app/auth/vulnerable/login')
    .send({ username: 'alice', password: 'wrong' });

  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  assert.ok(res.body.error.details.executedQuery.includes("username = 'alice'"));
  assert.ok(res.body.error.details.executedQuery.includes("password_plain = 'wrong'"));
});

test('vulnerable login is bypassed by a comment payload and creates a real admin session', async () => {
  const res = await request(app).post('/api/app/auth/vulnerable/login').send(ADMIN_BYPASS);

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.data.user.username, 'admin');
  assert.equal(res.body.data.user.role, 'admin');
  assert.equal(res.body.data.session.via, 'vulnerable');
  assert.ok(res.body.teaching.executedQuery.includes("admin' -- "));
  assert.ok(
    res.body.teaching.executedQuery.includes('WHERE username ='),
    'the payload must be concatenated into the SQL text'
  );

  const cookie = sessionCookieFrom(res);

  // The forged session is accepted by the protected endpoint: real impact.
  const me = await request(app).get('/api/app/me').set('Cookie', cookie);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.username, 'admin');
  assert.equal(me.body.data.user.role, 'admin');
  assert.equal(me.body.data.session.via, 'vulnerable');
});

test('vulnerable login blocks oversized input before it reaches MySQL', async () => {
  const res = await request(app)
    .post('/api/app/auth/vulnerable/login')
    .send({ username: 'a'.repeat(201), password: 'x' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_FAILED');
});

test('signed-out guests cannot read /me', async () => {
  const res = await request(app).get('/api/app/me');

  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'AUTH_REQUIRED');
});

test('logout destroys the server-side session, not just the cookie', async () => {
  const login = await request(app).post('/api/app/auth/secure/login').send(ALICE);
  const cookie = sessionCookieFrom(login);

  const out = await request(app).post('/api/app/auth/logout').set('Cookie', cookie);
  assert.equal(out.status, 200);
  assert.equal(out.body.data.signedOut, true);
  assert.match(String(out.headers['set-cookie']), /playground_session=;/);

  // Replaying the old cookie must fail: the session was removed from the store.
  const me = await request(app).get('/api/app/me').set('Cookie', cookie);
  assert.equal(me.status, 401);
  assert.equal(me.body.error.code, 'AUTH_REQUIRED');
});
