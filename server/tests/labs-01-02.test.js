// Deterministic settings before the app/env modules load.
process.env.NODE_ENV = 'test';
process.env.ALLOW_VULNERABLE_LABS = 'false';

import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const { default: request } = await import('supertest');
const { app } = await import('../src/app.js');
const { closePool } = await import('../src/db/pool.js');
const { buildVulnerableLoginQuery, buildSecureLoginQuery, readLoginInput } = await import(
  '../src/routes/labs/01-sqli/service.js'
);
const { validateRegistration, readUnvalidatedRegistration } = await import(
  '../src/routes/labs/02-input-validation/validation.js'
);

after(async () => {
  await closePool().catch(() => {});
});

const PAYLOAD = "' OR '1'='1' -- ";

test('Lab 01 vulnerable query concatenates the payload as SQL syntax', () => {
  const { sql, params } = buildVulnerableLoginQuery(PAYLOAD, 'anything');

  assert.ok(sql.includes(PAYLOAD), 'the raw payload must be visible in the executed SQL');
  assert.ok(sql.includes('--'), 'the comment marker must reach MySQL');
  assert.ok(!sql.includes('?'), 'the vulnerable query must not use placeholders');
  assert.deepEqual(params, []);
});

test('Lab 01 secure query uses placeholders and keeps values separate', () => {
  const { sql, params } = buildSecureLoginQuery(PAYLOAD, 'anything');

  assert.ok(sql.includes('username = ? AND password_plain = ?'));
  assert.ok(!sql.includes(PAYLOAD), 'the payload must not be part of the SQL template');
  assert.deepEqual(params, [PAYLOAD, 'anything']);
});

test('Lab 01 login input rejects non-string values and oversized fields', () => {
  assert.throws(() => readLoginInput({ username: 1, password: 'x' }), /must both be strings/);
  assert.throws(
    () => readLoginInput({ username: 'a'.repeat(201), password: 'x' }),
    /limited to 200 characters/
  );
  assert.deepEqual(readLoginInput({ username: 'alice', password: 'x' }), {
    username: 'alice',
    password: 'x',
  });
});

test('Lab 02 validator accepts a clean registration and normalizes email', () => {
  const result = validateRegistration({
    fullName: '  Example Learner ',
    email: 'LEARNER@Example.com ',
    age: '25',
    bio: 'Hello',
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.values, {
    fullName: 'Example Learner',
    email: 'learner@example.com',
    age: '25',
    bio: 'Hello',
  });
});

test('Lab 02 validator reports per-field errors for invalid data', () => {
  const result = validateRegistration({
    fullName: ' ',
    email: 'not-an-email',
    age: 'abc',
    bio: 'x'.repeat(501),
    extra: 'rejected',
  });

  assert.equal(result.ok, false);
  assert.ok(result.fields.fullName);
  assert.ok(result.fields.email);
  assert.ok(result.fields.age);
  assert.ok(result.fields.bio);
  assert.ok(result.fields.form.includes('extra'));
});

test('Lab 02 vulnerable reader accepts the invalid values unchanged', () => {
  const values = readUnvalidatedRegistration({
    fullName: '',
    email: 'not-an-email',
    age: 'abc',
    bio: 'x'.repeat(2000),
  });

  assert.equal(values.fullName, '');
  assert.equal(values.email, 'not-an-email');
  assert.equal(values.age, 'abc');
  assert.equal(values.bio.length, 2000);
});

test('Lab 01 vulnerable endpoint is blocked while the feature flag is off', async () => {
  const res = await request(app)
    .post('/api/labs/01-sqli/vulnerable/login')
    .send({ username: PAYLOAD, password: 'anything' });

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'VULNERABLE_LAB_DISABLED');
  assert.equal(res.body.data, undefined);
});

test('Lab 02 vulnerable endpoint is blocked while the feature flag is off', async () => {
  const res = await request(app)
    .post('/api/labs/02-input-validation/vulnerable/register')
    .send({ fullName: '', email: '', age: 'abc', bio: '' });

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'VULNERABLE_LAB_DISABLED');
});

test('Lab 06 vulnerable endpoint is blocked while the feature flag is off', async () => {
  const res = await request(app)
    .post('/api/labs/06-authorization/vulnerable/profiles/2')
    .send({ username: 'alice', password: 'Alice123!' });

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'VULNERABLE_LAB_DISABLED');
});

test('Lab 01 secure endpoint rejects a non-string username before touching MySQL', async () => {
  const res = await request(app)
    .post('/api/labs/01-sqli/secure/login')
    .send({ username: 42, password: 'x' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_FAILED');
});

test('Lab 02 secure endpoint rejects invalid fields before touching MySQL', async () => {
  const res = await request(app)
    .post('/api/labs/02-input-validation/secure/register')
    .send({ fullName: 'A', email: 'bad', age: '9', bio: 'ok', role: 'admin' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_FAILED');
  assert.ok(res.body.error.details.fields.fullName);
  assert.ok(res.body.error.details.fields.email);
  assert.ok(res.body.error.details.fields.age);
  assert.ok(res.body.error.details.fields.form.includes('role'));
});

test('Lab 01 secure endpoint responds consistently with or without MySQL', async () => {
  const res = await request(app)
    .post('/api/labs/01-sqli/secure/login')
    .send({ username: 'alice', password: 'Password123!' });

  assert.ok([200, 503].includes(res.status), `unexpected status ${res.status}`);
  if (res.status === 200) {
    assert.equal(res.body.ok, true);
    assert.equal(res.body.teaching.mode, 'secure');
  } else {
    assert.equal(res.body.error.code, 'DB_UNAVAILABLE');
  }
});

test('Lab 02 secure endpoint responds consistently with or without MySQL', async () => {
  const res = await request(app)
    .post('/api/labs/02-input-validation/secure/register')
    .send({ fullName: 'Example Learner', email: 'learner@example.com', age: '25', bio: 'Hello' });

  assert.ok([200, 503].includes(res.status), `unexpected status ${res.status}`);
  if (res.status === 200) {
    assert.equal(res.body.ok, true);
    assert.equal(res.body.teaching.mode, 'secure');
  } else {
    assert.equal(res.body.error.code, 'DB_UNAVAILABLE');
  }
});
