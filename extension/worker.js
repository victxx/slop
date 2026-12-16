'use strict';
const title = 'Toggle Splat! on this page';
const badges = {
  ready: ['ON', '#1c754c', title],
  idle: ['', '#222222', title],
  rec: ['REC', '#ca2424', 'Stop Splat! recording'],
  blocked: [
    '!',
    '#ae411e',
    'Splat! needs a regular web page. Browser pages and the Web Store are protected.',
  ],
};
async function badge(tabId, mode) {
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
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['recorder.js', 'overlay.js'] });
  } catch (e) {
    await badge(tab.id, 'blocked');
  }
}
chrome.action.onClicked.addListener(toggle);
chrome.tabs.onUpdated.addListener((tabId, changes) => {
  if (changes.status === 'loading') badge(tabId, 'idle');
});
const pictures = ['snow.png', 'tomatoes.png', 'splat.png', 'pulp.png'];
async function respond(req, tab) {
  if (req.mode === 'asset' && pictures.includes(req.file)) {
    const img = await (await fetch(chrome.runtime.getURL(req.file))).blob();
    return await new Promise((ok, fail) => {
      const reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.onerror = fail;
      reader.readAsDataURL(img);
    });
  }
  if (req.mode === 'badge' && Object.hasOwn(badges, req.state)) {
    await badge(tab.id, req.state);
    return true;
  }
  const isActive = async () => {
    const [current] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
    return current?.id === tab.id;
  };
  if (!(await isActive())) throw Error('Return to the active tab.');
  if (req.mode === 'freeze') {
    const frame = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    if (!(await isActive())) throw Error('Tab changed during capture.');
    return frame;
  }
  if (req.mode === 'video')
    return chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id, consumerTabId: tab.id });
  throw Error('Unsupported request.');
}
chrome.runtime.onMessage.addListener((req, sender, reply) => {
  if (
    sender.id !== chrome.runtime.id ||
    !sender.tab ||
    sender.frameId !== 0 ||
    !/^https?:/.test(sender.url || '')
  )
    return;
  respond(req, sender.tab).then(
    (data) => reply({ data }),
    (e) => reply({ error: e.message }),
  );
  return true;
});
