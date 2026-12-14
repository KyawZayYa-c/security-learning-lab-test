// Live Lab 06 (IDOR) tests. Alice must be able to read and write Bob's profile
// only through the vulnerable handler; the secure handler must refuse.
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

const URL_BASE = '/api/labs/06-authorization';
const ALICE = { username: 'alice', password: 'Alice123!' };
const BOB = { username: 'bob', password: 'Bob123!' };

test('database is reachable so these live tests are meaningful', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200, 'MySQL is not reachable. Run database/start-lab-db.cmd first.');
});

test('the secure handler returns your own profile', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/1`)
    .send(ALICE);

  assert.equal(res.status, 200);
  assert.equal(res.body.data.profile.id, 1);
  assert.equal(res.body.data.owner.username, 'alice');
  assert.equal(res.body.teaching.ownershipCheck, 'p.user_id = 1');
  assert.ok(res.body.data.profile.privateNote);
});

test('the secure handler refuses another account profile with 403', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/2`)
    .send(ALICE);

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'OWNERSHIP_REQUIRED');
  assert.equal(res.body.data, undefined);
});

test('the secure handler returns 404 for a missing profile', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/9999`)
    .send(ALICE);

  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'PROFILE_NOT_FOUND');
});

test('bad demo credentials are rejected', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/1`)
    .send({ username: 'alice', password: 'wrong' });

  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'AUTH_FAILED');
});

test('the vulnerable handler returns Bob profile to Alice: the IDOR', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/vulnerable/profiles/2`)
    .send(ALICE);

  assert.equal(res.status, 200);
  assert.equal(res.body.data.profile.id, 2);
  assert.equal(res.body.data.owner.username, 'bob');
  assert.equal(res.body.data.viewer.username, 'alice');
  assert.match(res.body.data.profile.privateNote, /locker 2222/);
  assert.equal(res.body.teaching.ownershipCheck, 'none');
  assert.match(res.body.teaching.note, /No ownership check ran/);
});

test('the secure handler refuses to update Bob profile as Alice', async () => {
  const before = await request(app)
    .post(`${URL_BASE}/vulnerable/profiles/2`)
    .send(ALICE);
  const originalPhone = before.body.data.profile.phone;

  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/2/update`)
    .send({
      ...ALICE,
      fullName: 'Alice Aung',
      email: 'alice@example.com',
      phone: '09-999-999-999',
      address: 'No. 1 Example Street',
      privateNote: 'Alice private note: locker 1111',
    });

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'OWNERSHIP_REQUIRED');

  const afterAttempt = await request(app)
    .post(`${URL_BASE}/vulnerable/profiles/2`)
    .send(ALICE);
  assert.equal(afterAttempt.body.data.profile.phone, originalPhone, 'Bob row must be unchanged');
});

test('the vulnerable handler lets Alice change Bob phone', async () => {
  const before = await request(app)
    .post(`${URL_BASE}/vulnerable/profiles/2`)
    .send(ALICE);
  const original = before.body.data.profile;

  try {
    const res = await request(app)
      .post(`${URL_BASE}/vulnerable/profiles/2/update`)
      .send({ ...ALICE, phone: '09-666-666-666' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.profile.phone, '09-666-666-666');
    assert.equal(res.body.data.owner.username, 'bob');
    assert.equal(res.body.teaching.ownershipCheck, 'none');
  } finally {
    // Restore through Bob's own secure endpoint.
    const restore = await request(app)
      .post(`${URL_BASE}/secure/profiles/2/update`)
      .send({
        ...BOB,
        fullName: original.fullName,
        email: original.email,
        phone: original.phone,
        address: original.address,
        privateNote: original.privateNote,
      });
    assert.equal(restore.status, 200, 'cleanup must succeed');
  }
});

test('the secure handler updates your own profile and restores it', async () => {
  const before = await request(app)
    .post(`${URL_BASE}/secure/profiles/1`)
    .send(ALICE);
  const original = before.body.data.profile;

  const changed = await request(app)
    .post(`${URL_BASE}/secure/profiles/1/update`)
    .send({
      ...ALICE,
      fullName: original.fullName,
      email: original.email,
      phone: '09-555-555-555',
      address: original.address,
      privateNote: original.privateNote,
    });

  assert.equal(changed.status, 200);
  assert.equal(changed.body.data.profile.phone, '09-555-555-555');
  assert.equal(changed.body.teaching.ownershipCheck, 'p.user_id = 1');

  const restore = await request(app)
    .post(`${URL_BASE}/secure/profiles/1/update`)
    .send({
      ...ALICE,
      fullName: original.fullName,
      email: original.email,
      phone: original.phone,
      address: original.address,
      privateNote: original.privateNote,
    });
  assert.equal(restore.status, 200);
});

test('the secure validator rejects an invalid email before the UPDATE', async () => {
  const res = await request(app)
    .post(`${URL_BASE}/secure/profiles/1/update`)
    .send({
      ...ALICE,
      fullName: 'Alice Aung',
      email: 'not-an-email',
      phone: '',
      address: '',
      privateNote: '',
    });

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_FAILED');
  assert.ok(res.body.error.details.fields.email);
});
