'use strict';

const finder = $('finder'), query = $('query'), suggestions = $('suggestions');
const canShare = typeof navigator.mediaDevices?.getDisplayMedia === 'function';
const providers = {
  all: {
    placeholder: 'Search or paste a link', hint: 'Search Wikipedia and Hacker News.',
    external: 'Search Google', url: 'https://www.google.com/search?q=',
  },
  news: {
    placeholder: 'Search Hacker News', hint: 'Search tech stories on Hacker News.',
    external: 'Search Google News', url: 'https://news.google.com/search?q=',
  },
  people: {
    placeholder: 'Search Wikipedia', hint: 'Find a person or topic on Wikipedia.',
    external: 'Search Google', url: 'https://www.google.com/search?q=',
  },
  x: {
    placeholder: 'Find a tweet or paste a link', hint: 'Choose a saved tweet or paste a public X link.',
    external: 'Search on X', url: 'https://x.com/search?q=',
  },
};
let provider = 'all', lookupRequest, submitted = '', resumeVideo = false;

function sizeResults() {
  if (suggestions.hidden) return;
  const viewport = window.visualViewport;
  const height = viewport ? viewport.height + viewport.offsetTop : innerHeight;
  const room = height - suggestions.getBoundingClientRect().top - 12;
  suggestions.style.maxHeight = Math.max(96, Math.min(room, 456, innerHeight * 0.55)) + 'px';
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
    if (!query.value) updateQuery();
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
  if (lookupRequest) updateQuery();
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
  updateQuery();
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
  const isLink = linkInput(query.value.trim()) !== null;
  const label = isLink ? 'Open' : provider === 'x' ? 'Find' : 'Search';
  $('go').querySelector('span').textContent = label;
  $('go').setAttribute('aria-label', isLink ? 'Open link in Slop' : provider === 'x' ? 'Find saved tweets' : 'Search');
  query.placeholder = providers[provider].placeholder;
  $('queryStatus').textContent = '';
  $('searchResults').replaceChildren();
  $('externalSearch').hidden = true;
  $('searchBody').scrollTop = 0;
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

function group(title) {
  const section = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = title;
  section.append(heading);
  $('searchResults').append(section);
  return section;
}

// The icon stays in place if a thumbnail is slow or unavailable.
function resultRow(section, { title, detail, image }, kind, action) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'searchRow';
  const icon = document.createElement('span');
  icon.className = 'resultIcon ' + kind;
  icon.setAttribute('aria-hidden', 'true');
  if (kind === 'wiki') icon.textContent = 'W';
  if (kind === 'tweet') icon.textContent = '𝕏';
  if (kind === 'news') icon.textContent = 'Y';
  if (kind === 'example') icon.append($('lookup').querySelector('svg').cloneNode(true));
  if (image) {
    const img = new Image();
    img.alt = '';
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => icon.classList.add('loaded');
    img.onerror = () => img.remove();
    img.src = image;
    icon.append(img);
  }
  const label = document.createElement('span');
  label.className = 'resultLabel';
  const name = document.createElement('strong');
  name.textContent = title;
  label.append(name);
  if (detail) {
    const info = document.createElement('small');
    info.textContent = detail;
    label.append(info);
  }
  const button = document.createElement('span');
  button.className = 'resultVerb';
  button.textContent = action;
  row.append(icon, label, button);
  section.append(row);
  return row;
}

function renderResult(section, item) {
  const kind = item.tweet != null ? 'tweet' : item.date ? 'news' : 'wiki';
  const row = resultRow(section, item, kind, 'Use');
  row.onclick = async () => {
    const image = row.querySelector('img');
    if (image && !image.complete) {
      const verb = row.querySelector('.resultVerb');
      verb.textContent = '…';
      try {
        await Promise.race([image.decode(), new Promise((resolve) => setTimeout(resolve, 2200))]);
      } catch {}
      verb.textContent = 'Use';
    }
    if (!row.isConnected || suggestions.hidden || rec) return;
    closeSearch();
    select(1);
    if (item.tweet != null) return setTarget(item.tweet);
    const canvas = clipping(item, image?.naturalWidth ? image : null);
    setTarget(-2, null, { ...item, canvas, credits: image?.naturalWidth ? item.credits : null });
  };
}

function localMatches(text) {
  if (!['all', 'x'].includes(provider)) return 0;
  const words = text.toLowerCase().replace(/^@/, '').split(/\s+/);
  const hits = [];
  tweets.forEach(({ author, lines, title, date }, tweet) => {
    const handle = author === 'SBF' ? 'SBF_FTX Sam Bankman-Fried' : 'stablekwon Terra';
    const body = lines.join(' ');
    const haystack = [author, handle, title, body].join(' ').toLowerCase();
    if (words.every((word) => haystack.includes(word)))
      hits.push({ title: body, detail: author + ' · ' + date.replace(/^.*UTC  ·  /, ''), tweet });
  });
  const visible = !text && provider === 'all' ? hits.filter(hit => hit.tweet !== activeTarget).slice(0, 2) : hits;
  if (visible.length) {
    const section = group('Saved tweets');
    visible.forEach(item => renderResult(section, item));
  }
  return visible.length;
}

function showExamples() {
  const wiki = provider === 'people';
  const section = group(wiki ? 'Try Wikipedia' : 'Try Hacker News');
  for (const title of wiki ? ['Ada Lovelace', 'Bitcoin'] : ['OpenAI', 'FTX']) {
    const row = resultRow(section, { title }, 'example', 'Search');
    row.onclick = () => {
      query.value = title;
      $('lookup').requestSubmit();
    };
  }
}

function linkInput(text) {
  const scheme = /^[a-z][\w+.-]*:/i.test(text);
  if (!scheme && !/^(?:\/\/|(?:[^\s/]+\.)+[^\s/.]+(?:[/?#]|$))/.test(text)) return null;
  return publicLink(scheme ? text : 'https://' + text.replace(/^\/\//, '')) || false;
}

function externalLink(text) {
  const more = $('externalSearch');
  more.href = providers[provider].url + encodeURIComponent(text);
  more.querySelector('span').textContent = providers[provider].external;
  more.hidden = false;
}

function updateQuery() {
  resetResults();
  const text = query.value.trim();
  const url = linkInput(text);
  const status = $('queryStatus');
  if (url !== null) {
    status.textContent = url ? 'Preview ' + url.hostname + ' in Slop. Some sites block previews.'
      : 'Use a public HTTPS link without login details.';
    return;
  }
  const local = localMatches(text);
  if (provider === 'x') {
    if (text) externalLink(text);
    status.textContent = text && !local ? 'No saved tweets match. Search X and paste a post link here.'
      : providers.x.hint;
  } else if (!text && provider !== 'all') {
    showExamples();
  } else if (provider === 'all' && !text) {
    status.textContent = 'Search Wikipedia and Hacker News, or pick a tweet.';
  } else if (text && !local) {
    status.textContent = providers[provider].hint;
  }
}
query.oninput = updateQuery;

$('lookup').onsubmit = async (e) => {
  e.preventDefault();
  if (!openSearch()) return;
  const text = query.value.trim();
  if (!text) return updateQuery();
  const url = linkInput(text);
  if (url === false) return updateQuery();
  if (url) return openPage(url);
  if (matchMedia('(pointer: coarse)').matches) query.blur();
  if (provider === 'x') {
    updateQuery();
    submitted = text;
    return;
  }
  resetResults();
  submitted = text;
  const status = $('queryStatus');
  externalLink(text);
  const local = localMatches(text);
  status.textContent = 'Searching…';
  const controller = new AbortController();
  lookupRequest = controller;
  const sources = provider === 'all' ? ['people', 'news'] : [provider];
  const timeout = setTimeout(() => controller.abort(), 8500);
  let count = local, failed = 0;
  await Promise.all(sources.map(async (type) => {
    try {
      const items = await findResults(text, controller.signal, type);
      if (controller !== lookupRequest || !items.length) return;
      const visible = sources.length > 1 ? items.slice(0, 4) : items;
      const section = group(type === 'people' ? 'Wikipedia' : 'Hacker News');
      visible.forEach(item => renderResult(section, item));
      count += visible.length;
      status.textContent = '';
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
