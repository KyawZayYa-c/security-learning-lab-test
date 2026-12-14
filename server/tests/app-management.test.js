// Live account-management tests: self-service profile editing and the admin
// user directory. These hit the real MySQL lab instance, so start it first
// (database/start-lab-db.cmd) or the suite will report a database failure.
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

const ALICE = { username: 'alice', password: 'Password123!' };
const ADMIN = { username: 'admin', password: 'AdminPass123!' };
const ADMIN_BYPASS = { username: "admin' -- ", password: 'anything' };

function sessionCookieFrom(res) {
  const header = res.headers['set-cookie'];
  assert.ok(Array.isArray(header) && header.length > 0, 'expected a Set-Cookie header');
  return String(header[0]).split(';')[0];
}

async function signIn(credentials) {
  const res = await request(app).post('/api/app/auth/secure/login').send(credentials);
  assert.equal(res.status, 200, `sign-in failed for ${credentials.username}`);
  return sessionCookieFrom(res);
}

test('database is reachable so these live tests are meaningful', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200, 'MySQL is not reachable. Run database/start-lab-db.cmd first.');
});

test('guests cannot read or change account data', async () => {
  const profile = await request(app).get('/api/app/profile');
  assert.equal(profile.status, 401);
  assert.equal(profile.body.error.code, 'AUTH_REQUIRED');

  const update = await request(app)
    .post('/api/app/profile/update')
    .send({ displayName: 'Guest' });
  assert.equal(update.status, 401);

  const admin = await request(app).get('/api/app/admin/users');
  assert.equal(admin.status, 401);
});

test('a signed-in user reads and edits only their own display name', async () => {
  const cookie = await signIn(ALICE);

  const before = await request(app).get('/api/app/profile').set('Cookie', cookie);
  assert.equal(before.status, 200);
  assert.equal(before.body.data.user.username, 'alice');
  assert.equal(before.body.data.user.id, 1);
  assert.ok(!('password' in before.body.data.user));

  const original = before.body.data.user.displayName;

  try {
    const updated = await request(app)
      .post('/api/app/profile/update')
      .set('Cookie', cookie)
      .send({ displayName: 'Alice Edited' });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.user.displayName, 'Alice Edited');
    assert.deepEqual(updated.body.data.updatedFields, ['displayName']);

    const me = await request(app).get('/api/app/me').set('Cookie', cookie);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.displayName, 'Alice Edited');
  } finally {
    await request(app)
      .post('/api/app/profile/update')
      .set('Cookie', cookie)
      .send({ displayName: original });
  }
});

test('profile validation rejects blank and oversized display names', async () => {
  const cookie = await signIn(ALICE);

  const blank = await request(app)
    .post('/api/app/profile/update')
    .set('Cookie', cookie)
    .send({ displayName: '   ' });
  assert.equal(blank.status, 400);
  assert.equal(blank.body.error.code, 'VALIDATION_FAILED');

  const huge = await request(app)
    .post('/api/app/profile/update')
    .set('Cookie', cookie)
    .send({ displayName: 'a'.repeat(101) });
  assert.equal(huge.status, 400);
});

test('a normal user is refused by the admin directory', async () => {
  const cookie = await signIn(ALICE);

  const res = await request(app).get('/api/app/admin/users').set('Cookie', cookie);
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'ADMIN_REQUIRED');

  const update = await request(app)
    .post('/api/app/admin/users/2/update')
    .set('Cookie', cookie)
    .send({ displayName: 'Hijacked' });
  assert.equal(update.status, 403);
  assert.equal(update.body.error.code, 'ADMIN_REQUIRED');
});

test('an admin lists every account without password fields', async () => {
  const cookie = await signIn(ADMIN);

  const res = await request(app).get('/api/app/admin/users').set('Cookie', cookie);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.actor.role, 'admin');
  assert.equal(res.body.data.users.length, 4);

  for (const user of res.body.data.users) {
    assert.ok(!('password' in user));
    assert.ok(!('password_plain' in user));
    assert.equal(typeof user.username, 'string');
  }
});

test('an admin edits another account and can restore it', async () => {
  const cookie = await signIn(ADMIN);

  const list = await request(app).get('/api/app/admin/users').set('Cookie', cookie);
  const bob = list.body.data.users.find((user) => user.username === 'bob');
  assert.ok(bob, 'expected seeded bob account');

  try {
    const changed = await request(app)
      .post(`/api/app/admin/users/${bob.id}/update`)
      .set('Cookie', cookie)
      .send({ displayName: 'Bob Edited', role: 'teacher' });

    assert.equal(changed.status, 200);
    assert.equal(changed.body.data.user.displayName, 'Bob Edited');
    assert.equal(changed.body.data.user.role, 'teacher');
    assert.deepEqual(changed.body.data.updatedFields, ['displayName', 'role']);
  } finally {
    await request(app)
      .post(`/api/app/admin/users/${bob.id}/update`)
      .set('Cookie', cookie)
      .send({ displayName: bob.displayName, role: bob.role });
  }
});

test('an admin cannot change their own role or submit an invalid role', async () => {
  const cookie = await signIn(ADMIN);
  const list = await request(app).get('/api/app/admin/users').set('Cookie', cookie);
  const self = list.body.data.users.find((user) => user.username === 'admin');

  const selfChange = await request(app)
    .post(`/api/app/admin/users/${self.id}/update`)
    .set('Cookie', cookie)
    .send({ role: 'student' });
  assert.equal(selfChange.status, 400);
  assert.equal(selfChange.body.error.code, 'SELF_ROLE_CHANGE');

  const badRole = await request(app)
    .post('/api/app/admin/users/2/update')
    .set('Cookie', cookie)
    .send({ role: 'superuser' });
  assert.equal(badRole.status, 400);
  assert.equal(badRole.body.error.code, 'VALIDATION_FAILED');
});

test('an unknown account id returns 404 after a valid admin request', async () => {
  const cookie = await signIn(ADMIN);

  const res = await request(app)
    .post('/api/app/admin/users/9999/update')
    .set('Cookie', cookie)
    .send({ displayName: 'Nobody' });

  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'ACCOUNT_NOT_FOUND');
});

test('a session forged by SQL injection can manage accounts: real impact', async () => {
  const login = await request(app)
    .post('/api/app/auth/vulnerable/login')
    .send(ADMIN_BYPASS);

  assert.equal(login.status, 200);
  const cookie = sessionCookieFrom(login);

  const list = await request(app).get('/api/app/admin/users').set('Cookie', cookie);
  assert.equal(list.status, 200, 'the forged admin session must pass the admin check');
  assert.equal(list.body.data.users.length, 4);

  // Read-only here: other tests restore the rows they touch.
  assert.ok(list.body.data.users.some((user) => user.username === 'admin'));
});
