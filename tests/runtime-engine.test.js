const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createBotRuntime } = require('../utils/botRuntime');

function mkRuntime() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fang-rt-'));
  const config = {
    botName: 'Fang', prefix: '*', language: 'ar', ownerIDs: ['1'], ownerID: '1', adminIDs: [],
    dataDir, connection: { baseBackoffMs: 1000, maxBackoffMs: 5000 }
  };
  const logger = { info(){}, warn(){}, error(){}, command(){} };
  const runtime = createBotRuntime({ config, logger });
  return { runtime, dataDir };
}

test('runtime exposes engine API', () => {
  const { runtime, dataDir } = mkRuntime();
  assert.equal(typeof runtime.startEngine, 'function');
  assert.equal(typeof runtime.stopEngine, 'function');
  assert.equal(typeof runtime.getEngineState, 'function');
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('engine start/stop fixed interval state', async () => {
  const { runtime, dataDir } = mkRuntime();
  // simulate connected state by stubbing api/status minimally
  runtime.__setTestState?.({ status: 'connected', api: { sendMessage: async () => ({}) } });
  const res = await runtime.startEngine('100', 'hello', { mode: 'fixed', fixedMs: 60000, finale: 'bye' });
  assert.equal(res.started, true);
  const st = runtime.getEngineState('100');
  assert.equal(st.enabled, true);
  assert.equal(st.mode, 'fixed');
  assert.equal(st.message, 'hello');
  const off = runtime.stopEngine('100');
  assert.equal(off.stopped, true);
  assert.equal(runtime.getEngineState('100').enabled, false);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('engine rejects invalid random range', async () => {
  const { runtime, dataDir } = mkRuntime();
  runtime.__setTestState?.({ status: 'connected', api: { sendMessage: async () => ({}) } });
  const res = await runtime.startEngine('100', 'hi', { mode: 'random', minMs: 1000, maxMs: 500 }); // invalid
  assert.equal(res.started, false);
  fs.rmSync(dataDir, { recursive: true, force: true });
});