// Only record a new browser profile with ReproKit's own synthetic checkout.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import JSZip from 'jszip'

const results = JSON.parse(readFileSync('docs/results.json'))
assert(results.offline && !results.onlineRequests.length)
const dir = 'release/take/'
mkdirSync(dir, { recursive: true })
const server = await preview({
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
const browser = await chromium.launch()
const origin = 'http://127.0.0.1:4173/'
const metadata = { frames: {}, sequences: {}, browser: browser.version() }
try {
  const viewport = { width: 1500, height: 930 }
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    recordVideo: { dir: dir + 'raw', size: viewport },
  })
  const p = await ctx.newPage()
  const video = p.video()
  const external = []
  ctx.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('blob:'))
      external.push(new URL(r.url()).origin)
  })
  const btn = (name) => p.getByRole('button', { name }).first()
  const click = (name) => btn(name).click({ timeout: 8000 })
  const wait = (text) => p.getByText(text).first().waitFor({ timeout: 60000 })
  const mark = (column, value) =>
    p
      .locator('.code')
      .nth(column)
      .locator('mark')
      .filter({ hasText: value })
      .first()
  const box = async (locator) => {
    const b = await locator.boundingBox()
    assert(b, 'Film target must be visible')
    return [b.x, b.y, b.width, b.height]
  }
  // Device-scale frames allow legible close-ups. Also retain the unedited,
  // continuously recorded WebM for comparison with the cut.
  const capture = async (id, targets = {}, clip) => {
    const regions = {}
    for (const [key, locator] of Object.entries(targets))
      regions[key] = Array.isArray(locator) ? locator : await box(locator)
    await p.screenshot({ path: dir + id + '.png', clip, timeout: 15000 })
    metadata.frames[id] = { regions, clip }
  }
  const series = async (key, i, clip) => {
    const id = key + '-' + i
    await capture(id, {}, clip)
    ;(metadata.sequences[key] ??= []).push(id)
  }
  const recordLoad = async (name, button, expected) => {
    await click(button)
    for (
      let i = 0;
      i < 90 && (await p.locator('dialog .processing').count());
      i++
    )
      await series(name, i, { x: 400, y: 300, width: 700, height: 330 })
    await wait(expected)
    console.log(name, metadata.sequences[name]?.length, 'captured frames')
  }
  await p.goto(origin)
  await capture('start', { init: btn('Initialize models') })
  await p
    .locator('.art')
    .screenshot({ path: dir + 'art.png', omitBackground: true })
  await recordLoad('models', 'Initialize models', 'Models ready')
  await capture('ready', {
    example: btn('Failed API'),
    privacy: btn('Privacy'),
  })
  await click('Privacy')
  await capture('privacy', {
    cache: p.locator('.metric').filter({ hasText: 'App assets' }),
  })
  await click('Close')
  await recordLoad('scan', 'Failed API', 'Review & verify')
  const code = p.locator('.code')
  const lines = await code.first().locator('div > span').allTextContents()
  const sanitized = await code.last().locator('div > span').allTextContents()
  assert(
    lines.some((l) => l.includes('demo_token_')) &&
      sanitized.some((l) => l.includes('REMOVED_')),
  )
  metadata.lines = lines
  metadata.sanitized = sanitized
  const registry = {
    email: mark(1, 'EMAIL_001'),
    request: mark(1, 'REQUEST_001'),
  }
  await capture('log', {
    ...registry,
    secret: mark(1, 'REMOVED_001'),
    toggle: btn('Toggle EMAIL'),
    rel: btn('Relationships'),
    headers: btn('headers.txt'),
    terminal: btn('terminal.png'),
  })
  await click('headers.txt')
  await wait('Local AI')
  await capture('headers', {
    person: mark(1, 'PERSON_001'),
    location: mark(1, 'LOCATION_001'),
    secret: mark(1, 'REMOVED_001'),
    name: p.locator('.findings section').filter({ hasText: 'Maya Carter' }),
  })
  await click('terminal.png')
  await wait('OCR + Pattern')
  const [x, y, w, h] = await box(p.locator('canvas').first())
  const [sx, sy, sw, sh] = await box(p.locator('canvas').last())
  const areas = {
    email: [x + 0.024 * w, y + 0.37 * h, w * 0.32, h * 0.125],
    mask: [sx + sw * 0.024, sy + sh * 0.37, sw * 0.32, sh * 0.125],
  }
  await capture('terminal', areas)
  // Demonstrate optionally withholding the command, then undo the extra mask.
  const from = [x + w * 0.021, y + h * 0.18],
    delta = [w * 0.35, h * 0.155]
  metadata.drag = [from, delta]
  await p.mouse.move(...from)
  await p.mouse.down()
  const clip = { x: 225, y: 213, width: 974, height: 646 }
  for (let i = 1; i <= 14; i++) {
    await p.mouse.move(
      from[0] + (delta[0] * i) / 14,
      from[1] + (delta[1] * i) / 14,
    )
    await series('drag', i, clip)
  }
  await p.mouse.up()
  await capture('masked', { undo: btn('Undo') })
  await click('Undo')
  await click('application.log')
  await click('Toggle EMAIL')
  await wait('Kept in output')
  await capture('ignored', {
    raw: mark(1, 'maya@example.test'),
    toggle: btn('Toggle EMAIL'),
  })
  await click('Toggle EMAIL')
  await capture('protected', { ...registry, rel: btn('Relationships') })
  await click('Relationships')
  const emailRow = p.locator('.relation').filter({ hasText: 'EMAIL_001' })
  const target = emailRow.getByRole('button', { name: 'response.json' })
  await capture('relations', { email: emailRow, json: target })
  await target.click()
  await capture('response', {
    ...registry,
    status: code.last().getByText(/"status": 403/),
    log: btn('application.log'),
  })
  await click('application.log')
  await mark(1, 'REQUEST_001').click()
  await capture('request', {
    ...registry,
    error: code.last().getByText(/missing orders.write/),
    json: btn('response.json'),
  })
  await click('response.json')
  await mark(1, 'REQUEST_001').click()
  await capture('pair', {
    ...registry,
    status: code.last().getByText(/"status": 403/),
  })
  await ctx.setOffline(true)
  assert.equal(await p.evaluate(() => navigator.onLine), false)
  await click('Privacy')
  await p.locator('dialog').getByText('Offline', { exact: true }).waitFor()
  await capture('offline', {
    offline: p.locator('dialog .metric').filter({ hasText: 'Browser' }),
  })
  await click('Close')
  await p.reload()
  await capture('restart', { example: btn('Failed API') })
  await recordLoad('disconnected', 'Failed API', 'Review & verify')
  assert.equal(await p.evaluate(() => navigator.onLine), false)
  await click('headers.txt')
  await wait('Local AI')
  await capture('offline-ai', {
    name: mark(1, 'PERSON_001'),
    offline: p.locator('.local'),
  })
  await click('terminal.png')
  await wait('OCR + Pattern')
  await capture('offline-ocr', { ...areas, report: btn('Edit report') })
  await click('Edit report')
  const fields = p.locator('textarea')
  const notes = [
    'An order is created.',
    'HTTP 403 Forbidden.',
    'Submit checkout without the orders.write permission.',
  ]
  await fields.nth(0).fill(notes[0])
  await fields.nth(1).fill(notes[1])
  const field = fields.nth(2)
  for (const [i, word] of notes[2].split(' ').entries()) {
    await field.pressSequentially((i ? ' ' : '') + word, { delay: 12 })
    await series('notes', i, { x: 440, y: 111, width: 620, height: 708 })
  }
  await click('Done')
  await click('Review & verify')
  const check = p.getByRole('checkbox')
  await capture('review', { check })
  await check.check()
  await capture('confirmed', { verify: btn('Verify package') })
  await recordLoad('checking', 'Verify package', 'Verified package')
  await capture('verified', {
    zip: btn('Download ZIP'),
    status: p.locator('dialog h3'),
  })
  const pending = p.waitForEvent('download')
  await click('Download ZIP')
  const dl = await pending
  await dl.saveAs(dir + 'demo.zip')
  const zip = await JSZip.loadAsync(readFileSync(dir + 'demo.zip'), {
    checkCRC32: true,
  })
  const get = (name, type = 'string') =>
    zip.file('reprokit-package/' + name).async(type)
  const report = await get('README.md')
  assert(
    report.includes(notes[2]),
    'The typed steps must survive offline verification',
  )
  const manifest = JSON.parse(await get('manifest.json'))
  for (const entry of manifest.entries) {
    const bytes = await get(entry.path, 'nodebuffer')
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256)
  }
  const response = JSON.parse(await get('artifacts/artifact-002.json'))
  const log = await get('artifacts/artifact-001.log')
  assert.equal(response.status, 403)
  assert.equal(response.user.email, 'EMAIL_001')
  assert(log.includes(response.request_id) && log.includes(response.user.email))
  assert(
    !/demo_token_|maya@example.test/.test(
      log + JSON.stringify(response) + report,
    ),
  )
  writeFileSync(
    dir + 'export.png',
    await get('artifacts/artifact-003.png', 'nodebuffer'),
  )
  metadata.export = {
    response,
    summary: JSON.parse(await get('review-summary.json')),
    paths: manifest.entries.map((e) => e.path),
  }
  assert.deepEqual(external, [])
  await ctx.close()
  await video.saveAs(dir + 'session.webm')
  writeFileSync(dir + 'capture.json', JSON.stringify(metadata, null, 2))
  console.log(
    'Recorded and verified offline ZIP, reproduction steps and artifact hashes.',
  )
} finally {
  await browser.close()
  server.httpServer.close()
}
