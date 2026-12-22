const { test, before, after } = require('node:test');
const assert = require('node:assert');
const createApp = require('../src/app');
const createMemoryStore = require('./memoryStore');

let server;
let base;

before(async () => {
  server = createApp(createMemoryStore()).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});

after(() => server.close());

const send = (method, path, body) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });

test('health check reports database connected', async () => {
  const res = await send('GET', '/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).database, 'connected');
});

test('rejects an empty title', async () => {
  const res = await send('POST', '/tasks', { title: '   ' });
  assert.strictEqual(res.status, 400);
});

test('creates, completes and deletes a task', async () => {
  const created = await (await send('POST', '/tasks', { title: 'Study Docker' })).json();
  assert.strictEqual(created.done, false);

  const updated = await (await send('PATCH', `/tasks/${created.id}`, { done: true })).json();
  assert.strictEqual(updated.done, true);

  assert.strictEqual((await send('DELETE', `/tasks/${created.id}`)).status, 204);
  assert.deepStrictEqual(await (await send('GET', '/tasks')).json(), []);
});

test('returns 404 for an unknown task', async () => {
  assert.strictEqual((await send('DELETE', '/tasks/999')).status, 404);
});
