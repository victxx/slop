(() => {
  'use strict';
  let lastHit = -Infinity;
  const key = '__splatLivePageV2__';
  if (globalThis[key]) {
    globalThis[key]();
    return;
  }
  let dead = false,
    anim = 0,
    busy = false,
    starting = false,
    cancelled = false,
    hidden = false,
    passing = false,
    frozen = false,
    stopping = false;
  const originalFocus = document.activeElement,
    controller = new AbortController();
  const listen = (target, type, fn, opts = {}) =>
    target.addEventListener(type, fn, { ...opts, signal: controller.signal });
  const host = document.createElement('div'),
    root = host.attachShadow({ mode: 'closed' });
  host.setAttribute('lang', 'en');
  host.style.cssText =
    'all:initial!important;display:block!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;isolation:isolate!important;visibility:visible!important;opacity:1!important;transform:none!important;direction:ltr!important;color-scheme:normal!important';
  const style = new CSSStyleSheet();
  style.replaceSync(String.raw`
    :host {
      all: initial;
      direction: ltr;
      color-scheme: light;
      --red: #d52219;
      --ink: #19191b;
      --lift: 0 2px 6px #0001, 0 6px 22px #0002;
      --display: 'Arial Black', 'Helvetica Neue', Arial, sans-serif;
    }
    * {
      box-sizing: border-box;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    [hidden] {
      display: none !important;
    }
    #shell,
    dialog {
      font:
        700 14px/1.3 -apple-system,
        BlinkMacSystemFont,
        'Helvetica Neue',
        Arial,
        sans-serif;
      letter-spacing: -0.02em;
      color: var(--ink);
      text-align: left;
      accent-color: var(--red);
    }
    #shell,
    #scene {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    #shell {
      pointer-events: none;
      overflow: hidden;
    }
    #scene,
    header,
    footer,
    #panel,
    dialog {
      pointer-events: auto;
    }
    #scene {
      cursor: crosshair;
      touch-action: pan-y;
      outline: none;
    }
    #shell.frozen #scene {
      touch-action: none;
    }
    #shell.browse #scene,
    #shell.snapshot #scene {
      pointer-events: none;
    }
    #shell.snapshot,
    #shell.browse header,
    #shell.browse footer,
    #shell.browse #hint,
    #shell.browse #panel {
      visibility: hidden;
    }
    #shell.clean :is(header, footer, #panel, #hint, #toast),
    #shell.recording .tools > :not(#clear),
    #shell.recording #hint {
      display: none !important;
    }
    #shell.clean #scene {
      cursor: none;
    }
    button,
    a,
    select {
      color: inherit;
      font: inherit;
      letter-spacing: inherit;
      text-decoration: none;
      background: none;
      border: 0;
      border-radius: 8px;
      padding: 0;
      cursor: pointer;
      touch-action: manipulation;
    }
    button,
    a,
    header,
    .tools,
    footer,
    dialog div {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      white-space: nowrap;
    }
    button:active,
    a:active {
      transform: scale(0.97);
    }
    :focus-visible {
      outline: 3px solid var(--red);
      outline-offset: 3px;
    }
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      width: 20px;
      height: 20px;
      flex: none;
    }
    header,
    footer,
    #hint,
    #toast,
    #panel {
      position: fixed;
    }
    header {
      top: 16px;
      right: 16px;
      gap: 9px;
    }
    .tools,
    #record {
      background: white;
      border-radius: 11px;
      box-shadow: var(--lift);
    }
    .tools {
      padding: 4px;
      gap: 1px;
    }
    #logo {
      font: italic 1000 23px/1 var(--display);
      letter-spacing: -0.075em;
      transform: rotate(-6deg) skewX(-5deg);
      color: var(--red);
      margin: 0 11px 0 9px;
    }
    .tools button {
      width: 40px;
      height: 40px;
    }
    .tools #freeze {
      width: auto;
      padding: 0 12px;
    }
    #record,
    .tools button[aria-expanded='true'],
    .tools button[aria-pressed='true'],
    .tools button:hover {
      color: white;
      background: var(--red);
    }
    #record {
      height: 48px;
      min-width: 107px;
      padding: 0 18px;
      font-size: 15px;
    }
    #dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: white;
    }
    #record.on {
      background: var(--ink);
    }
    #record.on #dot {
      border-radius: 2px;
      background: #ff5344;
    }
    #bar,
    #hint,
    #toast {
      left: 50%;
      transform: translateX(-50%);
    }
    #bar {
      bottom: max(22px, env(safe-area-inset-bottom));
      gap: 8px;
      pointer-events: none;
    }
    #bar button {
      flex-direction: column;
      justify-content: end;
      gap: 2px;
      width: 98px;
      height: 100px;
      pointer-events: auto;
    }
    #bar canvas {
      width: 66px;
      height: 66px;
      filter: drop-shadow(0 4px 5px #0005);
      transform: scale(0.85) rotate(7deg);
      transition: transform 0.18s ease-out;
    }
    #bar span {
      font-weight: 800;
      font-size: 16px;
      letter-spacing: -0.035em;
      background: white;
      box-shadow: var(--lift);
      border-radius: 4px;
      padding: 4px 12px;
    }
    #bar button[aria-pressed='true'] canvas {
      transform: rotate(-6deg) scale(1.12) translateY(-4px);
    }
    #bar button[aria-pressed='true'] span {
      color: white;
      background: var(--red);
      transform: rotate(-4deg);
    }
    @media (hover: hover) {
      #bar button[aria-pressed='false']:hover canvas {
        transform: translateY(-4px) rotate(-4deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      #bar canvas {
        transition: none;
      }
    }
    #hint,
    #toast {
      bottom: 141px;
      text-align: center;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.35;
      padding: 9px 14px;
      border-radius: 9px;
      background: white;
      color: var(--ink);
      box-shadow: var(--lift);
      width: max-content;
      max-width: 92vw;
      pointer-events: none;
    }
    #toast {
      bottom: auto;
      top: 20%;
      background: var(--ink);
      color: white;
    }
    #panel,
    dialog {
      background: white;
      border: 0;
      border-radius: 16px;
      box-shadow: 0 14px 52px #0004;
      overflow: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
    }
    #panel {
      z-index: 5;
      top: 74px;
      right: 16px;
      width: min(352px, calc(100vw - 32px));
      max-height: calc(100dvh - 90px);
      padding: 16px 21px 18px;
    }
    #ptitle {
      font-size: 21px;
      letter-spacing: -0.04em;
    }
    .line,
    .control {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 2px 10px;
    }
    #qualityGroup {
      display: grid;
      gap: 11px;
      margin: 12px 0 16px;
    }
    .qualityRow {
      display: grid;
      grid-template-columns: 42px minmax(0, 1fr) auto;
      align-items: center;
      gap: 2px 10px;
    }
    .qualityRow canvas {
      grid-row: span 2;
      width: 42px;
      height: 42px;
    }
    #photoPreview {
      border-radius: 6px;
    }
    .qualityRow input {
      grid-column: 2/-1;
    }
    input[type='range'] {
      margin: 0;
      width: 100%;
      height: 20px;
      cursor: pointer;
      touch-action: pan-y;
    }
    output {
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }
    #packNote,
    #note,
    #freezeTip,
    dialog p {
      font:
        500 13px/1.4 -apple-system,
        BlinkMacSystemFont,
        'Helvetica Neue',
        Arial,
        sans-serif;
      color: #505054;
      margin: 0;
    }
    .control {
      margin: 9px 0;
    }
    #panel button,
    #panel select,
    #back,
    .white {
      background: #efeff0;
      padding: 9px 14px;
    }
    #panel #closepanel {
      padding: 8px;
      background: none;
    }
    #panel #closepanel:hover {
      color: var(--red);
    }
    #panel select {
      max-width: 55%;
    }
    #panel button:hover,
    #panel select:hover,
    #back:hover,
    .white:hover,
    #record:hover {
      background: #ad1510;
      color: white;
    }
    #resetfx {
      flex: 1;
    }
    #panel .actions {
      margin: 12px 0;
    }
    #freezeTip button {
      display: block;
      width: 100%;
      font-weight: 700;
      color: var(--ink);
      margin-top: 8px;
    }
    .videoopt label {
      cursor: pointer;
      min-height: 32px;
    }
    #onlyshots {
      appearance: none;
      margin: 0;
      width: 36px;
      height: 21px;
      background: #b9b9be;
      cursor: pointer;
      padding: 3px;
      border-radius: 20px;
    }
    #onlyshots:before {
      content: '';
      display: block;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      background: #fff;
    }
    #onlyshots:checked {
      background: var(--red);
    }
    #onlyshots:checked:before {
      transform: translateX(15px);
    }
    .maker {
      display: block;
      margin-top: 16px;
      font: italic 1000 12px/1.2 var(--display);
      color: var(--red);
      letter-spacing: -0.03em;
    }
    dialog {
      position: fixed;
      width: min(95vw, 720px);
      max-width: 95vw;
      max-height: 92dvh;
      margin: auto;
      padding: 22px;
      text-align: center;
    }
    dialog strong {
      font: italic 1000 24px/1.1 var(--display);
      letter-spacing: -0.045em;
    }
    dialog::backdrop {
      background: #0009;
    }
    video {
      display: block;
      width: 100%;
      max-height: 58vh;
      object-fit: contain;
      background: black;
      border-radius: 10px;
      margin: 16px auto;
    }
    #clip .white {
      background: var(--red);
      color: white;
    }
    #clip .white:hover {
      background: #ad1510;
    }
    #clip p {
      margin: 18px 0;
    }
    @media (max-width: 550px), (max-height: 520px) {
      header {
        top: 10px;
        right: 10px;
        gap: 6px;
      }
      .tools button {
        width: 36px;
        height: 36px;
      }
      .tools #freeze {
        width: 36px;
        padding: 0;
      }
      #freezeLabel,
      #recLabel {
        display: none;
      }
      #record {
        min-width: 44px;
        width: 44px;
        height: 44px;
        padding: 0;
      }
      #bar {
        bottom: 14px;
        gap: 4px;
      }
      #bar canvas {
        width: 49px;
        height: 49px;
      }
      #bar button {
        width: 86px;
        height: 78px;
      }
      #bar span {
        font-size: 14px;
        padding: 3px 9px;
      }
      #hint {
        bottom: 104px;
      }
      #panel {
        top: 62px;
        right: 10px;
        max-height: calc(100dvh - 72px);
        width: min(352px, calc(100vw - 20px));
        padding: 12px 16px;
      }
    }
    @media (max-width: 345px) {
      #logo {
        display: none;
      }
    }
  `);
  root.adoptedStyleSheets = [style];
  root.innerHTML = String.raw`
    <main id="shell">
      <canvas id="scene" tabindex="-1" aria-label="Click or hold to throw"></canvas>
      <header>
        <div class="tools" role="group" aria-label="Slop tools">
          <span id="logo">Slop!</span>
          <button id="freeze" title="Freeze the visible page for filters" aria-label="Toggle freeze frame">
            <svg viewBox="0 0 24 24"><path d="M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5M10 9v6m4-6v6" /></svg
            ><span id="freezeLabel">Freeze</span>
          </button>
          <button
            id="settings"
            title="Settings"
            aria-label="Settings"
            aria-expanded="false"
            aria-controls="panel"
          >
            <svg viewBox="0 0 24 24">
              <path d="M3 7h3m5 0h10M3 17h10m5 0h3" />
              <circle cx="8.5" cy="7" r="2.5" />
              <circle cx="15.5" cy="17" r="2.5" />
            </svg>
          </button>
          <button id="sound" class="round" title="Mute (M)" aria-label="Mute"></button>
          <button id="clear" class="round" title="Clear splats (C)" aria-label="Clear splats">
            <svg viewBox="0 0 24 24"><path d="M3 11A9 9 0 1 1 5 18 M3 4V11H10" /></svg>
          </button>
          <button class="round" id="quit" aria-label="Exit Slop" title="Exit Slop (Esc)">
            <svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5" /></svg>
          </button>
        </div>
        <button id="record" aria-label="Record this tab">
          <span id="dot"></span><span id="recLabel">Record</span>
        </button>
      </header>
      <section id="panel" aria-labelledby="ptitle" hidden>
        <div class="line">
          <strong id="ptitle">Settings</strong
          ><button class="round" id="closepanel" aria-label="Close settings">
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6" /></svg>
          </button>
        </div>
        <div id="qualityGroup">
          <div class="qualityRow">
            <canvas id="snowPreview" width="100" height="100" aria-hidden="true"></canvas
            ><label for="snowQuality">Snowball quality</label
            ><output id="snowQualityv" for="snowQuality">38%</output
            ><input type="range" min="1" max="100" step="1" value="38" id="snowQuality" />
          </div>
          <div class="qualityRow">
            <canvas id="tomatoPreview" width="100" height="100" aria-hidden="true"></canvas
            ><label for="tomatoQuality">Tomato quality</label
            ><output id="tomatoQualityv" for="tomatoQuality">38%</output
            ><input type="range" min="1" max="100" step="1" value="38" id="tomatoQuality" />
          </div>
          <small id="packNote">Snowball and tomato quality also apply to splats and particles.</small>
        </div>
        <div id="freezeTip">
          Freeze the visible page to adjust image quality, dithering and color.<button id="capture">
            Freeze this view
          </button>
        </div>
        <div id="fx" hidden>
          <div class="qualityRow" style="margin-top: 12px">
            <canvas id="photoPreview" width="100" height="100" aria-hidden="true"></canvas
            ><label for="quality">Page quality</label><output id="qualityv" for="quality">38%</output
            ><input type="range" min="1" max="100" step="1" value="38" id="quality" />
          </div>
          <div class="control">
            <label for="dither">Dithering</label><output id="ditherv" for="dither">Off</output
            ><input id="dither" type="range" min="0" max="100" step="1" value="0" />
          </div>
          <div id="pattern" hidden>
            <div class="line">
              <label for="method">Pattern</label
              ><select id="method">
                <option value="ordered">Ordered</option>
                <option value="diffuse">Diffusion</option>
              </select>
            </div>
            <div class="control">
              <label for="dotSize">Dot size</label><output id="dotSizev" for="dotSize">4 px</output
              ><input id="dotSize" type="range" min="1" max="12" value="4" />
            </div>
          </div>
          <div class="control">
            <label for="grain">Noise</label><output id="grainv" for="grain">0%</output
            ><input id="grain" type="range" min="0" max="100" step="5" value="0" />
          </div>
          <div class="control">
            <label for="color">Saturation</label><output id="colorv" for="color">100%</output
            ><input id="color" type="range" min="0" max="250" step="5" value="100" />
          </div>
        </div>
        <div class="line actions"><button id="resetfx">Reset</button></div>
        <div class="videoopt">
          <label class="line">Record without splats<input type="checkbox" id="onlyshots" /></label>
          <p id="note">Record captures this tab and Slop sounds. Press R to stop.</p>
        </div>
        <small class="maker">Slop! · Made by victorxva</small>
      </section>

      <div id="hint">Click to throw. Hold to keep throwing.</div>
      <div hidden role="status" id="toast"></div>
      <footer id="bar">
        <button id="ice" aria-pressed="true" title="Snowball (1)">
          <canvas id="snow" width="100" height="100"></canvas><span>Snowball</span>
        </button>
        <button id="red" aria-pressed="false" title="Tomato (2)">
          <canvas id="tomato" width="100" height="100"></canvas><span>Tomato</span>
        </button>
      </footer>
    </main>
    <dialog id="clip" aria-labelledby="clipTitle">
      <strong id="clipTitle">Your video</strong>
      <p id="sizeNote" hidden>Recording stopped to limit memory use. Save your video before closing.</p>
      <p id="playError" hidden>Preview unavailable here. You can still save the clip.</p>
      <video id="replay" playsinline controls></video>
      <div><button id="back">Close</button><a class="white" id="save">Save video</a></div>
    </dialog>
  `;
  (document.fullscreenElement || document.documentElement).append(host);
  const $ = (id) => root.getElementById(id),
    rand = Math.random,
    R = Math.round,
    clamp = (v, l, h) => Math.max(l, Math.min(v, h));
  const screenCanvas = $('scene'),
    ctx = screenCanvas.getContext('2d', { alpha: true }),
    shell = $('shell');
  // The host belongs to the page DOM. Stop if it is removed or moved to another document.
  const hostObserver = new MutationObserver(() => {
    if (!host.isConnected || host.ownerDocument !== document) dispose();
    else if (host.parentNode !== observedParent) observeHost();
  });
  let observedParent;
  function observeHost() {
    hostObserver.disconnect();
    observedParent = host.parentNode;
    hostObserver.observe(observedParent, { childList: true });
    if (observedParent !== document.documentElement)
      hostObserver.observe(document.documentElement, { childList: true });
  }
  observeHost();
  function present() {
    return (
      !dead && host.isConnected && host.ownerDocument === document && !!chrome.runtime.id && !document.hidden
    );
  }
  function permitted(mode) {
    if (!present() || cancelled) return false;
    if (mode === 'freeze') return busy && !frozen;
    return starting && (mode === 'encoder' || (mode === 'video' && !frozen));
  }
  const send = async (mode, extra = {}) => {
    let reply = await chrome.runtime.sendMessage({ mode, ...extra });
    if (!reply || reply.error) throw Error(reply?.error || 'Reload the page and try again.');
    return reply.data;
  };
  function badge(state) {
    send('badge', { state }).catch(() => {});
  }
  async function decode(data) {
    const part = data.slice(data.indexOf(',') + 1);
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(part)
      : Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
    return createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  }
  let sheets = [],
    photo;
  const tile = (w, h) => {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const art = [[], [], [], []],
    paper = tile(1, 1),
    g = ctx,
    paperCtx = paper.getContext('2d', { alpha: false });
  function makeArt() {
    for (let k = 0; k < 4; k++) {
      let sheet = sheets[k],
        pitch = sheet.width / (k === 2 ? 4 : 3);
      for (let i = 0; i < (k === 2 ? 8 : 9); i++) {
        let n = k < 2 ? 3 : 4,
          sz = k < 2 ? 112 : k === 2 ? 156 : 320,
          c = tile(sz, sz),
          p = c.getContext('2d');
        p.imageSmoothingQuality = 'high';
        if (k < 2) {
          let cx = [218, 626, 1037][i % 3],
            cy = [224, 631, 1041][Math.floor(i / 3)];
          p.drawImage(sheet, cx - 189, cy - 189, 378, 378, 0, 0, sz, sz);
        } else if (k === 3) {
          p.drawImage(sheet, (i % 3) * pitch, Math.floor(i / 3) * pitch, pitch, pitch, 0, 0, sz, sz);
        } else {
          let x = R((i % n) * pitch),
            y = R((Math.floor(i / n) + (k === 3 ? 2 : 0)) * pitch);
          p.shadowColor = '#210d0366';
          p.shadowOffsetY = 3;
          p.shadowBlur = 6;
          p.drawImage(sheet, x, y, 313, 313, 0, 0, sz, sz);
        }
        art[k].push(c);
      }
    }
    for (let i = 0; i < 2; i++)
      $(i ? 'tomato' : 'snow')
        .getContext('2d')
        .drawImage(art[i][4], 0, 0, 100, 100);
  }
  const bags = [[], [], [], []],
    previous = [-1, -1, -1, -1];
  function nextIndex(k) {
    let pool = bags[k];
    if (!pool.length) {
      for (let i = 0; i < art[k].length; i++) pool.push(i);
      for (let i = pool.length - 1; i > 0; i--) {
        let j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      if (pool.at(-1) === previous[k]) pool.unshift(pool.pop());
    }
    return (previous[k] = pool.pop());
  }
  let W,
    H,
    D,
    scale,
    ox,
    oy,
    ready = false,
    base;
  let held = null,
    mx,
    my,
    shots = [],
    splats = [],
    bits = [],
    last = -1000,
    kind = 0,
    muted = false,
    rec = null,
    stream,
    ac,
    master,
    noise;
  function layout() {
    const w = innerWidth,
      h = innerHeight;
    if (!w || !h) return;
    invalidateMarks();
    const density = Math.min(
      Math.max(1, devicePixelRatio),
      1920 / Math.max(w, h),
      Math.sqrt(2073600 / (w * h)),
    );
    W = 2 * Math.max(1, R((w * density) / 2));
    H = 2 * Math.max(1, R((h * density) / 2));
    D = Math.min(W, H);
    if (screenCanvas.width !== W) screenCanvas.width = W;
    if (screenCanvas.height !== H) screenCanvas.height = H;
    if (frozen) renderPhoto();
    else liveOffset();
  }
  function liveOffset() {
    scale = W / innerWidth;
    ox = -scrollX * scale;
    oy = -scrollY * scale;
  }
  function renderPhoto() {
    if (!frozen || !photo) return;
    if (paper.width !== W) paper.width = W;
    if (paper.height !== H) paper.height = H;
    scale = Math.max(W / photo.width, H / photo.height);
    ox = (W - photo.width * scale) * 0.5;
    oy = (H - photo.height * scale) * 0.5;
    paperCtx.drawImage(photo, ox, oy, photo.width * scale, photo.height * scale);
    filterPhoto();
  }
  function restorePoints(old) {
    invalidateMarks();
    for (const m of splats) {
      m.x = (old.x + m.x * old.scale - ox) / scale;
      m.y = (old.y + m.y * old.scale - oy) / scale;
      m.r *= old.scale / scale;
      if (!m.k) m.originalRadius *= old.scale / scale;
    }
  }
  function releaseSnapshot() {
    cancelAnimationFrame(filterFrame);
    for (const canvas of [paper, field, dots, print]) canvas.width = canvas.height = 1;
    $('photoPreview').getContext('2d').clearRect(0, 0, 100, 100);
  }
  function controls() {
    const taking = Boolean(rec) || starting;
    shell.classList.toggle('clean', hidden || busy || (taking && !frozen));
    shell.classList.toggle('recording', taking && frozen);
    $('record').classList.toggle('on', taking);
    $('recLabel').textContent = taking ? 'Stop' : 'Record';
    $('record').setAttribute('aria-label', taking ? 'Stop recording' : 'Record this tab');
    shell.classList.toggle('browse', passing && !frozen && !rec);
    shell.classList.toggle('frozen', frozen);
    $('freeze').setAttribute('aria-pressed', String(frozen));
    $('freeze').title = frozen ? 'Return to the live page' : 'Freeze the visible page for filters';
    $('freezeLabel').textContent = frozen ? 'Go live' : 'Freeze';
    $('record').title = taking
      ? 'Stop recording (R)'
      : frozen
        ? 'Record this frame and your throws (R)'
        : 'Record the live tab and throws (R)';
    $('fx').hidden = !frozen;
    $('freezeTip').hidden = frozen;
  }
  async function toggleFreeze() {
    if (!ready || busy || rec || starting || !present()) return;
    panel(false);
    held = null;
    passing = false;
    if (frozen) {
      const old = { scale, x: ox, y: oy };
      frozen = false;
      liveOffset();
      restorePoints(old);
      photo?.close();
      photo = null;
      base = null;
      releaseSnapshot();
      controls();
      wake();
      return;
    }
    cancelled = false;
    busy = true;
    controls();
    shell.classList.add('snapshot');
    try {
      await nextPaint();
      if (!permitted('freeze')) return;
      const data = await send('freeze');
      if (!permitted('freeze')) return;
      const img = await decode(data);
      if (!permitted('freeze')) {
        img.close();
        return;
      }
      liveOffset();
      const old = { scale, x: ox, y: oy };
      photo = img;
      frozen = true;
      renderPhoto();
      restorePoints(old);
    } catch (e) {
      if (!dead) toast('Could not freeze this page. Keep the tab active and try again.');
    } finally {
      busy = false;
      shell.classList.remove('snapshot');
      controls();
      wake();
    }
  }
  const nextPaint = () =>
    new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 65))),
    );
  const field = tile(1, 1),
    filterCtx = field.getContext('2d', { alpha: false, willReadFrequently: true });
  let filterFrame;
  function syncFx() {
    for (const id of ['quality', 'grain', 'color', 'dither']) $(id + 'v').textContent = $(id).value + '%';
    $('pattern').hidden = +$('dither').value === 0;
    if ($('pattern').hidden) $('ditherv').textContent = 'Off';
    $('dotSizev').textContent = $('dotSize').value + ' px';
    cancelAnimationFrame(filterFrame);
    if (ready && frozen)
      filterFrame = requestAnimationFrame(() => {
        filterPhoto();
        wake();
      });
  }
  $('resetfx').onclick = () => {
    for (let k = 0; k < 2; k++) {
      $(qualityIDs[k]).value = $(qualityIDs[k]).defaultValue;
      updateProjectile(k);
    }
    $('quality').value = $('quality').defaultValue;
    $('dither').value = 0;
    $('dotSize').value = 4;
    $('method').value = 'ordered';
    $('grain').value = 0;
    $('color').value = 100;
    syncFx();
  };
  for (const id of ['quality', 'dither', 'dotSize', 'method', 'grain', 'color']) $(id).oninput = syncFx;
  $('onlyshots').onchange = () => {
    $('note').textContent = $('onlyshots').checked
      ? 'Only the throws will appear over the page. Press R to stop.'
      : 'Record captures this tab and Slop sounds. Press R to stop.';
  };
  const dots = tile(1, 1),
    ink = dots.getContext('2d', { alpha: false, willReadFrequently: true }),
    print = tile(1, 1),
    composite = print.getContext('2d', { alpha: false });
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function halftone(amount) {
    const size = +$('dotSize').value,
      w = (dots.width = Math.ceil(W / size)),
      h = (dots.height = Math.ceil(H / size));
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(field, 0, 0, w, h);
    const img = ink.getImageData(0, 0, w, h),
      a = img.data;
    if ($('method').value === 'ordered') {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const threshold = bayer[(y & 3) * 4 + (x & 3)] * 16 + 8,
            i = (y * w + x) * 4;
          for (let j = 0; j < 3; j++) a[i + j] = a[i + j] >= threshold ? 255 : 0;
        }
    } else {
      // Serpentine Floyd–Steinberg. Keep the error in floating point until each pixel is processed.
      let line = new Float32Array((w + 2) * 3),
        next = line.slice();
      for (let y = 0; y < h; y++) {
        let step = y & 1 ? -1 : 1;
        for (let x = step === 1 ? 0 : w - 1; x >= 0 && x < w; x += step) {
          let i = (y * w + x) * 4,
            loc = (x + 1) * 3;
          for (let j = 0; j < 3; j++) {
            let p = loc + j,
              v = a[i + j] + line[p],
              q = v >= 127.5 ? 255 : 0,
              e = (v - q) / 16;
            a[i + j] = q;
            line[p + step * 3] += 7 * e;
            next[p - step * 3] += 3 * e;
            next[p] += 5 * e;
            next[p + step * 3] += e;
          }
        }
        [next, line] = [line, next];
        next.fill(0);
      }
    }
    ink.putImageData(img, 0, 0);
    if (print.width !== W || print.height !== H) {
      print.width = W;
      print.height = H;
    }
    composite.drawImage(field, 0, 0, W, H);
    composite.save();
    composite.imageSmoothingEnabled = false;
    composite.globalAlpha = amount;
    composite.drawImage(dots, 0, 0, w * size, h * size);
    composite.restore();
    return print;
  }
  function filterPhoto() {
    const n = +$('dither').value / 100,
      amount = +$('grain').value * 0.78,
      saturation = +$('color').value * 0.01,
      factor = 0.035 + (0.965 * (Number($('quality').value) - 1)) / 99;
    if (!n && !amount && saturation === 1 && factor === 1) {
      base = paper;
      previewPhoto();
      return;
    }
    const fw = Math.max(1, R(W * factor)),
      fh = Math.max(1, R(H * factor));
    if (field.width !== fw) field.width = fw;
    if (field.height !== fh) field.height = fh;
    filterCtx.imageSmoothingQuality = 'high';
    filterCtx.drawImage(paper, 0, 0, fw, fh);
    if (amount || saturation !== 1) {
      const image = filterCtx.getImageData(0, 0, fw, fh),
        data = image.data;
      let hash = 22;
      for (let i = 0; i < data.length; i += 4) {
        hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
        let bias =
          (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * (1 - saturation) +
          amount * (hash / 4294967296 - 0.5);
        for (let j = 0; j < 3; j++) data[i + j] = bias + saturation * data[i + j];
      }
      filterCtx.putImageData(image, 0, 0);
    }
    base = n ? halftone(n) : field;
    previewPhoto();
  }
  function previewPhoto() {
    let p = $('photoPreview').getContext('2d'),
      size = Math.min(base.width, base.height);
    p.drawImage(base, (base.width - size) / 2, (base.height - size) / 2, size, size, 0, 0, 100, 100);
  }

  const originals = [[], []],
    textures = [[], []],
    dimensions = [320, 320],
    snowDebris = [];
  const qualityIDs = ['snowQuality', 'tomatoQuality'],
    previewIDs = ['snowPreview', 'tomatoPreview'];
  function reduced(src, w) {
    if (w >= src.width) return src;
    const out = tile(w, w),
      p = out.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.drawImage(src, 0, 0, w, w);
    return out;
  }
  const pending = [0, 0];
  function updateProjectile(k) {
    const name = qualityIDs[k],
      percent = Number($(name).value);
    $(name + 'v').textContent = percent + '%';
    if (!originals[k].length) return;
    invalidateMarks();
    const t = (percent - 1) / 99;
    const size = (dimensions[k] = Math.round(7 + 313 * (0.3 * t + 0.7 * t * t)));
    textures[k] = originals[k].map((img) => reduced(img, size));
    for (const mark of splats) if (mark.k === k) mark.view = reduced(mark.patch, size);
    const p = $(previewIDs[k]).getContext('2d');
    p.clearRect(0, 0, 100, 100);
    p.drawImage(textures[k][5], 0, 0, 100, 100);
  }
  qualityIDs.forEach(
    (name, k) =>
      ($(name).oninput = () => {
        $(name + 'v').textContent = $(name).value + '%';
        cancelAnimationFrame(pending[k]);
        pending[k] = requestAnimationFrame(() => updateProjectile(k));
      }),
  );
  function initProjectiles() {
    for (let kind = 0; kind <= 1; kind++)
      for (let i = 0; i < 9; i++) {
        const image = tile(320, 320),
          p = image.getContext('2d');
        p.imageSmoothingQuality = 'high';
        p.drawImage(
          sheets[kind],
          [218, 626, 1037][i % 3] - 189,
          [224, 631, 1041][Math.floor(i / 3)] - 189,
          378,
          378,
          0,
          0,
          320,
          320,
        );
        originals[kind].push(image);
        if (kind) continue;
        let group = [];
        for (let j = 0; j < 7; j++) {
          let c = tile(48, 48),
            k = c.getContext('2d');
          k.save();
          k.beginPath();
          for (let z = 0; z < 33; z++) {
            let a = (z * 6.283) / 33,
              r = 15 + rand() * 6 + 2 * Math.cos(a * 4 + j);
            k.lineTo(24 + r * Math.cos(a), 24 + r * Math.sin(a) * 0.89);
          }
          k.closePath();
          k.clip();
          k.drawImage(image, 58 + rand() * 109, 60 + rand() * 112, 95, 95, 0, 0, 48, 48);
          let light = k.createLinearGradient(10, 6, 36, 43);
          light.addColorStop(0, '#ffffffcd');
          light.addColorStop(0.52, '#f1f8ff30');
          light.addColorStop(1, '#33486aa8');
          k.fillStyle = light;
          k.fillRect(0, 0, 48, 48);
          k.restore();
          group.push(c);
        }
        snowDebris.push(group);
      }
    updateProjectile(0);
    updateProjectile(1);
  }

  function breakSnow(s, m, t) {
    const r = s.r,
      unit = r / 64,
      pieces = snowDebris[s.variant],
      bias = m.ax * 0.18;
    const texture = () => pieces[Math.floor(rand() * pieces.length)];
    // The dense centre stays attached. The outer crust crumbles in two stages.
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2,
        l = 0.41 + 0.26 * rand(),
        x = Math.cos(a) * l,
        y = Math.sin(a) * l;
      const fall = i < 8 && y > -0.3;
      m.crust.push({
        x,
        y,
        w: 0.04 + rand() ** 2 * 0.135,
        spin: rand() * 1.5 - 0.75,
        sprite: texture(),
        delay: fall ? 0.12 + rand() * 0.78 : Infinity,
        side: (rand() - 0.5) * 0.8,
        turn: (rand() - 0.5) * 9,
      });
    }
    // Dense chunks travel farther than powder. Small grains lose speed quickly.
    for (let i = 0; i < 168; i++) {
      let a = rand() * Math.PI * 2,
        dx = Math.cos(a),
        dy = Math.sin(a),
        z = rand(),
        distance = r * (0.26 + rand() * 0.52);
      let chunk = i < 16,
        medium = i < 46 && !chunk,
        velocity = r * (chunk ? 3 + rand() * 6 : medium ? 5 + rand() * 9 : 8 + rand() * 16);
      let size = chunk
        ? r * (0.087 + 0.16 * z)
        : medium
          ? r * (0.028 + 0.064 * z)
          : Math.max(0.7 * unit, r * (0.008 + 0.035 * z * z));
      bits.push({
        k: 0,
        t: t + rand() * 22,
        x: s.x + dx * distance,
        y: s.y + dy * distance,
        vx: velocity * (dx + bias),
        vy: velocity * (dy - 0.14 + m.ay * 0.1),
        drag: chunk ? 1.5 : medium ? 3.5 : 6 + rand() * 5,
        gravity: r * (chunk ? 33 : medium ? 25 : 6 + rand() * 10),
        size,
        life: chunk ? 0.56 + rand() * 0.43 : medium ? 0.38 + rand() * 0.37 : 0.13 + rand() * 0.32,
        texture: chunk || medium ? texture() : null,
        opacity: chunk ? 1 : 0.56 + rand() * 0.44,
        rot: rand() * 3,
        spin: rand() * 17 - 8,
        near: rand() * 0.6,
      });
    }
  }
  function snowFlight(b, dt, g) {
    if (dt < 0) return;
    let v = Math.exp(-dt * b.drag),
      d = (1 - v) / b.drag;
    let x = b.x + b.vx * d,
      y = b.y + b.vy * d + ((dt - d) * b.gravity) / b.drag;
    let r = b.size * (1 + b.near * dt);
    g.globalAlpha = b.opacity * clamp((b.life - dt) / 0.15, 0, 1);
    if (b.texture) {
      g.save();
      g.translate(x, y);
      g.rotate(b.rot + b.spin * dt);
      g.drawImage(b.texture, -r, -r, r * 2, r * 2);
      g.restore();
    } else {
      g.strokeStyle = '#faffff';
      g.lineCap = 'round';
      g.lineWidth = r * 1.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - b.vx * v * 0.006, y - (b.vy * v + b.gravity * d) * 0.006);
      g.stroke();
    }
  }
  function snowContact(m, dt, r, g) {
    let hit = clamp(dt / 0.08, 0, 1),
      release = 1 - (1 - hit) ** 3;
    let stretch = Math.sin(hit * Math.PI),
      a = m.direction;
    g.save();
    g.rotate(a);
    g.scale(0.59 + 0.41 * release + 0.04 * stretch, 0.59 + 0.41 * release + 0.11 * stretch);
    g.rotate(-a);
    g.save();
    g.rotate(m.a);
    g.scale(m.skew, 1);
    g.drawImage(m.view, -r, -r, 2 * r, 2 * r);
    g.restore();
    for (let b of m.crust) {
      let age = Math.max(0, dt - b.delay);
      if (age > 0.62) continue;
      const size = r * b.w;
      g.save();
      g.translate(r * (b.x + b.side * age), r * (b.y + age * 0.3 + age * 7 * age));
      g.rotate(b.spin + b.turn * age);
      if (age > 0) g.globalAlpha = Math.min(1, (0.62 - age) * 5);
      g.drawImage(b.sprite, -size, -size, size * 2, size * 2);
      g.restore();
    }
    g.restore();
    if (dt < 0.062) {
      const rr = m.originalRadius * scale;
      g.save();
      g.globalAlpha = (1 - dt / 0.062) ** 1.5;
      g.rotate(a);
      g.scale(1 - 0.13 * hit, 1 + 0.28 * hit);
      g.rotate(m.endAngle - a);
      g.drawImage(textures[0][m.source], -rr, -rr, rr * 2, rr * 2);
      g.restore();
    }
    if (dt < 0.21) {
      let v = dt / 0.21,
        width = r * (0.38 + v * 1.65);
      let mist = g.createRadialGradient(0, 0, 0.14 * width, 0, 0, width);
      mist.addColorStop(0, '#fcfdff00');
      mist.addColorStop(0.45, '#ebf5ff');
      mist.addColorStop(1, '#ebf5ff00');
      g.save();
      g.globalAlpha = 0.27 * (1 - v);
      g.fillStyle = mist;
      g.fillRect(-width, -width, width * 2, width * 2);
      g.restore();
    }
  }

  const samples = art.map(() => []);
  function pixels(k, i) {
    let c = art[k][i];
    return (samples[k][i] ??= c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
  }
  function crushed(shot, pattern) {
    const c = tile(320, 320),
      p = c.getContext('2d'),
      src = art[3][pattern];
    p.save();
    p.translate(160, 160);
    p.beginPath();
    for (let j = 0; j < 90; j++) {
      const a = (j * 2 * Math.PI) / 90,
        r = 80 + Math.sin(7 * a) * 5 + rand() * 7;
      p.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    p.closePath();
    p.clip();
    p.fillStyle = '#b1260a';
    p.fillRect(-94, -94, 188, 188);
    p.rotate(shot.angle + shot.spin);
    p.drawImage(originals[1][shot.variant], -117, -118, 234, 236);
    p.restore();
    p.drawImage(src, 0, 0, 320, 320);
    return c;
  }
  function beadSprite(seed) {
    const c = tile(48, 48),
      p = c.getContext('2d');
    let color = p.createRadialGradient(17, 11, 1, 24, 24, 21);
    color.addColorStop(0, seed ? '#fff5b4' : '#ffb239');
    color.addColorStop(0.45, seed ? '#f4c559' : '#f64d0acc');
    color.addColorStop(0.83, seed ? '#bc7527' : '#ce2b05ee');
    color.addColorStop(1, seed ? '#965116' : '#822100c0');
    p.fillStyle = color;
    p.beginPath();
    p.arc(24, 24, 21, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = '#fff9';
    p.beginPath();
    p.ellipse(15, 13, 6, 2.4, -0.78, 0, Math.PI * 2);
    p.fill();
    return c;
  }
  const juice = beadSprite(false),
    seedDrop = beadSprite(true);
  function spatter(m) {
    // Keep fine spray detail at full quality without reserving a 576px texture on small displays.
    const size = clamp(Math.ceil(D * 0.65), 192, 576);
    const canvas = tile(size, size),
      p = canvas.getContext('2d');
    p.translate(size / 2, size / 2);
    p.scale(size * 0.1875, size * 0.1875);
    for (let i = 0; i < 17; i++) {
      p.save();
      p.rotate(rand() * Math.PI * 2);
      let length = 0.66 + rand() ** 2 * 0.72,
        tip = 0.014 + rand() * 0.028,
        bend = (rand() - 0.5) * 0.11;
      p.fillStyle = 'rgba(236,65,4,' + (0.34 + rand() * 0.31) + ')';
      p.beginPath();
      p.moveTo(0.31, -0.17);
      p.bezierCurveTo(0.64, -0.05, length - 0.22, bend - 0.018, length, bend - tip * 0.37);
      p.lineTo(length, bend + tip * 0.4);
      p.bezierCurveTo(length - 0.21, bend + 0.012, 0.59, 0.048, 0.29, 0.15);
      p.fill();
      p.drawImage(juice, length - tip, bend - tip, 2 * tip, 2 * tip);
      p.restore();
    }
    for (let i = 0; i < 92; i++) {
      let a = rand() * 6.283,
        d = 0.64 + rand() ** 2 * 1.41,
        x = Math.cos(a) * d + m.ax * 0.19,
        y = Math.sin(a) * d + m.ay * 0.19,
        w = 0.006 + rand() ** 3 * 0.038,
        h = w * (1 + rand() * 1.25);
      p.save();
      p.translate(x, y);
      p.rotate(a);
      p.globalAlpha = 0.54 + rand() * 0.46;
      p.drawImage(i % 14 ? juice : seedDrop, -h, -w, 2 * h, 2 * w);
      p.restore();
    }
    return canvas;
  }
  function burst(s, m, t) {
    m.spray = spatter(m);
    m.source = s.variant;
    m.angle = s.angle + s.spin;
    let count = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const big = i === Math.floor(count / 2);
      m.drips.push({
        x: (i - (count - 1) / 2) * 0.283 + rand() * 0.12 - 0.06,
        r: big ? 0.046 + rand() * 0.02 : 0.016 + rand() * 0.024,
        delay: 0.06 + rand() * 0.32,
        travel: big ? 1.32 + rand() * 1.02 : 0.32 + rand() * 0.9,
        speed: 0.86 + rand() * 0.94,
        bend: (rand() - 0.5) * 0.115,
        wave: rand() * 6.28,
        detach: big || rand() < 0.3,
      });
    }
    for (let i = 0; i < 94; i++) {
      let a = rand() * Math.PI * 2,
        fast = i > 16,
        speed = s.r * (fast ? 5 + rand() * 18 : 4 + rand() * 6),
        dx = Math.cos(a),
        dy = Math.sin(a);
      bits.push({
        k: 1,
        t: t + rand() * 23,
        x: s.x + dx * s.r * 0.59,
        y: s.y + dy * s.r * 0.59,
        vx: speed * (dx + m.ax * 0.32),
        vy: speed * (dy - 0.12 + m.ay * 0.32),
        drag: fast ? 3.5 + rand() * 4 : 1.55,
        gravity: s.r * (fast ? 26 : 34),
        r: s.r * (fast ? 0.012 + rand() ** 2 * 0.053 : 0.055 + rand() * 0.077),
        seed: i % 8 === 0,
        life: fast ? 0.21 + rand() * 0.4 : 0.41 + rand() * 0.49,
      });
    }
  }
  function flyingJuice(b, t, g) {
    if (t <= 0) return;
    const e = Math.exp(-b.drag * t),
      d = (1 - e) / b.drag,
      vx = b.vx * e,
      vy = b.vy * e + b.gravity * d;
    const x = b.x + b.vx * d,
      y = b.y + b.vy * d + ((t - d) * b.gravity) / b.drag;
    let w = b.r,
      h = b.seed ? w * 1.52 : Math.min(w * 3.35, w + Math.hypot(vx, vy) * 0.0028);
    g.save();
    g.globalAlpha = Math.min(1, (b.life - t) * 6);
    g.translate(x, y);
    g.rotate(Math.atan2(vy, vx));
    g.drawImage(b.seed ? seedDrop : juice, -h, -w, 2 * h, 2 * w);
    g.restore();
  }
  function runJuice(c, b, t) {
    t -= b.delay;
    if (t <= 0) return;
    let age = t * b.speed,
      fall = t - 2.32 / b.speed;
    let f = 1 - Math.exp(-1.78 * age),
      len = 0.34 + b.travel * f * f;
    let w = b.r,
      stretch = b.detach ? clamp((age - 1.83) * 2, 0, 1) : 0;
    let width = w * (1 - 0.48 * stretch);
    const xAt = (y) =>
      b.x + b.bend * y + w * 0.48 * Math.sin(y * 5 + b.wave) + w * 0.23 * Math.sin(y * 10 + b.wave);
    const rim = (y, u) =>
      width *
      (0.43 + 0.16 * Math.sin(13 * y + b.wave) + 0.15 * Math.sin(6 * y) + 1.4 * (1 - u) ** 7 + 0.2 * u ** 9);
    let start = 0.18;
    let fluid = c.createLinearGradient(0, start, 0, len + 0.02);
    fluid.addColorStop(0, 'rgba(197,35,3,.91)');
    fluid.addColorStop(0.65, 'rgba(234,67,3,.62)');
    fluid.addColorStop(1, 'rgba(191,35,1,.86)');
    c.beginPath();
    for (let j = 0; j <= 32; j++) {
      let u = j / 32,
        y = start + (len - start) * u;
      c.lineTo(xAt(y) - rim(y, u), y);
    }
    for (let j = 32; j >= 0; j--) {
      let u = j / 32,
        y = start + (len - start) * u;
      c.lineTo(xAt(y) + rim(y, u), y);
    }
    c.closePath();
    c.fillStyle = fluid;
    c.fill();
    c.strokeStyle = '#7d1e034a';
    c.lineWidth = 0.004;
    c.stroke();
    c.beginPath();
    for (let j = 0; j <= 32; j++) {
      let u = j / 32,
        y = start + (len - start) * u;
      c.lineTo(xAt(y) - rim(y, u) * 0.61, y);
    }
    c.strokeStyle = '#ffc67488';
    c.lineWidth = width * 0.18;
    c.stroke();
    let bx = xAt(len),
      head = width * (0.74 + 0.39 * f);
    c.drawImage(juice, bx - head, len - head * 0.8, head * 2, head * 2.35);
    if (b.detach) {
      let dropY = len + stretch * 0.084 + Math.max(0, fall) ** 2 * 8.6;
      if (fall < 1.6) {
        let h = w * (1.17 + 0.66 * stretch);
        if (fall < 0) {
          c.beginPath();
          c.moveTo(bx, len);
          c.lineTo(bx, dropY);
          c.strokeStyle = '#de410bab';
          c.lineWidth = w * (1 - stretch) * 0.75 + 0.001;
          c.stroke();
        }
        c.drawImage(juice, bx - w, dropY - h, 2 * w, 2 * h);
      }
    }
  }
  function tomatoContact(m, dt, r, g) {
    const open = 1 - (1 - clamp(dt / 0.103, 0, 1)) ** 3;
    g.save();
    g.scale(r, r);
    const impulse = Math.min(dt / 0.13, 1),
      reach = 0.29 + 0.71 * (1 - (1 - impulse) ** 3);
    const w = 2.667 * reach;
    g.drawImage(m.spray, -w, -w, 2 * w, 2 * w);
    for (let b of m.drips) runJuice(g, b, dt);
    g.save();
    let settle = 1 - Math.exp(-dt * 2);
    g.translate(m.ax * 0.08 * open, m.ay * 0.07 * open + 0.096 * settle);
    g.rotate(m.direction);
    g.scale(0.49 + 0.51 * open, 0.51 + 0.49 * open + 0.105 * Math.sin(Math.PI * impulse));
    g.rotate(m.a - m.direction);
    g.scale(m.skew, 1 + 0.065 * settle);
    g.drawImage(m.view, -1, -1, 2, 2);
    g.restore();
    if (dt < 0.05) {
      g.globalAlpha = (1 - dt / 0.05) ** 2;
      g.rotate(m.angle);
      g.drawImage(textures[1][m.source], -0.48, -0.48, 0.96, 0.96);
    }
    g.restore();
  }

  function squash(shot, pattern) {
    if (shot.k === 1) return crushed(shot, pattern);
    const k = shot.k,
      src = pixels(k, shot.variant),
      residue = pixels(k + 2, pattern),
      size = 192,
      h = size / 2;
    const stamp = tile(size, size),
      c = stamp.getContext('2d'),
      image = c.createImageData(size, size),
      dst = image.data;
    let p = rand() * 6.28,
      q = rand() * 6.28,
      turn = rand() * 6.28,
      cs = Math.cos(turn),
      sn = Math.sin(turn);
    // Warp the actual projectile onto an uneven, flattened patch. Only the rim can break apart.
    let edge = new Float32Array(512);
    for (let i = 0; i < 512; i++) {
      let a = (i * Math.PI) / 256;
      edge[i] =
        (k ? 0.585 : 0.61) +
        0.052 * Math.sin(5 * a + p) +
        0.033 * Math.cos(8 * a + q) +
        0.036 * Math.sin(13 * a + p + q) +
        0.022 * Math.cos(21 * a + q) +
        0.014 * Math.sin(39 * a + p);
    }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let u = (x - h) / h,
          v = (y - h) / h,
          length = Math.sqrt(u * u + v * v);
        if (length > 0.997) continue;
        let dir = R(((Math.atan2(v, u) + Math.PI) * 256) / Math.PI) % 512;
        let fraction = length / (edge[dir] + (rand() - 0.5) * 0.032);
        let t = (x + y * size) * 4;
        let a = R(77.5 + u * 77),
          b = R(77.5 + v * 77),
          d = (a + b * 156) * 4;
        let rim = residue[d + 3] / 255;
        if (fraction > 1.045 && rim === 0) continue;
        let depth = clamp((1.045 - fraction) * 21, 0, 1);
        let z = length > 0.001 ? Math.min(0.94, fraction) / length : 0;
        let ix = (cs * u + sn * v) * z,
          iy = (cs * v - sn * u) * z;
        let rx = R(56 + ix * 39 + 3 * Math.sin(18 * v + p) + rand() * 1.7),
          ry = R(57 + iy * 38 + 3 * Math.cos(21 * u + q) + rand() * 1.7);
        let id = (rx + ry * 112) * 4;
        if (src[id + 3] < 210) id = 4 * (56 + 56 * 112);
        let grain = (rand() - 0.5) * (k ? 14 : 25),
          dimple = Math.sin(23 * u + p + Math.sin(17 * v)) * Math.sin(16 * v + q);
        let shade = k
          ? 1 + 0.055 * dimple - 0.08 * v + 0.06 * Math.sin(13 * u + q) * Math.cos(25 * v)
          : 1 - 0.15 * v - 0.035 * u + 0.02 * dimple;
        let blend = rim * (k ? 0.84 : 0.32),
          alpha = depth + rim * (1 - depth);
        for (let j = 0; j < 3; j++) {
          let skin = src[id + j] * shade + grain + (k ? 0 : 12);
          let mix = skin * (1 - blend) + residue[d + j] * blend;
          dst[t + j] = (mix * depth + residue[d + j] * rim * (1 - depth)) / (alpha || 1);
        }
        dst[t + 3] = 255 * alpha;
      }
    c.putImageData(image, 0, 0);
    // Small ragged fragments of the same skin or snow bridge the centre and the spray.
    for (let i = 0; i < (k ? 29 : 30); i++) {
      let a = rand() * Math.PI * 2,
        r = (0.47 + rand() ** 2 * 0.34) * h,
        x = h + Math.cos(a) * r,
        y = h + Math.sin(a) * r,
        w = k ? rand() * 10 + 2 : rand() * 5 + 1,
        dy = w * (0.5 + rand() * 0.65);
      c.save();
      c.translate(x, y);
      c.rotate(rand() * 6.28);
      c.beginPath();
      for (let j = 0; j < 9; j++) {
        let theta = (j * 6.28) / 9;
        c.lineTo(Math.cos(theta) * w * (0.56 + rand() * 0.59), Math.sin(theta) * dy * (0.53 + rand() * 0.7));
      }
      c.closePath();
      c.clip();
      c.drawImage(
        art[k][shot.variant],
        24 + rand() * 46,
        22 + rand() * 47,
        14,
        14,
        -w * 1.25,
        -dy * 1.25,
        2.5 * w,
        2.5 * dy,
      );
      c.restore();
    }
    let out = tile(size, size),
      painter = out.getContext('2d');
    painter.shadowBlur = 4;
    painter.shadowColor = k ? '#4c100668' : '#19243366';
    painter.shadowOffsetY = 3;
    painter.drawImage(stamp, 0, 0);
    return out;
  }
  function cleanTake() {
    return (starting || rec?.state === 'recording') && $('onlyshots').checked;
  }

  function launch(x, y, t) {
    last = t;
    const side = rand() < 0.7 ? 1 : -1;
    shots.push({
      x,
      y,
      t,
      k: kind,
      variant: nextIndex(kind),
      r: D * (0.061 + rand() * 0.006),
      fromX: W * (0.5 + side * (0.21 + rand() * 0.19)),
      fromY: H + D * 0.31,
      spin: (rand() - 0.5) * 5,
      angle: rand() * 1.3 - 0.65,
      duration: 365 + rand() * 55,
    });
    const flight = shots.at(-1);
    flight.anchor = anchorAt((x * innerWidth) / W, (y * innerHeight) / H);
    flight.pattern = nextIndex(2 + kind);
    flight.prepared = squash(flight, flight.pattern);
    sfx('throw');
  }
  function impact(s, t) {
    let r = s.r * (s.k ? 1.98 : 1.9),
      a = rand() * 6.28;
    let mark = {
      x: (s.x - ox) / scale,
      y: (s.y - oy) / scale,
      r: r / scale,
      t,
      k: s.k,
      variant: s.pattern,
      a,
      tilt: (s.x / W - 0.5) * 2,
      skew: 0.88 + rand() * 0.23,
      drips: [],
    };
    mark.anchor = s.anchor;
    mark.patch = s.prepared || squash(s, mark.variant);
    mark.view = reduced(mark.patch, dimensions[s.k]);
    mark.ax = (s.x - s.fromX) / W;
    mark.ay = (s.y - s.fromY + (D * 0.26) / 0.19) / H;
    mark.ax = clamp(mark.ax, -0.65, 0.65);
    mark.ay = clamp(mark.ay, -0.6, 0.6);
    mark.direction = Math.atan2(mark.ay, mark.ax);
    if (!s.k) {
      mark.crust = [];
      mark.source = s.variant;
      mark.endAngle = s.angle + s.spin;
      mark.originalRadius = s.r / scale;
      breakSnow(s, mark, t);
    }
    if (s.k) burst(s, mark, t);
    splats.push(mark);
    if (splats.length > 64) {
      splats.shift();
      invalidateMarks();
    }
    lastHit = performance.now();
    sfx(s.k ? 'squish' : 'puff');
  }
  // Each material owns a transparent render target. All marks, debris, fluid and
  // projectiles pass through it before they reach the photo or the recorder.
  const packs = [0, 1].map(() => ({ layer: tile(1, 1), sample: tile(1, 1), ratio: 1 }));
  function resolvePack(k) {
    const p = packs[k];
    // One impact spans roughly a quarter of the short edge.
    const ratio = Math.min(1, dimensions[k] / (0.25 * D));
    const w = Math.max(1, R(W * ratio)),
      h = Math.max(1, R(H * ratio));
    if (p.sample.width !== w || p.sample.height !== h || p.W !== W || p.H !== H) {
      p.sample.width = w;
      p.sample.height = h;
      p.W = W;
      p.H = H;
      // Supersample subpixel drops and fine powder so they soften instead of flickering.
      p.layer.width = Math.min(W, w * 3);
      p.layer.height = Math.min(H, h * 3);
      p.ratio = p.layer.width / W;
    }
    return p;
  }
  function drawPacks(list, t, paint, destination = ctx, start = 0, limit = list.length) {
    // Preserve stacking order even if the user alternates snow and tomato.
    for (let i = start; i < limit;) {
      const k = list[i].k,
        pack = resolvePack(k);
      let end = i + 1;
      while (end < limit && list[end].k === k) end++;
      const { sample, layer } = pack;
      const full = sample.width === W && sample.height === H;
      const c = full ? destination : layer.getContext('2d');
      c.save();
      if (!full) {
        c.clearRect(0, 0, layer.width, layer.height);
        c.scale(layer.width / W, layer.height / H);
      }
      for (; i < end; i++) paint(c, list[i], t, pack.ratio);
      c.restore();
      if (!full) {
        const low = sample.getContext('2d');
        low.imageSmoothingQuality = 'medium';
        low.clearRect(0, 0, sample.width, sample.height);
        low.drawImage(layer, 0, 0, sample.width, sample.height);
        destination.drawImage(sample, 0, 0, W, H);
      }
    }
  }
  // Only the settled prefix can be flattened without changing the order of the throws.
  const settled = tile(1, 1);
  let settledCount = 0;
  function invalidateMarks() {
    settledCount = 0;
  }
  function moving(mark, t) {
    return t - mark.t < (mark.k ? 5300 : 1650);
  }
  function drawMarks(t) {
    let count = settledCount;
    while (count < splats.length && !moving(splats[count], t)) count++;
    if (count > settledCount) {
      if (settled.width !== W) settled.width = W;
      if (settled.height !== H) settled.height = H;
      const cache = settled.getContext('2d');
      if (!settledCount) cache.clearRect(0, 0, W, H);
      drawPacks(splats, t, drawMark, cache, settledCount, count);
      settledCount = count;
    }
    if (count) ctx.drawImage(settled, 0, 0);
    drawPacks(splats, t, drawMark, ctx, count);
  }
  function drawMark(g, m, t) {
    const dt = (t - m.t) / 1000,
      x = ox + m.x * scale,
      y = oy + m.y * scale,
      r = m.r * scale;
    const [sx, sy] = moveAnchor(m);
    if (x + sx < -3 * r || x + sx > W + 3 * r || y + sy < -5 * r || y + sy > H + 3 * r) return;
    g.save();
    g.translate(x + sx, y + sy);
    if (m.k) tomatoContact(m, dt, r, g);
    else snowContact(m, dt, r, g);
    g.restore();
  }
  function drawParticle(g, b, t) {
    const age = (t - b.t) / 1000;
    if (b.k) flyingJuice(b, age, g);
    else snowFlight(b, age, g);
  }
  function drawProjectile(g, s, t, ratio) {
    for (let i = 4; i >= 0; i--) {
      const p = clamp((t - s.t - i * 2.7) / s.duration, 0, 1),
        depth = 0.19 + 0.81 * p,
        q = p / depth,
        r = s.r / depth;
      let x = s.fromX * (1 - q) + s.x * q,
        y = s.fromY * (1 - q) + s.y * q - (D * 0.26 * p * (1 - p)) / depth;
      g.save();
      g.globalAlpha = i ? 0.17 : 0.93;
      g.translate(x, y);
      g.rotate(s.angle + s.spin * p);
      if (i === 0 && p > 0.65) {
        g.shadowColor = '#22130780';
        g.shadowBlur = (1 - p) * r * 1.1 * ratio;
        g.shadowOffsetY = ((1 - p) * r * 2 + 1) * ratio;
      }
      g.drawImage(textures[s.k][s.variant], -r, -r, r * 2, r * 2);
      g.restore();
    }
  }

  function draw(t) {
    anim = 0;
    if (!ready || dead) return;
    if (!host.isConnected || host.ownerDocument !== document || !chrome.runtime.id) {
      dispose();
      return;
    }
    if (!frozen) {
      const oldX = ox,
        oldY = oy;
      liveOffset();
      if (oldX !== ox || oldY !== oy) invalidateMarks();
    }
    if (held !== null && t - last > 345) launch(mx, my, t);
    shots = shots.filter((s) => {
      if (t < s.t + s.duration) return true;
      impact(s, t);
      return false;
    });
    ctx.clearRect(0, 0, W, H);
    if (frozen) attached(t);
    else if (!cleanTake()) drawMarks(t);
    bits = bits.filter((b) => t - b.t <= b.life * 1000);
    if (!cleanTake()) drawPacks(bits, t, drawParticle);
    drawPacks(shots, t, drawProjectile);
    rec?.painted?.();
    if (
      held !== null ||
      shots.length ||
      bits.length ||
      (rec?.state === 'recording' && frozen) ||
      (!cleanTake() && settledCount < splats.length)
    )
      wake();
  }
  function attached(t) {
    let tx = 0,
      ty = 0,
      rot = 0;
    for (let m of splats) {
      let a = (t - m.t) / 1000;
      if (a > 0.65 || cleanTake()) continue;
      let amp = Math.sin(37 * a) * Math.exp(-13 * a) * (m.k ? 0.93 : 1);
      tx += D * (m.ax * 0.033) * amp;
      ty += D * (m.ay * 0.023 - 0.011) * amp;
      rot += 0.019 * m.tilt * amp;
    }
    let z =
      1 + Math.max((2 * Math.abs(tx) + Math.abs(rot) * H) / W, (2 * Math.abs(ty) + Math.abs(rot) * W) / H);
    g.save();
    g.translate(W / 2 + tx, H / 2 + ty);
    g.rotate(rot);
    g.scale(z, z);
    g.translate(-W / 2, -H / 2);
    g.drawImage(base, 0, 0, W, H);
    if (cleanTake()) {
      g.restore();
      return;
    }
    drawMarks(t);
    g.restore();
  }
  function clearAll() {
    invalidateMarks();
    settled.width = settled.height = 1;
    shots = [];
    bits = [];
    splats = [];
    held = null;
    last = -2000;
  }
  // Use the same oscillators, filters and noise for listening and export.
  // Only the live monitor follows the audio device's clock.
  function rack(context, destination) {
    const input = context.createGain(),
      crush = context.createWaveShaper(),
      radio = context.createBiquadFilter();
    crush.curve = Float32Array.from(
      { length: 513 },
      (_, i) => Math.round(Math.tanh((i - 256) / 105) * 60) / 60,
    );
    radio.type = 'lowpass';
    radio.frequency.value = 3550;
    input.connect(crush).connect(radio).connect(destination);
    input.gain.value = 0.88;
    return { context, input, radio };
  }
  let monitor;
  function setupAudio() {
    if (!window.AudioContext) return;
    if (!ac) {
      ac = new AudioContext({ latencyHint: 'interactive' });
      monitor = rack(ac, ac.destination);
      master = monitor.input;
      master.gain.value = muted ? 0 : 0.88;
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function synth({ context: c, input }, time, [hz, end, len, level, delta = 0, hiss = false]) {
    const at = time + delta,
      src = hiss ? c.createBufferSource() : c.createOscillator(),
      gain = c.createGain();
    let param;
    if (hiss) {
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      src.buffer = noise;
      src.connect(filter).connect(gain);
      param = filter.frequency;
    } else {
      src.connect(gain);
      param = src.frequency;
    }
    param.setValueAtTime(hz, at);
    param.exponentialRampToValueAtTime(end, at + len);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(level, at + len * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, at + len);
    gain.connect(input);
    src.start(at);
    src.stop(at + len);
  }
  function sfx(name) {
    if (!ac || muted || (name === 'select' && (starting || rec))) return;
    const tones = [],
      play = (...args) => tones.push(args);
    if (name === 'puff') {
      play(165, 54, 0.107, 0.63);
      play(5300, 480, 0.15, 0.68, 0, true);
      play(1200, 320, 0.22, 0.85, 0.009, true);
      for (let n = 0; n < 12; n++)
        play(
          1800 + rand() * 3700,
          320,
          0.03 + rand() * 0.049,
          0.14 + rand() * 0.09,
          0.012 + rand() ** 2 * 0.26,
          true,
        );
    } else if (name === 'throw') play(540, 3200, 0.21, 0.38, 0, true);
    else if (name === 'select') play(460, 750, 0.07, 0.17);
    else {
      play(151 + rand() * 25, 46, 0.16, 0.74);
      play(5300, 320, 0.27, 0.91, 0, true);
      play(960, 80, 0.11, 0.61, 0, true);
      if (name === 'squish')
        for (let i = 0; i < 10; i++) play(210 + rand() * 650, 75 + rand() * 80, 0.09, 0.19, rand() * 0.18);
    }
    const now = ac.currentTime;
    for (const tone of tones) synth(monitor, now, tone);
    rec?.cue?.(tones);
  }
  async function mix(audio, events, duration) {
    // Render in bounded blocks, carrying the tail of the previous impact across each seam.
    const rate = 48000;
    let first = 0;
    for (let start = 0; start < duration; start += 10) {
      if (dead) throw Error('Export cancelled');
      const pad = start ? 0.4 : 0,
        count = Math.ceil(Math.min(10, duration - start) * rate);
      const c = new OfflineAudioContext(1, count + pad * rate, rate),
        bus = rack(c, c.destination);
      while (first < events.length && events[first].time < start - pad) first++;
      for (let index = first; index < events.length; index++) {
        const { time, tones } = events[index];
        if (time >= start + 10) break;
        for (const tone of tones) synth(bus, time - start + pad, tone);
      }
      const rendered = await c.startRendering();
      const part = c.createBuffer(1, count, rate);
      part.copyToChannel(rendered.getChannelData(0).subarray(pad * rate), 0);
      await audio.add(part);
    }
  }
  const paths = {
    sound: 'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
    expand: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
    exit: 'M4 10h6V4m4 0v6h6M4 14h6v6m4 0v-6h6',
  };
  function icon(id, name = id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    $(id).replaceChildren(svg);
  }
  icon('sound');
  // The floating document is a separate surface from the captured tab.
  // Frozen takes capture only #scene, so the existing toolbar can stay in place.
  let palette = null;
  async function openPalette() {
    if (frozen || !window.documentPictureInPicture || documentPictureInPicture.window) return;
    let win;
    try {
      win = await documentPictureInPicture.requestWindow({
        width: 346,
        height: 126,
        disallowReturnToOpener: true,
      });
      if (!permitted('video')) {
        win.close();
        return;
      }
      const doc = win.document;
      doc.title = 'Slop!';
      const css = new win.CSSStyleSheet();
      css.replaceSync(`
        :root {
          color-scheme: light;
          background: #fff;
          color: #19191b;
          font:
            700 14px/1 -apple-system,
            BlinkMacSystemFont,
            'Helvetica Neue',
            Arial,
            sans-serif;
          letter-spacing: -0.025em;
        }
        body {
          margin: 0;
          padding: 10px 12px;
          box-sizing: border-box;
          display: grid;
          align-content: center;
          gap: 10px;
          min-height: 100vh;
        }
        header,
        main,
        button,
        output {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        header {
          justify-content: space-between;
          padding-left: 6px;
        }
        strong {
          color: #d52219;
          font:
            italic 1000 22px/1 'Arial Black',
            'Helvetica Neue',
            Arial,
            sans-serif;
          letter-spacing: -0.075em;
          transform: rotate(-6deg) skewX(-5deg);
        }
        output {
          font-size: 12px;
          letter-spacing: 0.025em;
          font-variant-numeric: tabular-nums;
        }
        output:before {
          content: '';
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #d52219;
        }
        button {
          font: inherit;
          letter-spacing: -0.02em;
          color: inherit;
          background: #f0f0f1;
          border: none;
          cursor: pointer;
          border-radius: 8px;
          height: 48px;
          flex: 1;
          justify-content: center;
          padding: 0 8px;
          min-width: 0;
        }
        button:hover {
          background: #e2e2e4;
        }
        button[aria-pressed='true'] {
          color: white;
          background: #d52219;
        }
        button:focus-visible {
          outline: 2px solid #d52219;
          outline-offset: 2px;
        }
        canvas {
          width: 34px;
          height: 34px;
          filter: drop-shadow(0 1px 2px #0004);
        }
        #stop {
          flex: 0 0 auto;
          color: white;
          background: #19191b;
          height: 30px;
          font-size: 13px;
          padding: 0 14px;
        }
        #stop:before {
          content: '';
          width: 10px;
          height: 10px;
          border-radius: 2px;
          background: #ff5344;
        }
        #stop:disabled {
          opacity: 0.6;
        }
        @media (max-width: 278px) {
          canvas {
            width: 24px;
            height: 24px;
          }
          button {
            font-size: 12px;
            gap: 4px;
            padding: 0 3px;
          }
          strong {
            display: none;
          }
        }
        @media (max-height: 110px) {
          body {
            gap: 6px;
            padding: 6px 10px;
          }
          main button {
            height: 39px;
          }
        }
      `);
      doc.adoptedStyleSheets = [css];
      const make = (parent, tag, label = '') => {
        const el = doc.createElement(tag);
        el.textContent = label;
        parent.append(el);
        return el;
      };
      const header = make(doc.body, 'header');
      make(header, 'strong', 'Slop!');
      const timer = make(header, 'output', 'Starting…'),
        finish = make(header, 'button', 'Stop'),
        main = make(doc.body, 'main');
      finish.id = 'stop';
      finish.disabled = true;
      finish.onclick = (event) => {
        if (event.isTrusted && palette?.win === win) stop();
      };
      const buttons = ['Snowball', 'Tomato'].map((name, k) => {
        const b = make(main, 'button'),
          thumb = make(b, 'canvas');
        thumb.width = thumb.height = 100;
        thumb.getContext('2d').drawImage($(k ? 'tomato' : 'snow'), 0, 0, 100, 100);
        b.append(name);
        b.title = name + ' (' + (k + 1) + ')';
        b.onclick = (event) => {
          if (event.isTrusted && palette?.win === win) select(k);
        };
        return b;
      });
      const update = () => buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(kind === k)));
      update();
      let interval;
      palette = {
        win,
        update,
        start() {
          const began = performance.now(),
            tick = () => {
              const s = Math.floor((performance.now() - began) / 1000);
              timer.textContent =
                'REC  ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
            };
          finish.disabled = false;
          tick();
          interval = win.setInterval(tick, 1000);
        },
        saving() {
          win.clearInterval(interval);
          finish.disabled = true;
          timer.textContent = 'Saving…';
        },
      };
      win.addEventListener('keydown', (e) => {
        if (palette?.win !== win || !e.isTrusted || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return;
        const k = e.key.toLowerCase();
        if (k === '1' || k === '2') select(Number(k) - 1);
        else if (k === 'r' || k === 'escape') stop();
        else if (k === 'c') {
          clearAll();
          wake();
        } else if (k === 'm') $('sound').click();
        else return;
        e.preventDefault();
      });
      win.addEventListener(
        'pagehide',
        () => {
          if (palette?.win === win) palette = null;
        },
        { once: true },
      );
    } catch {
      win?.close();
    }
  }
  function closePalette() {
    const old = palette;
    palette = null;
    if (old && !old.win.closed) old.win.close();
  }
  function stop(immediate = false) {
    if (!rec) return;
    if (stopping) {
      // A tab switch must override the normal wait for the last splat.
      if (immediate && stopTimer) {
        clearTimeout(stopTimer);
        finishMovie();
      }
      return;
    }
    held = null;
    stopping = true;
    palette?.saving();
    // Keep the entire impact, even if Stop was pressed just after contact.
    const now = performance.now();
    const wait = immediate
      ? 0
      : Math.max(0, lastHit + 400 - now, ...shots.map((s) => s.t + s.duration - now + 450));
    if (wait) stopTimer = setTimeout(finishMovie, wait);
    else finishMovie();
  }
  function restore() {
    clearInterval(captureGuard);
    stream?.getTracks().forEach((tr) => tr.stop());
    stream = null;
    rec = null;
    starting = stopping = false;
    hidden = false;
    closePalette();
    if (!dead) {
      controls();
      badge('ready');
      wake();
    }
  }
  async function finishMovie() {
    stopTimer = 0;
    const current = rec;
    if (!current) return;
    let blob;
    try {
      const result = current.stop();
      stream?.getTracks().forEach((tr) => tr.stop());
      blob = await result;
    } catch (e) {
      console.warn('Slop export failed', e);
    }
    if (dead || current !== rec) return;
    restore();
    if (!blob?.size) {
      toast('No video was saved. Try Freeze mode.');
      return;
    }
    clearPreview();
    prevURL = URL.createObjectURL(blob);
    const save = $('save');
    save.href = prevURL;
    save.download = 'Slop-' + Date.now() + (blob.type.includes('mp4') ? '.mp4' : '.webm');
    $('replay').onerror = () => {
      if (!$('clip').open) return;
      $('replay').hidden = true;
      $('playError').hidden = false;
    };
    $('replay').hidden = false;
    $('playError').hidden = true;
    $('sizeNote').hidden = encodedBytes < clipBudget;
    $('replay').src = prevURL;
    $('clip').showModal();
  }
  function clearPreview() {
    if (!prevURL) return;
    const player = $('replay');
    player.onerror = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    $('save').removeAttribute('href');
    URL.revokeObjectURL(prevURL);
    prevURL = null;
  }
  // Insecure HTTP pages can still record a frozen canvas without WebCodecs.
  function legacyMovie() {
    const out = ac?.createMediaStreamDestination();
    if (out) {
      stream.addTrack(out.stream.getAudioTracks()[0]);
    }
    const type = [
      'video/mp4;codecs=avc1.42E028,mp4a.40.2',
      'video/webm;codecs=vp8,opus',
      'video/mp4',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t));
    const chunks = [],
      writer = new MediaRecorder(stream, {
        ...(type ? { mimeType: type } : {}),
        videoBitsPerSecond: 10000000,
      });
    writer.ondataavailable = (e) => {
      if (e.data.size) {
        chunks.push(e.data);
        countBytes(e.data.size);
      }
    };
    const done = new Promise((resolve) => {
      writer.onstop = () => resolve(new Blob(chunks, { type: chunks[0]?.type || writer.mimeType }));
    });
    writer.onerror = () => stop(true);
    writer.start(1000);
    if (out) monitor.radio.connect(out);
    return {
      state: 'recording',
      stop() {
        this.state = 'inactive';
        if (out) monitor.radio.disconnect(out);
        if (writer.state === 'recording') writer.stop();
        return done;
      },
      cancel() {
        this.stop();
      },
    };
  }
  // The muxer and final Blob can coexist. Finalize the clip before buffers grow unchecked.
  const clipBudget = 192 * 1024 * 1024;
  let encodedBytes = 0;
  function countBytes(size) {
    encodedBytes += size;
    if (encodedBytes >= clipBudget && rec && !stopping) queueMicrotask(() => stop(true));
  }
  async function record() {
    if (rec) {
      stop();
      return;
    }
    if (!ready || starting || busy || !present() || $('clip').open) return;
    if (!frozen && (!isSecureContext || location.protocol !== 'https:')) {
      toast('Live recording needs HTTPS. Use Freeze to record this page.');
      return;
    }
    panel(false);
    setupAudio();
    held = null;
    passing = false;
    hidden = false;
    cancelled = false;
    encodedBytes = 0;
    starting = true;
    // A quiet live page may have no animation frames. Still tear down a stale capture.
    captureGuard = setInterval(() => {
      if (!host.isConnected || host.ownerDocument !== document || !chrome.runtime.id) dispose();
      else if (document.hidden && rec) stop(true);
    }, 500);
    $('hint').hidden = true;
    controls();
    wake();
    try {
      // Load the bundled encoder only for a take, never from the page or a CDN.
      const encoder =
        globalThis.__splatRecorder220 || !window.VideoEncoder ? null : send('encoder').catch(() => null);
      if (frozen) {
        await Promise.all([nextPaint(), encoder]);
        if (!permitted('encoder')) return restore();
        stream = screenCanvas.captureStream(30);
      } else {
        const [id] = await Promise.all([send('video'), openPalette(), nextPaint(), encoder]);
        if (!permitted('video')) return restore();
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            mandatory: {
              chromeMediaSource: 'tab',
              chromeMediaSourceId: id,
              maxFrameRate: 30,
              maxWidth: 1920,
              maxHeight: 1080,
            },
          },
          audio: false,
        });
      }
      if (!permitted('encoder')) {
        restore();
        return;
      }
      const track = stream.getVideoTracks()[0];
      const movie = await globalThis.__splatRecorder220?.begin(
        track,
        mix,
        (e) => {
          console.warn('Slop capture failed', e);
          stop(true);
        },
        countBytes,
      );
      if (!permitted('encoder') || track.readyState === 'ended') {
        movie?.cancel();
        restore();
        return;
      }
      rec = movie || legacyMovie();
      track.onended = () => stop(true);
      starting = false;
      controls();
      palette?.start();
      badge('rec');
      wake();
    } catch (e) {
      console.warn('Slop recording failed', e);
      rec?.cancel();
      restore();
      if (!dead)
        toast(
          frozen
            ? 'Recording unavailable in this browser.'
            : 'Live recording unavailable here. Try Freeze, then Record.',
        );
    }
  }
  let hintTimer = 0,
    toastTimer = 0,
    prevURL = null,
    stopTimer = 0,
    captureGuard = 0;
  function toast(message) {
    $('toast').textContent = message;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($('toast').hidden = true), 4200);
  }
  function select(k) {
    kind = k;
    palette?.update();
    $('ice').setAttribute('aria-pressed', String(!k));
    $('red').setAttribute('aria-pressed', String(!!k));
    if (!rec && !starting) {
      setupAudio();
      sfx('select');
    }
  }
  function panel(on) {
    if (!on && $('panel').contains(root.activeElement)) screenCanvas.focus({ preventScroll: true });
    $('panel').hidden = !on;
    $('settings').setAttribute('aria-expanded', String(on));
    if (on) $('hint').hidden = true;
  }
  function wake() {
    if (ready && !dead && !anim) anim = requestAnimationFrame(draw);
  }
  function exit() {
    if (rec) {
      stop();
      return;
    }
    dispose();
  }
  function dispose() {
    if (dead) return;
    dead = true;
    hostObserver.disconnect();
    clearAll();
    rec?.cancel();
    rec = null;
    ready = false;
    delete globalThis[key];
    controller.abort();
    cancelAnimationFrame(anim);
    cancelAnimationFrame(filterFrame);
    for (const id of pending) cancelAnimationFrame(id);
    clearTimeout(hintTimer);
    clearTimeout(toastTimer);
    clearTimeout(stopTimer);
    clearInterval(captureGuard);
    clearPreview();
    releaseSnapshot();
    if ($('clip').open) $('clip').close();
    for (const img of sheets) img.close();
    photo?.close();
    stream?.getTracks().forEach((t) => t.stop());
    closePalette();
    if (ac) ac.close().catch(() => {});
    host.remove();
    badge('idle');
    if (
      document.activeElement === document.body &&
      originalFocus?.isConnected &&
      originalFocus.ownerDocument === document
    )
      originalFocus.focus?.({ preventScroll: true });
  }
  globalThis[key] = () => {
    if (rec) stop();
    else exit();
  };
  globalThis[key].pending = permitted;
  $('quit').onclick = exit;
  $('settings').onclick = () => panel($('panel').hidden);
  $('closepanel').onclick = () => panel(false);
  $('freeze').onclick = $('capture').onclick = async (event) => {
    if (!event.isTrusted) return;
    await toggleFreeze();
    if (frozen && present()) panel(true);
  };
  $('ice').onclick = () => select(0);
  $('red').onclick = () => select(1);
  $('clear').onclick = () => {
    clearAll();
    wake();
  };
  $('sound').onclick = () => {
    muted = !muted;
    setupAudio();
    if (master) master.gain.value = muted ? 0 : 0.88;
    icon('sound', muted ? 'mute' : 'sound');
    $('sound').title = (muted ? 'Unmute' : 'Mute') + ' (M)';
    $('sound').setAttribute('aria-label', $('sound').title);
    sfx('select');
  };
  listen(root, 'input', () => {
    wake();
    requestAnimationFrame(wake);
  });
  listen($('record'), 'mouseenter', () => {
    if (!rec && !starting) {
      $('hint').textContent = 'Records this tab with Slop sounds · R stops recording · 1 / 2 switch items';
      $('hint').hidden = false;
    }
  });
  listen($('record'), 'mouseleave', () => {
    $('hint').hidden = true;
  });
  listen(root, 'click', wake);
  listen(
    root,
    'pointerdown',
    (e) => {
      if (!$('panel').hidden && !e.target.closest('#panel,#settings')) {
        panel(false);
        if (e.target === screenCanvas) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    },
    { capture: true },
  );
  for (const event of [
    'pointerdown',
    'pointermove',
    'pointerup',
    'click',
    'mousedown',
    'mouseup',
    'dblclick',
    'auxclick',
    'contextmenu',
  ]) {
    listen(root, event, (e) => {
      if (e.type === 'contextmenu' && e.target === screenCanvas) e.preventDefault();
      e.stopPropagation();
    });
  }
  let anchor = null;
  function aim(e) {
    mx = (e.clientX * W) / innerWidth;
    my = (e.clientY * H) / innerHeight;
  }
  function beneath(x, y) {
    return document
      .elementsFromPoint(x, y)
      .find((el) => el !== host && el !== document.body && el !== document.documentElement);
  }
  function anchorAt(x, y) {
    if (frozen) return null;
    let el = beneath(x, y),
      fixed = false,
      scroller = null;
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      let css = getComputedStyle(node);
      if (css.position === 'fixed' || css.position === 'sticky') {
        fixed = true;
        break;
      }
      if (!scroller && /(auto|scroll)/.test(css.overflowY) && node.scrollHeight > node.clientHeight)
        scroller = node;
    }
    return {
      fixed,
      top: scrollY,
      left: scrollX,
      parent: scroller ? new WeakRef(scroller) : null,
      sy: scroller?.scrollTop || 0,
      sx: scroller?.scrollLeft || 0,
    };
  }
  function moveAnchor(m) {
    let a = m.anchor;
    if (!a || frozen) return [0, 0];
    let dx = a.fixed ? scrollX - a.left : 0,
      dy = a.fixed ? scrollY - a.top : 0;
    const parent = a.parent?.deref();
    if (parent?.isConnected) {
      dx += a.sx - parent.scrollLeft;
      dy += a.sy - parent.scrollTop;
    }
    return [dx * scale, dy * scale];
  }
  listen(
    screenCanvas,
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (frozen) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const a = anchorAt(e.clientX, e.clientY),
        scroller = a?.parent?.deref();
      if (
        scroller &&
        ((e.deltaY < 0 && scroller.scrollTop > 0) ||
          (e.deltaY > 0 && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight))
      ) {
        e.preventDefault();
        e.stopPropagation();
        scroller.scrollBy({
          top: e.deltaY * (e.deltaMode === 1 ? 17 : 1),
          left: e.deltaX,
          behavior: 'instant',
        });
        wake();
      }
    },
    { passive: false },
  );
  screenCanvas.onpointerdown = (e) => {
    if (!ready || busy || starting || stopping || e.button !== 0 || held !== null || !e.isTrusted) return;
    e.preventDefault();
    aim(e);
    $('hint').hidden = true;
    held = e.pointerId;
    screenCanvas.focus({ preventScroll: true });
    screenCanvas.setPointerCapture(held);
    setupAudio();
    launch(mx, my, performance.now());
    wake();
  };
  screenCanvas.onpointermove = (e) => {
    if (held === e.pointerId) aim(e);
  };
  screenCanvas.onpointercancel =
    screenCanvas.onlostpointercapture =
    screenCanvas.onpointerup =
      (e) => {
        if (held === e.pointerId) held = null;
      };
  listen(window, 'blur', () => {
    held = null;
    passing = false;
    controls();
  });
  listen(
    window,
    'keydown',
    (e) => {
      if (!e.isTrusted || !present() || e.isComposing || $('clip').open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (rec) stop();
        else if (!$('panel').hidden) panel(false);
        else exit();
        return;
      }
      if (e.key === 'Alt' && !rec && !frozen) {
        passing = true;
        held = null;
        controls();
        return;
      }
      if (passing || e.metaKey || e.ctrlKey || e.altKey || e.repeat || starting || stopping) return;
      if (
        e.target !== host &&
        (e.target?.isContentEditable || e.target?.closest?.('input,textarea,select,[role=textbox]'))
      )
        return;
      const k = e.key.toLowerCase();
      if (!['1', '2', 'c', 'r', 'm', 'h'].includes(k)) return;
      if (k === 'r' && !rec && (e.target !== host || !root.activeElement)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (k === 'h' && !rec) {
        panel(false);
        hidden = !hidden;
        controls();
      }
      if (k === 'r') record();
      if (k === '1' || k === '2') select(k === '1' ? 0 : 1);
      if (k === 'c') {
        clearAll();
        wake();
      }
      if (k === 'm') $('sound').click();
    },
    { capture: true },
  );
  listen(
    window,
    'keyup',
    (e) => {
      if (e.key === 'Alt') {
        passing = false;
        controls();
      }
    },
    { capture: true },
  );
  listen(
    window,
    'scroll',
    () => {
      if (!frozen && splats.length) {
        invalidateMarks();
        wake();
      }
    },
    { capture: true, passive: true },
  );
  listen(window, 'resize', () => {
    if (!ready) return;
    held = null;
    bits = [];
    shots = [];
    layout();
    wake();
  });
  listen(document, 'fullscreenchange', () => {
    (document.fullscreenElement || document.documentElement).append(host);
    wake();
  });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      held = null;
      if (starting || busy) {
        cancelled = true;
        stream?.getTracks().forEach((track) => track.stop());
        closePalette();
      }
      if (rec) stop(true);
    } else wake();
  });
  listen(window, 'pagehide', dispose, { once: true });
  $('record').onclick = (event) => {
    if (event.isTrusted) record();
  };
  $('save').draggable = false;
  $('save').onclick = (event) => {
    if (!event.isTrusted || !present()) event.preventDefault();
  };
  listen($('clip'), 'dragstart', (event) => event.preventDefault());
  $('back').onclick = () => $('clip').close();
  $('clip').onclose = () => {
    clearPreview();
    if (present()) screenCanvas.focus({ preventScroll: true });
  };
  controls();
  screenCanvas.focus({ preventScroll: true });
  $('hint').textContent = 'Loading Slop…';
  Promise.all(
    ['snow.png', 'tomatoes.png', 'splat.png', 'pulp.png'].map((file) => send('asset', { file }).then(decode)),
  )
    .then((imgs) => {
      if (dead) {
        imgs.forEach((img) => img.close());
        return;
      }
      sheets = imgs;
      try {
        makeArt();
        layout();
        initProjectiles();
      } finally {
        sheets.forEach((img) => img.close());
        sheets = [];
      }
      ready = true;
      wake();
      badge('ready');
      $('hint').textContent = 'Click to throw   ·   Hold Alt to browse   ·   Esc to exit';
      hintTimer = setTimeout(() => ($('hint').hidden = true), 4800);
    })
    .catch((e) => {
      if (!dead) {
        $('hint').textContent = 'Could not load Slop. Reload the page and try again.';
        setTimeout(exit, 3200);
      }
    });
})();
