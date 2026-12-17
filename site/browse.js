'use strict';

const browserDialog = $('browserDialog');
const canShare = !!navigator.mediaDevices?.getDisplayMedia;
const providers = {
  news: [
    'Search tech news on Hacker News or paste a link.',
    'Search Google News',
    'https://news.google.com/search?q=',
  ],
  people: [
    'Search Wikipedia for a person or paste a link.',
    'Search Google',
    'https://www.google.com/search?q=',
  ],
  x: ['Paste a public post link or look up a topic on X.', 'Search on X', 'https://x.com/search?q='],
};
let provider = 'news',
  lookupRequest,
  resumeVideo = false;

function openSearch() {
  if (rec) return toast('Finish recording before browsing.');
  if (videoSource?.srcObject) return toast('Stop sharing before browsing another page.');
  dismissTour();
  panel(false);
  edit(false);
  browserDialog.showModal();
  $('query').select();
}
$('browse').onclick = $('findAgain').onclick = openSearch;
$('closeBrowse').onclick = () => browserDialog.close();
browserDialog.onclick = (event) => {
  if (event.target !== browserDialog) return;
  const r = browserDialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
    browserDialog.close();
};
browserDialog.onclose = () => {
  if (lookupRequest) resetResults();
};
function resetResults() {
  lookupRequest?.abort();
  lookupRequest = null;
  $('queryStatus').textContent = providers[provider][0];
  $('searchResults').replaceChildren();
  $('externalSearch').hidden = true;
}
$('query').oninput = resetResults;
const types = $('searchTypes').querySelectorAll('button');
for (const button of types)
  button.onclick = () => {
    provider = button.dataset.type;
    for (const option of types) option.setAttribute('aria-pressed', String(option === button));
    resetResults();
    $('query').focus();
  };
resetResults();

// Query providers only on submit. Never send a pasted URL to a search service.
function publicLink(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.origin === location.origin ||
      !url.hostname.includes('.') ||
      /(?:^|\.)(?:localhost|local|internal|\d+)\.?$/i.test(url.hostname)
    )
      return;
    return url;
  } catch {
    return;
  }
}

async function findResults(query, signal) {
  const people = provider === 'people';
  const lang = navigator.language.startsWith('es') ? 'es' : 'en';
  const wiki = 'https://' + lang + '.wikipedia.org';
  const endpoint = people
    ? wiki +
      '/w/api.php?' +
      new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrlimit: '8',
        prop: 'description|pageimages',
        piprop: 'thumbnail|name',
        pithumbsize: '540',
        pilicense: 'free',
        format: 'json',
        formatversion: '2',
        origin: '*',
      })
    : 'https://hn.algolia.com/api/v1/search?' +
      new URLSearchParams({ tags: 'story', hitsPerPage: '10', query });
  const response = await fetch(endpoint, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw Error('Search unavailable');
  const data = await response.json();
  if (people)
    return (data.query?.pages || [])
      .sort((a, b) => a.index - b.index)
      .map((page) => {
        const image = publicLink(page.thumbnail?.source);
        return {
          title: page.title,
          detail: page.description || 'Wikipedia',
          source: 'Wikipedia',
          image: image?.hostname === 'upload.wikimedia.org' ? image.href : null,
          credits: page.pageimage
            ? 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(page.pageimage)
            : null,
          url: new URL(wiki + '/?curid=' + page.pageid),
        };
      });
  return data.hits
    .filter((hit) => hit.title && /^\d+$/.test(hit.objectID))
    .map((hit) => {
      const url = publicLink(hit.url) || new URL('https://news.ycombinator.com/item?id=' + hit.objectID);
      const source = url.hostname.replace(/^www\./, '');
      const date = new Date(hit.created_at).toLocaleDateString('en', { dateStyle: 'medium' });
      return { title: hit.title, detail: source + ' · ' + date, source, date, url };
    });
}

$('lookup').onsubmit = async (e) => {
  e.preventDefault();
  resetResults();
  const text = $('query').value.trim();
  if (!text) return;
  const scheme = /^[a-z][\w+.-]*:/i.test(text);
  if (scheme || /^(?:\/\/|(?:[^\s/]+\.)+[^\s/.]+(?:[/?#]|$))/.test(text)) {
    const url = publicLink(scheme ? text : 'https://' + text.replace(/^\/\//, ''));
    if (!url) return ($('queryStatus').textContent = 'Paste a public HTTPS link without login details.');
    return openPage(url);
  }
  const status = $('queryStatus');
  const more = $('externalSearch');
  more.href = providers[provider][2] + encodeURIComponent(text);
  more.textContent = providers[provider][1] + ' ↗';
  more.hidden = false;
  if (provider === 'x') {
    status.textContent = canShare
      ? 'Find a post on X, then paste its link here or share the tab.'
      : 'Find a public post on X and paste its link here.';
    return;
  }
  status.textContent = 'Searching…';
  const controller = new AbortController();
  lookupRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const items = await findResults(text, controller.signal);
    if (controller !== lookupRequest) return;
    status.textContent =
      (provider === 'people' ? 'Wikipedia' : 'Hacker News') +
      (items.length ? ' · Pick a target' : ' · No matches. Try another search.');
    for (const item of items) {
      const row = document.createElement('button');
      if (item.image) {
        const image = new Image();
        image.alt = '';
        image.crossOrigin = 'anonymous';
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        image.src = item.image;
        row.append(image);
      }
      const label = document.createElement('span'),
        detail = document.createElement('small');
      label.textContent = item.title;
      detail.textContent = item.detail;
      label.append(detail);
      row.append(label);
      row.onclick = async () => {
        const image = row.querySelector('img');
        if (image && !image.complete) {
          status.textContent = 'Loading portrait…';
          try {
            await Promise.race([image.decode(), new Promise((resolve) => setTimeout(resolve, 3000))]);
          } catch {}
        }
        if (!row.isConnected || !browserDialog.open) return;
        const canvas = clipping(item, image?.naturalWidth ? image : null);
        browserDialog.close();
        select(1);
        setTarget(-2, null, { ...item, canvas, credits: image?.naturalWidth ? item.credits : null });
      };
      $('searchResults').append(row);
    }
  } catch {
    if (lookupRequest === controller)
      status.textContent = 'Search unavailable. Try the link below or paste a URL.';
  } finally {
    clearTimeout(timeout);
    if (lookupRequest === controller) lookupRequest = null;
  }
};

// Draw the selected headline or portrait on paper so it can be recorded locally.
function clipping(item, image) {
  const canvas = tile(1100, 720),
    pen = canvas.getContext('2d');
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, 1100, 720);
  pen.fillStyle = '#19191b';
  pen.font = 'bold 36px "Open Runde", sans-serif';
  pen.fillText(item.source, 60, 78, 700);
  if (item.date) {
    pen.textAlign = 'right';
    pen.font = '500 29px "Open Runde", sans-serif';
    pen.fillText(item.date, 1040, 78);
    pen.textAlign = 'left';
  }
  pen.fillRect(60, 106, 980, 4);
  if (image) {
    const fit = Math.min(425 / image.naturalWidth, 505 / image.naturalHeight);
    const w = image.naturalWidth * fit,
      h = image.naturalHeight * fit;
    pen.drawImage(image, 60 + (425 - w) / 2, 400 - h / 2, w, h);
  }
  const left = image ? 526 : 60,
    width = 1040 - left;
  function wrap(text, font) {
    pen.font = font;
    const lines = [];
    for (const word of text.split(/\s+/)) {
      const last = lines.at(-1);
      if (!last || pen.measureText(last + ' ' + word).width > width) lines.push(word);
      else lines[lines.length - 1] += ' ' + word;
    }
    return lines;
  }
  const sub = '500 32px "Open Runde", sans-serif';
  const caption = item.date || item.detail === item.source ? [] : wrap(item.detail, sub).slice(0, 4);
  let lines,
    size = 100;
  do {
    size -= 4;
    lines = wrap(item.title, 'bold ' + size + 'px Georgia, serif');
  } while (size > 44 && lines.length * size * 1.08 + caption.length * 40 > 465);
  let y = 390 - (lines.length * size * 1.08 + caption.length * 40) / 2;
  pen.textBaseline = 'top';
  for (const line of lines) {
    pen.fillText(line, left, y, width);
    y += size * 1.08;
  }
  pen.font = sub;
  for (const line of caption) pen.fillText(line, left, (y += 40), width);
  return canvas;
}

function setMode(browsing) {
  document.documentElement.classList.toggle('navigating', browsing);
  $('navigateMode').setAttribute('aria-pressed', String(browsing));
  $('throwMode').setAttribute('aria-pressed', String(!browsing));
  const frame = $('frameHost').firstElementChild;
  frame.inert = !browsing;
  frame.tabIndex = browsing ? 0 : -1;
  if (browsing) clearAll();
}
function openPage(url) {
  if (rec) return toast('Finish recording before browsing.');
  browserDialog.close();
  panel(false);
  edit(false);
  clearAll();
  ++imageRequest;
  requestedTarget = activeTarget;
  if (!frameOpen) resumeVideo = !!videoSource && !videoSource.paused;
  videoSource?.pause();
  const post =
    /^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/.test(url.hostname) &&
    url.pathname.match(/^\/(?:[\w]+|i\/web)\/status\/(\d{1,21})(?:\/|$)/);
  const frame = document.createElement('iframe');
  frame.title = post ? 'Post on X' : url.hostname;
  frame.referrerPolicy = 'no-referrer';
  // X needs its embed origin to load posts. Wikipedia's viewer uses origin-bound storage.
  const wikiPage =
    'credentialless' in frame &&
    ['https://en.wikipedia.org', 'https://es.wikipedia.org'].includes(url.origin);
  frame.sandbox = post || wikiPage ? 'allow-scripts allow-same-origin' : 'allow-scripts';
  frame.allow = "camera 'none'; microphone 'none'; display-capture 'none'; autoplay 'none'";
  frame.credentialless = true;
  frame.src = post
    ? 'https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=light&id=' + post[1]
    : url.href;
  $('frameHost').classList.toggle('post', !!post);
  $('frameHost').replaceChildren(frame);
  $('originalPage').href = url.href;
  $('originalPage').textContent = url.hostname + ' ↗';
  frameOpen = true;
  document.documentElement.classList.add('framed');
  $('frameHost').hidden = $('webTools').hidden = false;
  setMode(false);
  select(1);
  toast(
    canShare
      ? 'Page blocked? Open ↗ and share that tab.'
      : 'Some sites block previews. Open ↗ to view the original.',
  );
}
function closePage() {
  frameOpen = false;
  $('frameHost').replaceChildren();
  $('frameHost').hidden = $('webTools').hidden = true;
  $('toast').hidden = true;
  document.documentElement.classList.remove('framed', 'navigating');
  clearAll();
  if (resumeVideo && videoSource) playVideo(videoSource);
}
$('exitPage').onclick = closePage;
$('readPage').onclick = () => openPage(story.url);
$('navigateMode').onclick = () => setMode(true);
$('throwMode').onclick = () => setMode(false);
$('clearPage').onclick = clearAll;

function stopSharing() {
  if (!videoSource?.srcObject) return;
  for (const track of videoSource.srcObject.getTracks()) track.stop();
  if (rec?.state === 'recording') rec.stop();
  setTarget(initialTarget);
}
$('stopShare').onclick = stopSharing;
window.addEventListener('pagehide', stopSharing);
if (!canShare) {
  $('shareTab').hidden = $('shareInstead').hidden = true;
  $('shareNote').textContent =
    'Tab sharing is unavailable in this browser. You can upload a screenshot instead.';
}
$('shareTab').onclick = $('shareInstead').onclick = async () => {
  if (rec) return;
  const message = (text) => (browserDialog.open ? ($('queryStatus').textContent = text) : toast(text));
  try {
    const capture = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser' },
      audio: false,
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'exclude',
      monitorTypeSurfaces: 'exclude',
      preferCurrentTab: false,
    });
    if (capture.getVideoTracks()[0]?.getSettings().displaySurface !== 'browser' || rec) {
      capture.getTracks().forEach((track) => track.stop());
      return message('Choose a browser tab to share.');
    }
    browserDialog.close();
    select(1);
    await setTarget(-1, capture);
  } catch {
    message('No tab shared. Choose a tab when you’re ready.');
  }
};
