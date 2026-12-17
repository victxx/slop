// Run the real worker against an in-memory Chrome API, without a browser or tab data.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('extension/worker.js', 'utf8');
const sender = {
  id: 'slop',
  tab: { id: 5, windowId: 3 },
  frameId: 0,
  origin: 'https://example.test',
  url: 'https://example.test/',
  documentId: 'doc',
  documentLifecycle: 'active',
};
function fixture() {
  const calls = [];
  const state = { active: 5, documentId: 'doc', pending: true };
  const listener = { addListener() {} };
  const noop = async () => {};
  let onMessage, onClick;
  const chrome = {
    runtime: {
      id: sender.id,
      onMessage: {
        addListener(fn) {
          onMessage = fn;
        },
      },
    },
    action: {
      onClicked: {
        addListener(fn) {
          onClick = fn;
        },
      },
      setBadgeText: noop,
      setBadgeBackgroundColor: noop,
      setTitle: noop,
    },
    tabs: {
      onUpdated: listener,
      onRemoved: listener,
      async query(opts) {
        assert.equal(opts.windowId, 3);
        assert.equal(opts.active, true);
        return [{ id: state.active }];
      },
      async captureVisibleTab(windowId) {
        assert.equal(windowId, 3);
        calls.push('freeze');
        state.onCapture?.();
        return 'picture';
      },
    },
    tabCapture: {
      async getMediaStreamId(opts) {
        assert.equal(opts.consumerTabId, 5);
        assert.equal(opts.targetTabId, 5);
        calls.push('video');
        state.onCapture?.();
        return 'stream';
      },
    },
    scripting: {
      async executeScript({ world, target, files, func, args }) {
        assert.equal(target.tabId, 5);
        assert.equal(world, 'ISOLATED');
        if (files?.[0] === 'overlay.js') assert.equal(target.frameIds[0], 0);
        else assert.equal(target.documentIds[0], sender.documentId);
        if (files) {
          calls.push(...files);
          return [];
        }
        assert.equal(typeof func, 'function');
        return [{ frameId: 0, documentId: state.documentId, result: func(...args) }];
      },
    },
  };
  vm.runInNewContext(source, {
    chrome,
    URL,
    document: { visibilityState: 'visible' },
    __splatLivePageV2__: { pending: () => state.pending },
  });
  function send(message, overrides = {}) {
    return new Promise((resolve) => {
      if (!onMessage(message, { ...sender, ...overrides }, resolve)) resolve(null);
    });
  }
  return { state, send, calls, onClick };
}

test('toolbar loads only the overlay and respects protected pages', async () => {
  const { onClick, calls } = fixture();
  await onClick({ id: 5, url: 'chrome://settings' });
  assert.deepEqual(calls, []);
  await onClick({ id: 5, url: sender.url });
  assert.deepEqual(calls, ['overlay.js']);
});
test('rejects invalid sender, inactive document, unexpected fields and unknown files', async () => {
  const { send, calls } = fixture();
  for (const change of [
    { frameId: 1 },
    { id: 'other' },
    { origin: 'null' },
    { documentLifecycle: 'cached' },
    { tab: null },
    { documentId: null },
    { url: 'file:///test' },
  ]) {
    assert.equal(await send({ mode: 'freeze' }, change), null);
  }
  for (const request of [
    null,
    [],
    {},
    { mode: 'video', extra: 1 },
    { mode: 'badge', state: 'other' },
    { mode: 'asset', file: 'other.png' },
    { mode: 'other' },
  ])
    assert.equal(await send(request), null);
  assert.equal(
    await send({ mode: 'video' }, { origin: 'http://example.test', url: 'http://example.test/' }),
    null,
  );
  assert.deepEqual(calls, []);
});
test('only active, pending requests in the original document may proceed', async () => {
  for (const field of [{ pending: false }, { active: 7 }, { documentId: 'new' }]) {
    const { state, send, calls } = fixture();
    Object.assign(state, field);
    for (const mode of ['freeze', 'video', 'encoder']) assert.ok((await send({ mode })).error);
    assert.deepEqual(calls, []);
  }
});
test('discards the result if the tab switches, the document changes or the user cancels', async () => {
  for (const mode of ['freeze', 'video'])
    for (const field of [{ active: 7 }, { pending: false }, { documentId: 'new' }]) {
      const { state, send, calls } = fixture();
      state.onCapture = () => Object.assign(state, field);
      const reply = await send({ mode });
      assert.ok(reply.error);
      assert.equal(reply.data, undefined);
      assert.deepEqual(calls, [mode]);
    }
});
test('valid capture and encoder commands stay scoped to the requesting tab', async () => {
  const { send, calls } = fixture();
  assert.equal((await send({ mode: 'encoder' })).data, true);
  assert.equal((await send({ mode: 'video' })).data, 'stream');
  assert.equal((await send({ mode: 'freeze' })).data, 'picture');
  assert.deepEqual(calls, ['recorder.js', 'video', 'freeze']);
});
