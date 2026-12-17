'use strict';
const $ = (id) => document.getElementById(id),
  rand = Math.random,
  R = Math.round,
  clamp = (v, l, h) => Math.max(l, Math.min(v, h));
const screenCanvas = $('scene'),
  ctx = screenCanvas.getContext('2d');
let photo = new Image(),
  demo = photo,
  videoSource = null,
  story = null,
  frameOpen = false,
  lastVideoTime = -1;
const sheets = ['snow.png', 'tomatoes.png', 'splat.png', 'pulp.png'].map((src) => {
  let img = new Image();
  img.src = src;
  return img;
});
const categories = [
  {
    name: 'Founders',
    items: [
      ['sbf', 'Sam Bankman-Fried'],
      ['holmes', 'Elizabeth Holmes'],
      ['kwon', 'Do Kwon'],
      ['javice', 'Charlie Javice'],
      ['mashinsky', 'Alex Mashinsky'],
    ],
  },
  {
    name: 'Fruits',
    items: [
      ['strawberry', 'Strawberry bride'],
      ['banana', 'Banana groom'],
      ['pear', 'Pear thief'],
      ['orange', 'Orange detective'],
      ['pineapple', 'Pineapple diva'],
    ],
  },
];
const targets = categories.flatMap((category) =>
  category.items.map(([id, name], position) => ({ category, position, id, name, path: id + '.webp' })),
);
const lastSeen = new Map(
  categories.map((category) => [category, targets.findIndex((t) => t.category === category)]),
);
function targetFromLink() {
  const slug = location.hash.slice(1);
  if (['drama', 'heist', 'fruits'].includes(slug)) return targets.findIndex((t) => t.id === 'strawberry');
  return Math.max(
    0,
    targets.findIndex((t) => t.id === slug),
  );
}
const initialTarget = targetFromLink();
let activeTarget = initialTarget,
  requestedTarget = activeTarget,
  imageRequest = 0;
photo.src = targets[activeTarget].path;
const targetButtons = categories.map((category) => {
  const button = document.createElement('button');
  button.textContent = category.name;
  button.onclick = () => {
    const index = lastSeen.get(category);
    if (activeTarget !== index || requestedTarget !== index) setTarget(index);
  };
  $('categories').append(button);
  return button;
});
const cutoutButtons = targets.map((item, index) => {
  const button = document.createElement('button');
  const img = new Image();
  img.alt = '';
  img.fetchPriority = 'low';
  button.setAttribute('aria-label', item.name);
  button.append(img);
  button.onclick = () => {
    if (activeTarget !== index || requestedTarget !== index) setTarget(index);
  };
  $('cutouts').append(button);
  return button;
});
function showTarget() {
  const target = targets[activeTarget];
  const shared = !!videoSource?.srcObject;
  document.documentElement.classList.toggle('paper', !!target || !!story);
  document.documentElement.classList.toggle('webSource', shared || !!story);
  $('sourceTools').hidden = !(shared || story);
  $('stopShare').hidden = !shared;
  $('readPage').hidden = $('openSourcePage').hidden = !story;
  if (story) $('openSourcePage').href = story.url.href;
  $('photoSource').hidden = !story?.credits;
  if (story?.credits) $('photoSource').href = story.credits;
  $('crop').hidden = !!target || !!story;
  $('playback').hidden = !videoSource || shared;
  document.documentElement.classList.toggle('playingVideo', !!videoSource && !shared);
  document.querySelector('label[for="quality"]').textContent = videoSource
    ? 'Video quality'
    : 'Photo quality';
  $('pager').hidden = $('cutouts').hidden = !target;
  cutoutButtons.forEach((button, index) => {
    const item = targets[index];
    button.hidden = target?.category !== item.category;
    button.setAttribute('aria-pressed', String(index === activeTarget));
    const img = button.firstElementChild;
    if (!button.hidden && !img.src) img.src = item.id + '-thumb.webp';
  });
  if (target) {
    lastSeen.set(target.category, activeTarget);
    $('targetName').textContent = target.name;
    $('position').textContent = target.position + 1 + ' / ' + target.category.items.length;
  }
  screenCanvas.setAttribute(
    'aria-label',
    (story?.title ||
      (target ? 'Paper cutout of ' + target.name : videoSource ? 'Your video' : 'Your photo')) +
      '. Click or hold to throw.',
  );
  targetButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(categories[i] === target?.category)));
}
showTarget();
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
  const welcomeArt = $('welcomeArt').getContext('2d');
  welcomeArt.drawImage($('snow'), 0, 0);
  welcomeArt.drawImage($('tomato'), 72, 0);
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
  focusX = 0.5,
  focusY = 0.5,
  editing = false,
  pan,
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
  out,
  master,
  noise;
function layout() {
  let ratio = innerWidth / innerHeight;
  let h = Math.min(1920, 1920 / ratio, Math.sqrt(2073600 / ratio));
  W = 2 * R((h * ratio) / 2);
  H = 2 * R(h / 2);
  D = Math.min(W, H);
  screenCanvas.width = paper.width = W;
  screenCanvas.height = paper.height = H;
  renderPhoto();
}
// A fixed paper texture keeps the background still even in recorded clips.
function paperTexture() {
  const texture = tile(384, 384),
    p = texture.getContext('2d');
  const img = p.createImageData(texture.width, texture.height);
  let seed = 43;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = 242 + (seed >>> 28);
    img.data.set([value, value, value - 2, 255], i);
  }
  p.putImageData(img, 0, 0);
  return paperCtx.createPattern(texture, 'repeat');
}
const stock = paperTexture();
function renderPhoto() {
  const cutout = activeTarget >= 0 || !!story;
  paperCtx.fillStyle = cutout ? stock : '#252423';
  paperCtx.fillRect(0, 0, W, H);
  paperCtx.imageSmoothingQuality = 'high';
  if (cutout) {
    // Leave room for the controls while keeping the entire cutout visible.
    const compact = innerHeight <= 530;
    const narrow = innerWidth <= 750;
    const topInset = narrow ? 100 : compact ? 64 : 94;
    const bottomInset = compact ? (innerWidth <= 440 ? 187 : 105) : narrow ? 249 : 192;
    const top = Math.max(0.095, topInset / innerHeight) * H;
    const bottom = Math.max(0.16, bottomInset / innerHeight) * H;
    const availableHeight = Math.max(0.22 * H, H - top - bottom);
    const fit = Math.min((0.916 * W) / photo.width, availableHeight / photo.height);
    scale = (story ? 1 : 0.75) * fit;
    ox = (W - photo.width * scale) / 2;
    oy = top + (H - top - bottom - photo.height * scale) / 2;
    paperCtx.save();
    paperCtx.shadowColor = '#201a1740';
    paperCtx.shadowOffsetY = D * 0.005;
    paperCtx.shadowBlur = D * 0.009;
    paperCtx.drawImage(photo, ox, oy, photo.width * scale, photo.height * scale);
    paperCtx.restore();
  } else {
    const fit = videoSource?.srcObject ? Math.min : Math.max;
    scale = fit(W / photo.width, H / photo.height) * Number($('zoom').value);
    const w = photo.width * scale,
      h = photo.height * scale;
    ox = w < W ? (W - w) / 2 : clamp(W / 2 - focusX * w, W - w, 0);
    oy = h < H ? (H - h) / 2 : clamp(H / 2 - focusY * h, H - h, 0);
    focusX = (W / 2 - ox) / w;
    focusY = (H / 2 - oy) / h;
    paperCtx.drawImage(photo, ox, oy, w, h);
  }
  filterPhoto();
}
const field = tile(1, 1),
  filterCtx = field.getContext('2d', { alpha: false, willReadFrequently: true });
let filterFrame;
function panel(open) {
  $('panel').hidden = !open;
  $('settings').setAttribute('aria-expanded', open);
  if (open) {
    $('hint').hidden = true;
    if (base) previewPhoto();
  }
}
$('settings').onclick = () => panel($('panel').hidden);
$('closepanel').onclick = () => panel(false);
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!$('panel').hidden && !e.target.closest('#panel,#settings')) {
      panel(false);
      if (e.target === screenCanvas) {
        e.stopPropagation();
        e.preventDefault();
      }
    }
  },
  true,
);
document.addEventListener(
  'keydown',
  (e) => {
    if (!$('panel').hidden && e.key === 'Escape') {
      panel(false);
      $('settings').focus();
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
function syncFx() {
  for (const id of ['quality', 'grain', 'color', 'dither']) $(id + 'v').textContent = $(id).value + '%';
  $('pattern').hidden = +$('dither').value === 0;
  if ($('pattern').hidden) $('ditherv').textContent = 'Off';
  $('dotSizev').textContent = $('dotSize').value + ' px';
  cancelAnimationFrame(filterFrame);
  if (ready) filterFrame = requestAnimationFrame(filterPhoto);
}
$('resetfx').onclick = () => {
  for (let k = 0; k < 2; k++) {
    $(qualityIDs[k]).value = $(qualityIDs[k]).defaultValue;
    updateProjectile(k);
  }
  $('quality').value = activeTarget < 0 ? 100 : $('quality').defaultValue;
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
    ? 'Videos show only the background and flying objects.'
    : 'Videos include splats and hide all controls.';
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
  const fw = R(W * factor),
    fh = R(H * factor);
  if (field.width !== fw || field.height !== fh) {
    field.width = fw;
    field.height = fh;
  }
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
  if ($('panel').hidden) return;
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
  const canvas = tile(576, 576),
    p = canvas.getContext('2d');
  p.translate(288, 288);
  p.scale(108, 108);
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
  return rec && rec.state === 'recording' && $('onlyshots').checked;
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
  if (splats.length > 64) splats.shift();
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
function drawPacks(list, t, paint) {
  // Preserve stacking order even if the user alternates snow and tomato.
  for (let i = 0; i < list.length;) {
    const k = list[i].k,
      pack = resolvePack(k);
    let end = i + 1;
    while (end < list.length && list[end].k === k) end++;
    const { sample, layer } = pack;
    const full = sample.width === W && sample.height === H;
    const c = full ? ctx : layer.getContext('2d');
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
      ctx.drawImage(sample, 0, 0, W, H);
    }
  }
}
function drawMark(g, m, t) {
  const dt = (t - m.t) / 1000,
    x = ox + m.x * scale,
    y = oy + m.y * scale,
    r = m.r * scale;
  g.save();
  g.translate(x, y);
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

function attached(t) {
  // A cross-origin page stays behind the transparent effects canvas.
  if (frameOpen) {
    g.clearRect(0, 0, W, H);
    drawPacks(splats, t, drawMark);
    return;
  }
  if (activeTarget >= 0 || story || videoSource?.srcObject || cleanTake()) {
    g.drawImage(base, 0, 0, W, H);
    if (!cleanTake()) drawPacks(splats, t, drawMark);
    return;
  }
  let tx = 0,
    ty = 0,
    rot = 0;
  for (let m of splats) {
    let a = (t - m.t) / 1000;
    if (a > 0.65) continue;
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
  drawPacks(splats, t, drawMark);
  g.restore();
}
function draw(t) {
  if (!ready) return;
  if (
    videoSource &&
    !videoSource.requestVideoFrameCallback &&
    videoSource.readyState >= 2 &&
    videoSource.currentTime !== lastVideoTime
  ) {
    lastVideoTime = videoSource.currentTime;
    renderPhoto();
  }
  if (held !== null && !editing && t - last > 345) launch(mx, my, t);
  shots = shots.filter((s) => {
    if (t < s.t + s.duration) return true;
    impact(s, t);
    return false;
  });
  attached(t);
  bits = bits.filter((b) => t - b.t <= b.life * 1000);
  if (!cleanTake()) drawPacks(bits, t, drawParticle);
  drawPacks(shots, t, drawProjectile);
  if (rec && rec.state === 'recording') {
    let secs = Math.floor((performance.now() - started) / 1000);
    $('timer').textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  }
  requestAnimationFrame(draw);
}
function clearAll() {
  shots = [];
  bits = [];
  splats = [];
  held = null;
  last = -2000;
}
function setupAudio() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    out = ac.createMediaStreamDestination();
    master = ac.createGain();
    let crush = ac.createWaveShaper();
    crush.curve = Float32Array.from(
      { length: 513 },
      (_, i) => Math.round(Math.tanh((i - 256) / 105) * 60) / 60,
    );
    let radio = ac.createBiquadFilter();
    radio.type = 'lowpass';
    radio.frequency.value = 3550;
    master.connect(crush);
    crush.connect(radio);
    radio.connect(out);
    radio.connect(ac.destination);
    master.gain.value = muted ? 0 : 0.88;
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    let data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
function sfx(name) {
  if (!ac || muted) return;
  function play(hz, end, len, level, delta = 0, hiss = false) {
    let at = ac.currentTime + delta,
      src = hiss ? ac.createBufferSource() : ac.createOscillator(),
      gain = ac.createGain(),
      f = ac.createBiquadFilter();
    f.type = 'lowpass';
    if (hiss) {
      src.buffer = noise;
      src.connect(f);
      f.connect(gain);
    } else src.connect(gain);
    let param = hiss ? f.frequency : src.frequency;
    param.setValueAtTime(hz, at);
    param.exponentialRampToValueAtTime(end, at + len);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(level, at + len * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, at + len);
    gain.connect(master);
    src.start(at);
    src.stop(at + len);
  }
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
    return;
  }
  if (name === 'throw') play(540, 3200, 0.21, 0.38, 0, true);
  else if (name === 'select') play(460, 750, 0.07, 0.17);
  else {
    play(151 + rand() * 25, 46, 0.16, 0.74);
    play(5300, 320, 0.27, 0.91, 0, true);
    play(960, 80, 0.11, 0.61, 0, true);
    if (name === 'squish')
      for (let i = 0; i < 10; i++) play(210 + rand() * 650, 75 + rand() * 80, 0.09, 0.19, rand() * 0.18);
  }
}
const paths = {
  sound: 'M2 8h5l6-5v18l-6-5H2zM15 8l2-1.6q5 5.6 0 11.2L15 16q3-4 0-8m3-4 2-1.5q8 9.5 0 19L18 20q6-8 0-16',
  mute: 'M2 8h5l6-5v18l-6-5H2zM16 8l3 2.5L22 8l1.5 1.5L21 12l2.5 2.5L22 16l-3-2.5L16 16l-1.5-1.5L17 12l-2.5-2.5z',
  expand: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  exit: 'M4 10h6V4m4 0v6h6M4 14h6v6m4 0v-6h6',
};
function icon(id, name = id) {
  $(id).innerHTML = '<svg viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
}
icon('sound');
icon('expand');
let started, toastId, prevURL;
function toast(msg) {
  $('toast').textContent = msg;
  $('toast').hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => ($('toast').hidden = true), 2700);
}
function select(k) {
  kind = k;
  $('ice').setAttribute('aria-pressed', !k);
  $('red').setAttribute('aria-pressed', !!k);
  setupAudio();
  sfx('select');
}
function edit(on) {
  editing = on;
  $('targets').hidden = on;
  held = null;
  pan = null;
  $('edit').hidden = !on;
  $('bar').hidden = on;
  $('hint').hidden = true;
  $('crop').setAttribute('aria-pressed', on);
  screenCanvas.style.cursor = on ? 'grab' : 'crosshair';
}
// Keep the object URL alive while a looping clip can still seek or decode.
function releaseVideo(video) {
  if (!video) return;
  video.pause();
  if (video.srcObject) {
    for (const track of video.srcObject.getTracks()) track.stop();
    video.srcObject = null;
  } else URL.revokeObjectURL(video.src);
  video.removeAttribute('src');
  video.load();
}
function updatePlayback() {
  if (!videoSource) return;
  const paused = videoSource.paused;
  const label = paused ? 'Play video' : 'Pause video';
  $('playback').title = label;
  $('playback').setAttribute('aria-label', label);
  $('playbackIcon').setAttribute('d', paused ? 'M6 3l15 9L6 21z' : 'M5 4h5v16H5zm9 0h5v16h-5z');
}
async function playVideo(video) {
  try {
    await video.play();
  } catch {
    if (video === videoSource) toast('Press Play to start the video.');
  }
}
$('playback').onclick = () => {
  if (videoSource?.paused) playVideo(videoSource);
  else videoSource?.pause();
  updatePlayback();
};
function startVideo(video) {
  lastVideoTime = -1;
  video.onplay = video.onpause = updatePlayback;
  updatePlayback();
  // Decode the background at the clip's frame rate, independently of throws.
  function frame() {
    if (video !== videoSource) return;
    if (ready && video.readyState >= 2) renderPhoto();
    video.requestVideoFrameCallback(frame);
  }
  video.requestVideoFrameCallback?.(frame);
  playVideo(video);
}
async function setTarget(index, file, card = null) {
  dismissTour();
  const request = ++imageRequest;
  requestedTarget = index;
  const shared = typeof MediaStream !== 'undefined' && file instanceof MediaStream;
  const url = shared || card ? null : file ? URL.createObjectURL(file) : targets[index].path;
  const isVideo =
    shared || (file && (file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name)));
  const img = card
    ? card.canvas
    : isVideo
      ? document.createElement('video')
      : index === initialTarget
        ? demo
        : new Image();
  try {
    if (isVideo) {
      img.loop = img.muted = img.playsInline = true;
      img.preload = 'auto';
      await new Promise((resolve, reject) => {
        img.onloadeddata = resolve;
        img.onerror = reject;
        if (shared) {
          file.getVideoTracks()[0].onended = reject;
          img.autoplay = true;
          img.srcObject = file;
        } else img.src = url;
      });
      img.onloadeddata = img.onerror = null;
      if (!img.videoWidth || !img.videoHeight) throw Error('Missing video track');
      img.width = img.videoWidth;
      img.height = img.videoHeight;
      if (shared) {
        const track = file.getVideoTracks()[0];
        if (track.readyState === 'ended') throw Error('Sharing ended');
        track.onended = () => {
          if (videoSource === img) stopSharing();
        };
        img.onresize = () => {
          if (videoSource !== img || !img.videoWidth) return;
          img.width = img.videoWidth;
          img.height = img.videoHeight;
          renderPhoto();
        };
      }
    } else if (!card && img !== demo) {
      img.src = url;
      await img.decode();
    }
    if (request !== imageRequest) return;
    if (frameOpen) closePage();
    releaseVideo(videoSource);
    story = card;
    videoSource = isVideo ? img : null;
    photo = img;
    if (videoSource) startVideo(videoSource);
    clearAll();
    focusX = 0.5;
    focusY = 0.5;
    $('zoom').value = 1;
    $('change').querySelector('span').textContent = file ? 'Replace' : 'Upload';
    $('change').title = file ? 'Replace photo or video' : 'Upload a photo or video';
    $('change').setAttribute('aria-label', $('change').title);

    if (file || card || activeTarget < 0) $('quality').value = file || card ? 100 : $('quality').defaultValue;
    activeTarget = index;
    showTarget();
    const slug = index > 0 ? '#' + targets[index].id : '';
    if (location.protocol.startsWith('http'))
      history.replaceState(null, '', location.pathname + location.search + slug);
    edit(false);
    panel(false);
    if (ready) renderPhoto();
    syncFx();
  } catch {
    if (request === imageRequest) {
      requestedTarget = activeTarget;
      toast(
        shared
          ? 'Tab sharing ended.'
          : isVideo
            ? 'Cannot play this video. Try another MP4 or WebM.'
            : 'Could not load this image. Try another one.',
      );
    }
  } finally {
    if (isVideo && videoSource !== img) releaseVideo(img);
    else if (file && !isVideo) URL.revokeObjectURL(url);
  }
}
function cycle(direction) {
  const current = targets[requestedTarget];
  if (!current) return setTarget(lastSeen.get(categories[direction > 0 ? 0 : 1]));
  const size = current.category.items.length;
  const first = requestedTarget - current.position;
  setTarget(first + ((current.position + direction + size) % size));
}
$('previous').onclick = () => cycle(-1);
$('next').onclick = () => cycle(1);
window.addEventListener('hashchange', () => setTarget(targetFromLink()));
function load(file) {
  if (file) setTarget(-1, file);
}
$('change').onclick = () => $('file').click();
$('file').onchange = (e) => {
  load(e.target.files[0]);
  e.target.value = '';
};
window.ondragover = (e) => {
  e.preventDefault();
  if (!$('welcome').open) $('drop').hidden = false;
};
window.ondragleave = (e) => {
  if (!e.relatedTarget) $('drop').hidden = true;
};
window.ondrop = (e) => {
  e.preventDefault();
  $('drop').hidden = true;
  if (!$('welcome').open) load(e.dataTransfer.files[0]);
};
window.onpaste = (e) => !$('welcome').open && !$('browserDialog').open && load(e.clipboardData.files[0]);
$('crop').onclick = () => edit(!editing);
$('done').onclick = () => edit(false);
$('zoom').oninput = renderPhoto;
$('ice').onclick = () => select(0);
$('red').onclick = () => select(1);
$('clear').onclick = clearAll;
$('sound').onclick = () => {
  muted = !muted;
  setupAudio();
  if (master) master.gain.value = muted ? 0 : 0.88;
  icon('sound', muted ? 'mute' : 'sound');
  $('sound').title = (muted ? 'Unmute' : 'Mute') + ' (M)';
  $('sound').setAttribute('aria-label', $('sound').title);
  sfx('select');
};
$('expand').hidden = !document.fullscreenEnabled;
$('expand').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.fullscreenEnabled)
    document.documentElement.requestFullscreen().catch(() => toast('Full screen unavailable'));
};
document.onfullscreenchange = () => icon('expand', document.fullscreenElement ? 'exit' : 'expand');
function aim(e) {
  mx = (e.clientX * W) / innerWidth;
  my = (e.clientY * H) / innerHeight;
}
screenCanvas.onpointerdown = (e) => {
  if (!ready || e.button !== 0 || held !== null) return;
  aim(e);
  $('hint').hidden = true;
  held = e.pointerId;
  screenCanvas.setPointerCapture(held);
  if (editing) {
    pan = { x: mx, y: my, u: focusX, v: focusY };
    screenCanvas.style.cursor = 'grabbing';
    return;
  }
  setupAudio();
  launch(mx, my, performance.now());
};
screenCanvas.onpointermove = (e) => {
  if (held !== e.pointerId) return;
  aim(e);
  if (editing && pan) {
    focusX = pan.u - (mx - pan.x) / (scale * photo.width);
    focusY = pan.v - (my - pan.y) / (scale * photo.height);
    renderPhoto();
  }
};
screenCanvas.onpointercancel =
  screenCanvas.onlostpointercapture =
  screenCanvas.onpointerup =
    (e) => {
      if (e.pointerId === held) held = null;
      if (editing) screenCanvas.style.cursor = 'grab';
    };
window.onblur = () => (held = null);
window.onkeydown = (e) => {
  if (e.target.tagName === 'SELECT' || $('welcome').open || $('browserDialog').open) return;
  if (frameOpen) {
    if (e.key === 'Escape') closePage();
    if (e.key.startsWith('Arrow')) return;
  }
  if (e.target.type === 'range' && /^[12]$/.test(e.key)) return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || $('install').open || $('clip').open) return;
  if (!editing && e.target.type !== 'range' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    cycle(e.key === 'ArrowRight' ? 1 : -1);
    return;
  }
  if (editing && ['Escape', 'Enter'].includes(e.key)) {
    edit(false);
    e.preventDefault();
    return;
  }
  let id = { 1: 'ice', 2: 'red', m: 'sound', f: 'expand', c: 'clear', r: 'record' }[e.key.toLowerCase()];
  if (id) {
    e.preventDefault();
    $(id).click();
  }
};
function resetRecorder() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  rec = null;
  $('record').classList.remove('on');
  $('record').title = 'Record without controls (R)';
  $('record').setAttribute('aria-label', 'Record');
  $('timer').textContent = 'Record';
  $('record').disabled = false;
}
$('record').onclick = () => {
  if (frameOpen) return toast('To record a web page, open the original and share its tab.');
  if (rec) {
    if (rec.state !== 'recording' || $('record').disabled) return;
    $('record').disabled = true;
    held = null;
    let wait = shots.reduce((ms, s) => Math.max(ms, s.t + s.duration - performance.now() + 520), 0);
    setTimeout(() => {
      if (rec && rec.state === 'recording') rec.stop();
    }, wait);
    return;
  }
  if (!ready) return;
  panel(false);
  edit(false);
  if ($('onlyshots').checked) ctx.drawImage(base, 0, 0, W, H);
  try {
    setupAudio();
    stream = screenCanvas.captureStream(30);
    if (out) stream.addTrack(out.stream.getAudioTracks()[0].clone());
    let type = [
      'video/mp4;codecs=avc1.42E028,mp4a.40.2',
      'video/webm;codecs=vp8,opus',
      'video/mp4',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t));
    let chunks = [];
    rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 10000000 });
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => toast('Recording failed. Try another browser.');
    rec.onstop = () => {
      let mime = chunks[0]?.type || rec.mimeType || type;
      resetRecorder();
      if (!chunks.length) return toast('No video captured. Try another browser.');
      let blob = new Blob(chunks, { type: mime });
      if (prevURL) URL.revokeObjectURL(prevURL);
      prevURL = URL.createObjectURL(blob);
      $('save').download = 'Slop-' + Date.now() + (mime.includes('mp4') ? '.mp4' : '.webm');
      $('save').href = prevURL;
      $('clip').querySelector('video').src = prevURL;
      $('clip').showModal();
    };
    rec.start(1000);
    $('record').title = 'Stop recording (R)';
    $('record').setAttribute('aria-label', 'Stop recording');
    started = performance.now();
    $('record').classList.add('on');
    $('timer').textContent = '0:00';
    $('hint').hidden = true;
  } catch (e) {
    resetRecorder();
    toast('Recording unavailable. Try Chrome or Safari.');
  }
};
$('back').onclick = () => $('clip').close();
$('clip').onclose = () => $('clip').querySelector('video').pause();

window.onresize = () => {
  if (!ready) return;
  held = null;
  if (!rec) {
    shots = [];
    bits = [];
    layout();
  }
};
$('clip').addEventListener('close', () => {
  if (ready) layout();
});
Promise.all([demo.decode(), ...sheets.map((s) => s.decode())])
  .then(() => {
    makeArt();
    layout();
    ready = true;
    screenCanvas.hidden = false;
    initProjectiles();
    requestAnimationFrame(draw);
  })
  .catch(() => toast('Could not load the images. Reload to try again.'));
if (matchMedia('(pointer:coarse)').matches) $('hint').textContent = 'Tap or hold to throw';
// The tour points at the live controls. It never enters the recording canvas.
const tour = $('tour');
let tip = 0,
  tourTimer;
function placeTip() {
  if (tour.hidden) return;
  const anchor = $(tip ? 'extension' : 'change').getBoundingClientRect();
  const narrow = innerWidth <= 750;
  const above = tip === 1 && !narrow;
  const center = anchor.left + anchor.width / 2;
  const left = clamp(center - (tip ? 0.6 : 0.32) * tour.offsetWidth, 12, innerWidth - tour.offsetWidth - 12);
  tour.classList.toggle('above', above);
  tour.style.left = left + 'px';
  tour.style.setProperty('--pointer', clamp(center - left, 20, tour.offsetWidth - 20) + 'px');
  const top = above ? anchor.top - tour.offsetHeight - 12 : anchor.bottom + 14;
  tour.style.top = top + 'px';
}
function dismissTour() {
  clearTimeout(tourTimer);
  tour.hidden = true;
  document.documentElement.classList.remove('uploadTour');
}
function advanceTip() {
  if (tip === 1) {
    dismissTour();
    $('hint').hidden = false;
    setTimeout(() => ($('hint').hidden = true), 3000);
    return;
  }
  tip++;
  showTip();
}
function scheduleTip() {
  clearTimeout(tourTimer);
  if (!tour.hidden && !document.hidden && !tour.querySelector(':focus-visible')) {
    tourTimer = setTimeout(advanceTip, 5000);
  }
}
function showTip() {
  $('uploadTip').hidden = tip !== 0;
  $('extensionTip').hidden = tip !== 1;
  document.documentElement.classList.toggle('uploadTour', tip === 0);
  if (tip === 1) {
    $('tourNext').setAttribute('aria-label', 'Finish tour');
    $('tipIcon').setAttribute('d', 'M9 16.2 4.8 12 3 13.8l6 6L21 7.8 19.2 6z');
  }
  tour.hidden = false;
  tour.classList.remove('show');
  placeTip();
  tour.classList.add('show');
  scheduleTip();
}
$('tourNext').onclick = advanceTip;
for (const [action, control] of [
  ['tourUpload', 'change'],
  ['tourDownload', 'extension'],
]) {
  $(action).onclick = () => {
    dismissTour();
    $(control).click();
  };
}
tour.addEventListener('focusin', () => clearTimeout(tourTimer));
tour.addEventListener('focusout', () => requestAnimationFrame(scheduleTip));
document.addEventListener('visibilitychange', scheduleTip);
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!tour.hidden && !tour.contains(e.target)) dismissTour();
  },
  true,
);
document.addEventListener(
  'keydown',
  (e) => {
    if (tour.hidden || e.key === 'Tab' || e.shiftKey) return;
    if (e.key === 'Escape' || !tour.contains(e.target) || /^[12cmfr]$/i.test(e.key)) dismissTour();
  },
  true,
);
window.addEventListener('resize', placeTip);
document.fonts.ready.then(placeTip);
$('welcome').addEventListener('close', showTip, { once: true });
$('welcome').showModal();

const install = $('install'),
  preview = install.querySelector('video');
$('extension').onclick = () => {
  if (rec) {
    toast('Stop recording to open the extension guide.');
    return;
  }
  panel(false);
  install.showModal();
  preview.play().catch(() => {});
};
$('dismiss').onclick = () => install.close();
install.onclose = () => preview.pause();
