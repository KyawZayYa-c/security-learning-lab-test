// Force deterministic test settings BEFORE importing the app/env modules.
process.env.NODE_ENV = 'test';
process.env.ALLOW_VULNERABLE_LABS = 'false';

import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const { default: request } = await import('supertest');
const { default: express } = await import('express');
const { app } = await import('../src/app.js');
const { vulnerableGuard } = await import('../src/middleware/localOnly.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');
const { closePool } = await import('../src/db/pool.js');

after(async () => {
  await closePool().catch(() => {});
});

test('GET /api/meta reports loopback-only, vulnerable mode off, limits', async () => {
  const res = await request(app).get('/api/meta');

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.data.host, '127.0.0.1');
  assert.equal(res.body.data.vulnerableEnabled, false);
  assert.equal(res.body.data.limits.uploadMaxBytes, 524288);
});

test('GET /api/labs returns all seven labs with only secure mode available', async () => {
  const res = await request(app).get('/api/labs');

  assert.equal(res.status, 200);
  assert.equal(res.body.data.total, 7);
  assert.equal(res.body.data.vulnerableEnabled, false);
  assert.deepEqual(
    res.body.data.labs.map((lab) => lab.id),
    [
      '01-sqli',
      '02-input-validation',
      '03-file-upload',
      '04-xss',
      '05-buffer-overflow',
      '06-authorization',
      '07-encryption',
    ]
  );

  for (const lab of res.body.data.labs) {
    assert.deepEqual(lab.availableModes, ['secure']);
  }
});

test('GET /api/health reports server up and a defined database state', async () => {
  const res = await request(app).get('/api/health');

  // 200 = database reachable; 503 = API is up but MySQL credentials/schema missing.
  assert.ok([200, 503].includes(res.status), `unexpected status ${res.status}`);
  assert.equal(res.body.data.server, 'up');
  assert.ok(['up', 'down'].includes(res.body.data.database));
  if (res.status === 503) {
    assert.equal(res.body.data.database, 'down');
    assert.ok(res.body.data.databaseCode);
  }
});

test('vulnerable guard returns 403 when ALLOW_VULNERABLE_LABS is false', async () => {
  const probe = express();
  probe.get('/vulnerable/ping', vulnerableGuard, (req, res) =>
    res.json({ ok: true, message: 'vulnerable code ran' })
  );
  probe.use(errorHandler);

  const res = await request(probe).get('/vulnerable/ping');

  assert.equal(res.status, 403);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.error.code, 'VULNERABLE_LAB_DISABLED');
});

test('CORS rejects non-local origins', async () => {
  const res = await request(app).get('/api/meta').set('Origin', 'http://evil.example');

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'CORS_ORIGIN_DENIED');
});

test('API accepts the configured local frontend origin', async () => {
  const res = await request(app).get('/api/meta').set('Origin', 'http://localhost:3000');

  assert.equal(res.status, 200);
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:3000');
});

test('non-loopback Host header is rejected', async () => {
  const res = await request(app).get('/api/meta').set('Host', 'evil.example');

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'NON_LOCAL_HOST');
});

test('unknown route returns the JSON 404 envelope', async () => {
  const res = await request(app).get('/api/does-not-exist');

  assert.equal(res.status, 404);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});
