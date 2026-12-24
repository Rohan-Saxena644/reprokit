import { createCanvas, loadImage, Path2D } from '@napi-rs/canvas'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import encoder from '@ffmpeg-installer/ffmpeg'

const read = (file) => JSON.parse(readFileSync(file))
const src = 'release/take/'
const take = read(src + 'capture.json'),
  results = read('docs/results.json')
const W = 1920,
  H = 1080,
  FPS = 30,
  seconds = 185
const canvas = createCanvas(W, H),
  g = canvas.getContext('2d')
const white = '#f2f7fc',
  mint = '#6af0c1',
  slate = '#a6bacd',
  dim = '#7190a4',
  gold = '#ffce80',
  red = '#ff8b97',
  line = '#2a4050',
  panel = '#101c29'
const chapters = [
  [0, 'The problem'],
  [20, 'Local AI'],
  [45, 'Detection & review'],
  [75, 'Relationships'],
  [110, 'Offline test'],
  [135, 'Verify & export'],
  [160, 'Engineering'],
  [175, 'ReproKit'],
]
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const lerp = (a, b, x) => a + (b - a) * smooth(x)
const timestamp = (s) =>
  s
    .split(/[:,]/)
    .reduce((v, e, i) => v * (i === 3 ? 1000 : 60) + Number(e), 0) / 1000
const subs = readFileSync('scripts/demo.srt', 'utf8')
  .trim()
  .split(/\r?\n\r?\n/)
  .map((block) => {
    const [, timing, label] = block.split(/\r?\n/),
      [begin, end] = timing.split(' --> ').map(timestamp)
    return { begin, end, label }
  })
const imageCache = new Map()
async function bitmap(key) {
  if (!imageCache.has(key)) {
    if (imageCache.size > 5) imageCache.delete(imageCache.keys().next().value)
    imageCache.set(key, await loadImage(src + key + '.png'))
  }
  return imageCache.get(key)
}
function rect(x, y, w, h, fill, r = 0, stroke = '', weight = 2) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.lineWidth = weight
    g.strokeStyle = stroke
    g.stroke()
  }
}
function circle(x, y, r, c) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = c
  g.fill()
}
function txt(
  s,
  x,
  y,
  size,
  color = white,
  weight = 400,
  align = 'left',
  mono = false,
  max = 1900,
) {
  g.font =
    weight +
    ' ' +
    size +
    'px "' +
    (mono ? 'Liberation Mono' : 'Liberation Sans') +
    '"'
  g.textAlign = align
  g.fillStyle = color
  g.fillText(String(s), x, y, max)
}
function label(s, x, y, color = mint, size = 24) {
  txt(s, x, y, size, color, 700, 'left', true)
}
function logo(x, y, scale) {
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  g.fillStyle = mint
  g.fill(new Path2D('M18 1 34 7v13q-1 10-16 17Q3 30 2 20V7z'))
  g.lineWidth = 3.5
  g.strokeStyle = '#0a231e'
  g.stroke(new Path2D('m9 13 6 5-6 5m9 0h9'))
  txt('ReproKit', 45, 30, 32, white, 700)
  g.restore()
}
function background(t) {
  g.fillStyle = '#080f19'
  g.fillRect(0, 0, W, H)
  const bloom = g.createRadialGradient(1490, 360, 40, 1490, 360, 1100)
  bloom.addColorStop(0, '#10342f')
  bloom.addColorStop(1, '#0a111b')
  g.fillStyle = bloom
  g.fillRect(0, 0, W, H)
  const i = chapters.findLastIndex(([start]) => start <= t)
  if (i === 7) return
  logo(52, 21, 1.31)
  label(
    '0' + (i + 1) + '   /   ' + chapters[i][1].toUpperCase(),
    348,
    56,
    slate,
    23,
  )
  const tag =
    t < 110
      ? 'SYNTHETIC EXAMPLE'
      : t < 148
        ? 'BROWSER OFFLINE'
        : t < 160
          ? 'EXTRACTED ZIP'
          : 'LOCAL BENCHMARK'
  txt(tag, 1864, 56, 22, mint, 700, 'right', true)
  const width = 1824 / 7
  for (let j = 0; j < 7; j++) {
    const x = 48 + width * j,
      w = width - 8
    rect(x, 939, w, 4, '#263b47', 2)
    const fraction = clamp(
      (t - chapters[j][0]) / (chapters[j + 1][0] - chapters[j][0]),
    )
    if (fraction) rect(x, 939, w * fraction, 4, mint, 2)
  }
}
function subtitles(t) {
  const cue = subs.find((s) => s.begin <= t && s.end >= t)
  if (cue) txt(cue.label, 960, 1025, 44, white, 600, 'center', false, 1790)
}
function intro(t) {
  const enter = smooth(t / 1.1)
  const reveal = smooth((t - 6) / 0.7),
    after = smooth((t - 14) / 0.7)
  label('POST   /v1/orders', 100, 235, mint, 28)
  txt('403', 85, 487, 252, red, 700)
  txt('Forbidden', 94, 595, 85, white, 700)
  txt(
    t < 14 ? 'What can you share?' : 'Keep the clues.',
    100,
    735,
    47,
    t < 14 ? slate : mint,
    600,
  )
  const x = 748 + 55 * (1 - enter)
  rect(x, 155, 1090, 680, '#0a121e', 26, line)
  for (const [i, c] of [red, gold, mint].entries())
    circle(x + 48 + i * 30, 207, 8, c)
  label('application.log', x + 160, 216, white, 27)
  if (t >= 14) label('SANITIZED', x + 847, 216, mint, 23)
  rect(x, 247, 1090, 2, line)
  const rows = [1, 2, 3, 4, 5, 6, 8, 9, 10]
  rows.forEach((index, i) => {
    const y = 317 + i * 57
    g.save()
    g.globalAlpha = 0.25 + 0.75 * smooth((t - i * 0.12) / 0.6)
    txt(index + 1, x + 71, y, 23, dim, 400, 'right', true)
    const sensitive = index >= 2 && index <= 6
    const content = (t >= 14 ? take.sanitized : take.lines)[index]
    let color = index === 8 ? red : index === 9 ? gold : white
    if (sensitive && reveal) {
      rect(
        x + 94,
        y - 34,
        Math.min(1, reveal) * 850,
        46,
        after ? '#10362f' : '#39232a',
        7,
      )
      color = after ? mint : red
    }
    txt(content, x + 107, y, 30, color, 400, 'left', true, 947)
    g.restore()
  })
}
// The camera uses CSS coordinates in the real 2x Playwright captures.
// An optional second position is eased in over a specific time interval.
const shots = [
  [20, 'start', [750, 398, 1500], [755, 530, 1090], 21, 23.5, 'init', 24],
  [24, 'models', [750, 465, 735]],
  [29, 'privacy', [750, 463, 1100], [750, 412, 817], 30, 31.4, 'cache'],
  [34, 'ready', [750, 639, 1440], [455, 733, 826], 35, 37.5, 'example', 38.5],
  [38.5, 'scan', [750, 465, 740]],
  [41, 'log', [750, 409, 1500], [705, 430, 951], 41.3, 42.6, 'secret'],
  [45, 'headers', [729, 349, 1010], [720, 315, 917], 46, 49.5, 'secret'],
  [51, 'headers', [963, 330, 441], [1270, 578, 540], 52.7, 54, 'name'],
  [56, 'terminal', [730, 536, 1280], [686, 552, 934], 56.3, 57.6, 'email'],
  [59, 'terminal', [686, 552, 934], null, 0, 0, 'mask'],
  [62, 'drag', [712, 535, 1220]],
  [63.8, 'masked', [712, 540, 1220], [645, 404, 1120], 65, 65.95, 'undo', 66.6],
  [66.6, 'terminal', [645, 404, 1120]],
  [68, 'log', [1110, 381, 815], null, 0, 0, 'toggle', 69.3],
  [69.3, 'ignored', [1110, 381, 815], null, 0, 0, 'raw'],
  [71.4, 'ignored', [1110, 381, 815], null, 0, 0, 'toggle', 72.7],
  [
    72.7,
    'protected',
    [1110, 381, 815],
    [742, 395, 1500],
    73.2,
    74.4,
    'rel',
    75,
  ],
  [75, 'relations', [750, 443, 1210], [750, 397, 710], 75.5, 77, 'email'],
  [80, 'relations', [750, 397, 710], null, 0, 0, 'json', 82],
  [82, 'response', [713, 378, 946], [702, 383, 934], 83.5, 85, 'email'],
  [87, 'response', [702, 383, 934], null, 0, 0, 'request'],
  [89, 'request', [710, 389, 941], [712, 389, 944], 92, 94, 'request'],
  [96, 'pair', [750, 395, 920], [917, 389, 521], 97, 99, 'status'],
  [103, 'request', [830, 480, 750], [901, 505, 566], 104.5, 106.8, 'error'],
  [110, 'offline', [750, 458, 1070], [750, 452, 700], 111.2, 113, 'offline'],
  [
    116,
    'restart',
    [741, 570, 1400],
    [484, 702, 912],
    116.2,
    117.1,
    'example',
    117.6,
  ],
  [117.6, 'disconnected', [750, 465, 740]],
  [123, 'offline-ai', [750, 476, 1500], [710, 343, 942], 123.4, 124.6, 'name'],
  [
    126.5,
    'offline-ocr',
    [704, 552, 930],
    [751, 645, 1496],
    128,
    129.5,
    'report',
    130,
  ],
  [130, 'notes', [750, 410, 850]],
  [
    135,
    'review',
    [750, 461, 1115],
    [750, 539, 849],
    135.4,
    136.5,
    'check',
    137.2,
  ],
  [137.2, 'confirmed', [750, 539, 849], null, 0, 0, 'verify', 138.8],
  [138.8, 'checking', [750, 465, 740]],
  [140, 'verified', [750, 375, 925], [750, 322, 762], 140.6, 142, 'status'],
  [143, 'verified', [750, 322, 762], [750, 606, 772], 143.5, 145.4, 'zip', 148],
  [148],
]
function focus(x, y, w, h, alpha) {
  g.save()
  g.globalAlpha = alpha
  rect(x - 10, y - 9, w + 20, h + 18, '#66ffbf0b', 10, mint, 3)
  g.restore()
}
function cursor(x, y, pulse = 0) {
  if (pulse) circle(x, y, 19 + pulse * 24, '#74ffd753')
  g.save()
  g.translate(x, y)
  const arrow = new Path2D('M0 0L3 40L14 30L23 49L32 44L23 26L39 24Z')
  g.strokeStyle = '#08161d'
  g.lineWidth = 5
  g.stroke(arrow)
  g.fillStyle = white
  g.fill(arrow)
  g.restore()
}
async function workspace(t) {
  const i = shots.findLastIndex(([s]) => t >= s)
  const [begin, key, from, to, inAt, outAt, target, click] = shots[i],
    end = shots[i + 1][0]
  const u = clamp((t - begin) / (end - begin))
  const sequence = take.sequences[key]
  const progress = key === 'notes' ? clamp(u * 1.54) : u
  const frame = sequence
    ? sequence[
        Math.min(sequence.length - 1, Math.floor(progress * sequence.length))
      ]
    : key
  const img = await bitmap(frame),
    { clip, regions } = take.frames[frame]
  const [cx, cy, width] = to
    ? from.map((v, k) => lerp(v, to[k], (t - inAt) / (outAt - inAt)))
    : from
  const z = 1824 / width
  const [left, top, w, h] = clip
    ? [clip.x, clip.y, clip.width, clip.height]
    : [0, 0, 1500, 930]
  const center = (v, size, start, len) =>
    Math.max(start + size / 2, Math.min(start + len - size / 2, v))
  const ox = 960 - z * center(cx, Math.min(width, w), left, w),
    oy = 507 - z * center(cy, Math.min(828 / z, h), top, h)
  const x = ox + left * z,
    y = oy + top * z
  const bx = Math.max(48, x),
    by = Math.max(93, y),
    bw = Math.min(1824, w * z),
    bh = Math.min(828, h * z)
  g.save()
  g.beginPath()
  g.roundRect(bx, by, bw, bh, 18)
  g.clip()
  g.drawImage(img, x, y, w * z, h * z)
  if (target) {
    const [rx, ry, rw, rh] = regions[target]
    const a = ox + rx * z,
      b = oy + ry * z
    const opacity = smooth((t - begin) / 0.25) * smooth((end - t) / 0.16)
    if (!click || click - t < 1.35) focus(a, b, rw * z, rh * z, opacity)
    if (click && click - t < 1.2) {
      const k = smooth((click - t - 0.25) / 0.95)
      cursor(
        a + rw * z * 0.65 + 75 * k,
        b + rh * z * 0.55 + 80 * k,
        clamp(1 - (click - t) / 0.28),
      )
    }
  }
  if (key === 'drag') {
    const [pos, delta] = take.drag
    const fraction = (sequence.indexOf(frame) + 1) / sequence.length
    cursor(
      ox + z * (pos[0] + delta[0] * fraction),
      oy + z * (pos[1] + delta[1] * fraction),
      0.4,
    )
  }
  g.restore()
  rect(bx, by, bw, bh, '', 18, '#35505e', 2)
}
async function exported(t) {
  const { summary, response, paths } = take.export
  const png = t >= 154
  label('reprokit-package.zip', 104, 207, mint, 32)
  rect(96, 253, 661, 587, panel, 20, line)
  const selected = paths[png ? 2 : 1]
  const files = [
    'README.md',
    ...paths,
    'timeline.json',
    'review-summary.json',
    'manifest.json',
  ]
  files.forEach((path, i) => {
    const y = 320 + i * 65
    const active = path === selected
    if (active) rect(116, y - 40, 621, 58, '#134038', 9)
    label(String(i + 1).padStart(2, '0'), 141, y, active ? mint : dim, 23)
    txt(
      path,
      206,
      y,
      30,
      active ? mint : white,
      active ? 700 : 400,
      'left',
      true,
    )
  })
  const x = 815
  if (!png) {
    label('SANITIZED RESPONSE', x, 207, mint, 28)
    rect(x, 253, 1000, 587, '#0b1420', 20, line)
    JSON.stringify(response, null, 2)
      .split('\n')
      .forEach((s, i) => {
        const color = s.includes('_001')
          ? mint
          : s.includes('403')
            ? gold
            : white
        txt(s, x + 56, 313 + i * 48, 36, color, 400, 'left', true)
      })
  } else {
    label('EXPORTED PIXELS', x, 207, mint, 28)
    g.drawImage(await bitmap('export'), x, 253, 1000, 336)
    label('review-summary.json', x, 678, slate, 27)
    txt(
      summary.transformed +
        ' transformations    /    ' +
        summary.ignored +
        ' ignored',
      x,
      746,
      42,
      white,
      700,
    )
    txt(summary.status, x, 808, 30, mint)
  }
}
function architecture(t) {
  label('BROWSER  /  CPU + WASM', 100, 205)
  txt('How the evidence is prepared', 96, 300, 75, white, 700)
  const boxes = [
    [
      '01',
      'Local detection',
      'BERT finds names and places.',
      'OCR maps words to pixels.',
      'Rules scan fields and secrets.',
    ],
    [
      '02',
      'Human review',
      'Link exact matches across files.',
      'Choose which aliases to keep.',
      'Draw additional masks.',
    ],
    [
      '03',
      'Verified export',
      'Re-encode the screenshot.',
      'Run OCR and text checks again.',
      'Hash files and build the ZIP.',
    ],
  ]
  boxes.forEach(([n, title, ...rows], i) => {
    const x = 94 + i * 589,
      v = smooth((t - 160 - i * 0.5) / 0.58)
    g.save()
    g.globalAlpha = 0.22 + 0.78 * v
    g.translate(0, 32 * (1 - v))
    rect(x, 390, 552, 405, panel, 22, i === 1 ? '#317764' : line)
    label(n, x + 39, 458, mint, 32)
    txt(title, x + 39, 538, 49, white, 700)
    rows.forEach((s, j) => txt(s, x + 39, 623 + 53 * j, 29, slate))
    g.restore()
  })
}
function benchmark(t) {
  label('CHROMIUM  /  SYNTHETIC TEXT', 100, 202)
  txt('What each detector found', 95, 300, 76, white, 700)
  const names = ['Rules & fields', 'Local NER', 'Combined']
  label('DETECTOR', 104, 410, slate)
  label('LABELED VALUES FOUND', 523, 410, slate)
  label('F1 SCORE', 1593, 410, slate)
  Object.values(results.scores).forEach((row, i) => {
    const y = 500 + 110 * i,
      fraction = smooth((t - 167 - i * 0.35) / 1.35)
    const c = ['#81c7fc', '#c1acff', mint][i]
    txt(names[i], 104, y, 42, white, 600)
    rect(523, y - 33, 768, 33, '#203244', 10)
    const w = (768 * fraction * row.tp) / results.total
    if (w > 0) rect(523, y - 33, w, 33, c, 10)
    label(row.tp + ' / ' + results.total, 1335, y, c, 34)
    txt(row.f1.toFixed(3), 1594, y, 42, white, 700, 'left', true)
  })
  txt(
    'Both repeated identities kept consistent aliases across files.',
    104,
    852,
    34,
    slate,
  )
}
const outroLayer = createCanvas(1080, 700)
async function close(t) {
  const art = await bitmap('art')
  g.save()
  const x = 862 - 22 * smooth((t - 175) / 8)
  const grad = g.createRadialGradient(540, 350, 200, 540, 350, 554)
  grad.addColorStop(0, '#000000')
  grad.addColorStop(1, '#00000000')
  const layer = outroLayer,
    a = layer.getContext('2d')
  a.globalCompositeOperation = 'source-over'
  a.clearRect(0, 0, 1080, 700)
  a.drawImage(art, 0, 0, 1080, 700)
  a.globalCompositeOperation = 'destination-in'
  a.fillStyle = grad
  a.fillRect(0, 0, 1080, 700)
  g.globalAlpha = smooth((t - 175) / 0.8)
  g.drawImage(layer, x, 163)
  g.restore()
  logo(117, 207, 2.6)
  txt('Share the bug.', 112, 514, 112, white, 700)
  txt('Not the secrets.', 112, 640, 112, mint, 700)
  label('SLAY HACKS 2026', 120, 813, slate, 30)
}
async function draw(t) {
  background(t)
  if (t < 20) intro(t)
  else if (t < 148) await workspace(t)
  else if (t < 160) await exported(t)
  else if (t < 167) architecture(t)
  else if (t < 175) benchmark(t)
  else await close(t)
  subtitles(t)
  if (t < 0.36 || t > 184.6)
    rect(
      0,
      0,
      W,
      H,
      'rgba(8,15,25,' +
        (t < 1 ? 1 - smooth(t / 0.36) : smooth((t - 184.6) / 0.4)) +
        ')',
    )
}
const frames = process.argv.slice(2)
if (frames.length) {
  mkdirSync('release/preview', { recursive: true })
  for (const s of frames) {
    await draw(Number(s))
    writeFileSync('release/preview/' + s + '.png', canvas.toBuffer('image/png'))
  }
} else {
  const ff = spawn(
    encoder.path,
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      '1920x1080',
      '-r',
      String(FPS),
      '-i',
      'pipe:0',
      '-an',
      '-vf',
      'scale=out_color_matrix=bt709,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '15',
      '-threads',
      '6',
      '-movflags',
      '+faststart',
      'release/candidate.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const done = once(ff, 'close')
  for (let n = 0; n < seconds * FPS; n++) {
    if (n % (10 * FPS) === 0) console.log('Encoding second', n / FPS)
    await draw(n / FPS)
    if (!ff.stdin.write(canvas.data())) await once(ff.stdin, 'drain')
  }
  ff.stdin.end()
  assert.equal((await done)[0], 0)
}
