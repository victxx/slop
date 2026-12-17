'use strict';
const title = 'Toggle Slop! on this page';
const badges = {
  ready: ['ON', '#19191b', title],
  idle: ['', '#222222', title],
  rec: ['REC', '#d52219', 'Stop Slop! recording'],
  blocked: ['!', '#ae411e', 'Slop! needs a regular web page. Browser pages and the Web Store are protected.'],
};
const marked = new Set();
async function badge(tabId, mode) {
  if (mode === 'idle') marked.delete(tabId);
  else marked.add(tabId);
  const [text, color, tip] = badges[mode];
  await Promise.all([
    chrome.action.setBadgeText({ tabId, text }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setTitle({ tabId, title: tip }),
  ]).catch(() => {});
}
async function toggle(tab) {
  if (!tab?.id) return;
  if (!/^https?:/.test(tab.url || '')) return badge(tab.id, 'blocked');
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      world: 'ISOLATED',
      files: ['overlay.js'],
    });
  } catch {
    await badge(tab.id, 'blocked');
  }
}
chrome.action.onClicked.addListener(toggle);
chrome.tabs.onUpdated.addListener((tabId, changes) => {
  if (marked.has(tabId) && changes.status === 'loading') badge(tabId, 'idle');
});
chrome.tabs.onRemoved.addListener((tabId) => marked.delete(tabId));

const pictures = ['snow.png', 'tomatoes.png', 'splat.png', 'pulp.png'];
function allowed(req, sender) {
  if (
    sender.id !== chrome.runtime.id ||
    !Number.isInteger(sender.tab?.id) ||
    sender.tab.id < 0 ||
    sender.frameId !== 0 ||
    !sender.documentId ||
    sender.documentLifecycle !== 'active' ||
    !/^https?:\/\//.test(sender.url || '') ||
    !req ||
    typeof req !== 'object' ||
    Array.isArray(req)
  )
    return false;
  try {
    if (new URL(sender.url).origin !== sender.origin) return false;
  } catch {
    return false;
  }
  const count = Object.keys(req).length;
  switch (req.mode) {
    case 'asset':
      return count === 2 && pictures.includes(req.file);
    case 'badge':
      return count === 2 && ['ready', 'idle', 'rec'].includes(req.state);
    case 'video':
      return count === 1 && sender.url.startsWith('https://');
    case 'freeze':
    case 'encoder':
      return count === 1;
    default:
      return false;
  }
}

// Bind privileged work to the exact top-level document that requested it.
// Neither a URL match nor a tab ID alone identifies a document after navigation.
async function assertActive(sender, mode) {
  const { tab, documentId } = sender;
  const [check] = await chrome.scripting.executeScript({
    target: { tabId: tab.id, documentIds: [documentId] },
    world: 'ISOLATED',
    func: (action) =>
      document.visibilityState === 'visible' && globalThis.__splatLivePageV2__?.pending?.(action) === true,
    args: [mode],
  });
  const [current] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
  if (!check?.result || check.frameId !== 0 || check.documentId !== documentId || current?.id !== tab.id)
    throw Error('Capture cancelled.');
}

async function respond(req, sender) {
  const { tab, documentId } = sender;
  if (req.mode === 'asset') {
    const response = await fetch(chrome.runtime.getURL(req.file), { redirect: 'error' });
    if (!response.ok) throw Error('Missing local asset.');
    const img = await response.blob();
    return new Promise((ok, fail) => {
      const reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.onerror = fail;
      reader.readAsDataURL(img);
    });
  }
  if (req.mode === 'badge') {
    await badge(tab.id, req.state);
    return true;
  }
  await assertActive(sender, req.mode);
  if (req.mode === 'encoder') {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, documentIds: [documentId] },
      world: 'ISOLATED',
      files: ['recorder.js'],
    });
    return true;
  }
  if (req.mode === 'freeze') {
    const frame = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    await assertActive(sender, req.mode);
    return frame;
  }
  if (req.mode === 'video') {
    const id = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id, consumerTabId: tab.id });
    await assertActive(sender, req.mode);
    return id;
  }
  throw Error('Unsupported request.');
}
chrome.runtime.onMessage.addListener((req, sender, reply) => {
  if (!allowed(req, sender)) return;
  respond(req, sender).then(
    (data) => reply({ data }),
    () => reply({ error: 'Request unavailable.' }),
  );
  return true;
});
