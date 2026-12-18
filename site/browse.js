'use strict';

const finder = $('finder'), query = $('query'), suggestions = $('suggestions');
const canShare = typeof navigator.mediaDevices?.getDisplayMedia === 'function';
const providers = {
  all: ['Search people, topics and news, or paste a link.', 'Search Google', 'https://www.google.com/search?q='],
  news: ['Search tech news on Hacker News.', 'Google News', 'https://news.google.com/search?q='],
  people: ['Find a person or topic on Wikipedia.', 'Search Google', 'https://www.google.com/search?q='],
  x: ['Paste a public post link or search X.', 'Search on X', 'https://x.com/search?q='],
};
let provider = 'all', lookupRequest, submitted = '', resumeVideo = false;

function sizeResults() {
  if (suggestions.hidden) return;
  const viewport = window.visualViewport;
  const height = viewport ? viewport.height + viewport.offsetTop : innerHeight;
  const room = height - suggestions.getBoundingClientRect().top - 12;
  suggestions.style.maxHeight = Math.max(80, Math.min(room, 440, innerHeight * 0.54)) + 'px';
}
window.visualViewport?.addEventListener('resize', sizeResults);
window.visualViewport?.addEventListener('scroll', sizeResults);
window.addEventListener('resize', sizeResults);

function openSearch() {
  if (rec || videoSource?.srcObject) {
    query.blur();
    toast(rec ? 'Finish recording before searching.' : 'Stop sharing before searching.');
    return false;
  }
  dismissTour();
  panel(false);
  if (editing) edit(false);
  if (suggestions.hidden) {
    suggestions.hidden = false;
    document.documentElement.classList.add('searching');
    sizeResults();
  }
  return true;
}
function closeSearch() {
  if (suggestions.hidden) return;
  if (finder.contains(document.activeElement)) document.activeElement.blur();
  suggestions.hidden = true;
  document.documentElement.classList.remove('searching');
  if (lookupRequest) resetResults();
}
function focusSearch() {
  if (!openSearch()) return;
  query.focus({ preventScroll: true });
  query.select();
}
$('findAgain').onclick = focusSearch;
$('closeBrowse').onclick = closeSearch;
query.onfocus = () => openSearch();
query.onclick = () => openSearch();
$('clearQuery').onclick = () => {
  query.value = '';
  resetResults();
  query.focus();
};
document.addEventListener('pointerdown', (event) => {
  if (suggestions.hidden || finder.contains(event.target)) return;
  closeSearch();
  if (event.target === screenCanvas) {
    event.stopPropagation();
    event.preventDefault();
  }
}, true);
document.addEventListener('focusin', (event) => {
  if (!finder.contains(event.target)) closeSearch();
});
window.addEventListener('blur', () => {
  if (document.activeElement?.tagName === 'IFRAME') closeSearch();
});
document.addEventListener('keydown', (event) => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === '/' && !event.target.closest?.('input,select,textarea,dialog,[contenteditable]') &&
      !document.querySelector('dialog[open]')) {
    event.preventDefault();
    focusSearch();
    return;
  }
  if (suggestions.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeSearch();
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  const options = [query, ...$('searchResults').querySelectorAll('button')];
  const index = options.indexOf(event.target);
  if (index < 0 || options.length === 1) return;
  event.preventDefault();
  options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
}, true);

function resetResults() {
  lookupRequest?.abort();
  lookupRequest = null;
  submitted = '';
  $('clearQuery').hidden = !query.value;
  $('queryStatus').textContent = providers[provider][0];
  $('searchResults').replaceChildren();
  $('externalSearch').hidden = true;
  suggestions.scrollTop = 0;
}
const types = $('searchTypes').querySelectorAll('[data-type]');
for (const button of types) {
  button.onclick = () => {
    const rerun = !!submitted;
    provider = button.dataset.type;
    for (const option of types) option.setAttribute('aria-pressed', String(option === button));
    if (rerun) $('lookup').requestSubmit();
    else {
      updateQuery();
      query.focus({ preventScroll: true });
    }
  };
}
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

async function findResults(query, signal, type) {
  const people = type === 'people';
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

function renderResult(item) {
  const row = document.createElement('button');
  row.type = 'button';
  if (item.image) {
    const image = new Image();
    image.alt = '';
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => image.remove();
    image.src = item.image;
    row.append(image);
  }
  const label = document.createElement('span'), detail = document.createElement('small');
  label.textContent = item.title;
  detail.textContent = item.detail;
  label.append(detail);
  row.append(label);
  row.onclick = async () => {
    const image = row.querySelector('img');
    if (image && !image.complete) {
      $('queryStatus').textContent = 'Loading image…';
      try {
        await Promise.race([image.decode(), new Promise((resolve) => setTimeout(resolve, 2200))]);
      } catch {}
    }
    if (!row.isConnected || suggestions.hidden || rec) return;
    closeSearch();
    select(1);
    if (item.tweet != null) return setTarget(item.tweet);
    const canvas = clipping(item, image?.naturalWidth ? image : null);
    setTarget(-2, null, { ...item, canvas, credits: image?.naturalWidth ? item.credits : null });
  };
  $('searchResults').append(row);
}

function localMatches(text) {
  if (!text || !['all', 'x'].includes(provider)) return 0;
  const words = text.toLowerCase().replace(/^@/, '').split(/\s+/);
  const hits = [];
  tweets.forEach(({ author, lines, title }, tweet) => {
    const handle = author === 'SBF' ? 'SBF_FTX Sam Bankman-Fried' : 'stablekwon Terra';
    const body = lines.join(' ');
    const haystack = [author, handle, title, body].join(' ').toLowerCase();
    if (words.every((word) => haystack.includes(word)))
      hits.push({ title: body, detail: author + ' · Tweet', tweet });
  });
  hits.forEach(renderResult);
  return hits.length;
}
function updateQuery() {
  resetResults();
  const text = query.value.trim();
  if (text && localMatches(text))
    $('queryStatus').textContent = 'Saved tweets';
}
query.oninput = updateQuery;

$('lookup').onsubmit = async (e) => {
  e.preventDefault();
  if (!openSearch()) return;
  const text = query.value.trim();
  resetResults();
  if (!text) return;
  const scheme = /^[a-z][\w+.-]*:/i.test(text);
  if (scheme || /^(?:\/\/|(?:[^\s/]+\.)+[^\s/.]+(?:[/?#]|$))/.test(text)) {
    const url = publicLink(scheme ? text : 'https://' + text.replace(/^\/\//, ''));
    if (!url) return ($('queryStatus').textContent = 'Use a public HTTPS link without login details.');
    return openPage(url);
  }
  if (matchMedia('(pointer: coarse)').matches) query.blur();
  submitted = text;
  const status = $('queryStatus'), more = $('externalSearch');
  more.href = providers[provider][2] + encodeURIComponent(text);
  more.textContent = providers[provider][1] + ' ↗';
  more.hidden = false;
  const local = localMatches(text);
  if (provider === 'x') {
    status.textContent = local ? 'Saved tweets' : 'Search X below, then paste a public post link here.';
    return;
  }
  status.textContent = 'Searching…';
  const controller = new AbortController();
  lookupRequest = controller;
  const sources = provider === 'all' ? ['people', 'news'] : [provider];
  const timeout = setTimeout(() => controller.abort(), 8500);
  let count = local, failed = 0;
  await Promise.all(sources.map(async (type) => {
    try {
      const items = await findResults(text, controller.signal, type);
      if (controller !== lookupRequest) return;
      const visible = sources.length > 1 ? items.slice(0, 4) : items;
      visible.forEach(renderResult);
      count += visible.length;
      if (count) status.textContent = '';
    } catch {
      failed++;
    }
  }));
  clearTimeout(timeout);
  if (controller !== lookupRequest) return;
  lookupRequest = null;
  status.textContent = count ? '' : failed
    ? 'Search unavailable. Try the link below or paste a URL.'
    : 'No matches. Try another search.';
  sizeResults();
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
  closeSearch();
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
}
function closePage() {
  closeSearch();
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
// Some touch browsers expose screen capture but don't offer a tab-only picker.
const mobileSearch = matchMedia('(pointer: coarse), (max-width: 750px)');
function updateCaptureOptions() {
  const preferImage = mobileSearch.matches || !canShare;
  $('shareTab').hidden = !canShare;
  $('shareInstead').hidden = preferImage;
  $('useScreenshot').hidden = $('screenshotInstead').hidden = !preferImage;
}
mobileSearch.addEventListener('change', updateCaptureOptions);
updateCaptureOptions();
$('useScreenshot').onclick = $('screenshotInstead').onclick = () => {
  closeSearch();
  $('file').click();
};
$('shareTab').onclick = $('shareInstead').onclick = async () => {
  if (rec) return;
  const message = (text) => (!suggestions.hidden ? ($('queryStatus').textContent = text) : toast(text));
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
    closeSearch();
    select(1);
    await setTarget(-1, capture);
  } catch {
    message('No tab shared. Choose a tab when you’re ready.');
  }
};
