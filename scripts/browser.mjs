if (process.argv.includes('--film')) {
  await import('./film.mjs')
  process.exit(0)
}
import { preview, build } from 'vite'
import { captureCover } from './cover.mjs'
import { chromium } from 'playwright'
import JSZip from 'jszip'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
mkdirSync('release', { recursive: true })
const deployed = process.env.REPROKIT_URL
const base = deployed
  ? new URL(deployed).pathname
  : process.argv.includes('--pages')
    ? '/reprokit/'
    : '/'
const origin = deployed ? new URL(deployed).origin : 'http://127.0.0.1:4173'
if (!base.endsWith('/')) throw Error('Use a site URL ending in /')
if (base !== '/' && process.argv.includes('--bench'))
  throw Error('Benchmark on the local root build.')
if (
  deployed &&
  (process.argv.includes('--bench') || !origin.startsWith('https://'))
)
  throw Error('Hosted checks require HTTPS and no --bench.')
const server = deployed
  ? undefined
  : await preview({
      base,
      preview: { host: '127.0.0.1', port: 4173, strictPort: true },
    })
const browser = await chromium.launch()
let page
try {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 930 },
  })
  page = await ctx.newPage()
  let auditing = false
  const requests = [],
    errors = []
  ctx.on('request', (r) => {
    if (auditing)
      requests.push([
        r.method(),
        r.url(),
        r.postData()?.length ?? 0,
        !!r.serviceWorker(),
      ])
    if (!r.url().startsWith(origin + '/') && !r.url().startsWith('blob:'))
      errors.push(r.url().slice(0, 100))
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'log')
      console.log(m.text().slice(0, 300))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  const btn = (name) => page.getByRole('button', { name }).first()
  const click = async (name) => btn(name).click({ timeout: 7000 })
  const wait = async (t) =>
    page
      .getByText(t, { exact: false })
      .first()
      .waitFor({ timeout: deployed ? 240000 : 60000 })
  const shot = (name) =>
    deployed || base !== '/'
      ? undefined
      : page.screenshot({ path: 'docs/screenshots/' + name + '.png' })
  const start = async () => {
    const t = Date.now()
    await click('Initialize models')
    await wait('Models ready')
    return Date.now() - t
  }
  const verify = async () => {
    await click('Review & verify')
    await page.getByRole('checkbox').check()
    const t = Date.now()
    await click('Verify package')
    await page
      .locator('dialog .processing')
      .waitFor({ state: 'hidden', timeout: deployed ? 240000 : 60000 })
    if (await page.locator('dialog .alert').count())
      throw Error(await page.locator('dialog').innerText())
    await wait('Verified package')
    return Date.now() - t
  }
  await page.goto(origin + base)
  await shot('home')
  if (!deployed && base === '/') await captureCover(page)
  const cold = await start()
  console.log('cold', cold)
  await click('Privacy')
  console.log(await page.locator('dialog').innerText())
  await click('Close')
  auditing = true
  await click('Failed API')
  await wait('Review & verify')
  await shot('workspace')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await page.setViewportSize({ width: 1500, height: 930 })
  await click('headers.txt')
  await wait('Local AI')
  await shot('local-ai')
  await click('terminal.png')
  await wait('OCR + Pattern')
  assert.match(await page.locator('.inspector').innerText(), /maya@example/)
  await shot('screenshot')
  await click('Relationships')
  await shot('relationships')
  await page
    .locator('dialog')
    .getByRole('button', { name: 'response.json' })
    .first()
    .click()
  await page.locator('.findings .picked').waitFor()
  await shot('linked-json')
  assert.equal(await page.locator('.code mark.focus').count(), 2)
  await verify()
  await shot('package')
  await click('Close')
  await page.locator('input[type=file]').setInputFiles({
    name: 'private-fixture.log',
    mimeType: 'text/plain',
    buffer: Buffer.from(
      'My name is Julia Allen and I live in London.\npassword=canary83Demo\nERROR 409',
    ),
  })
  await wait('canary83Demo')
  assert.match(await page.locator('.center').innerText(), /REMOVED_/)
  console.log('online requests', requests)
  assert.equal(requests.length, 0)
  auditing = false
  await ctx.setOffline(true)
  await page.reload()
  const warm = await start()
  await click('Failed API')
  await wait('Review & verify')
  await click('headers.txt')
  await wait('Local AI')
  await click('terminal.png')
  await wait('OCR + Pattern')
  assert.match(await page.locator('.inspector').innerText(), /maya@example/)
  const rect = await page.locator('canvas').first().boundingBox()
  await page.mouse.move(rect.x + 4, rect.y + 4)
  await page.mouse.down()
  await page.mouse.move(rect.x + 80, rect.y + 25)
  await page.mouse.up()
  await click('Undo')
  await click('application.log')
  await click('Toggle EMAIL')
  await wait('Kept in output')
  await click('Toggle EMAIL')
  await click('Bug report')
  await page
    .locator('textarea')
    .nth(2)
    .fill('Submit the checkout form with an expired session.')
  await click('Done')
  const creation = await verify()
  const dl = page.waitForEvent('download')
  await click('Download ZIP')
  await (await dl).saveAs('release/example.zip')
  const zip = await JSZip.loadAsync(readFileSync('release/example.zip'))
  const get = async (p) => zip.file('reprokit-package/' + p).async('string')
  const { entries } = JSON.parse(await get('manifest.json'))
  assert.equal(entries.length, 4)
  const expected = [
    'README.md',
    'timeline.json',
    'manifest.json',
    'review-summary.json',
    ...entries.map((e) => e.path),
  ]
    .map((p) => 'reprokit-package/' + p)
    .sort()
  assert.deepEqual(
    Object.values(zip.files)
      .filter((f) => !f.dir)
      .map((f) => f.name)
      .sort(),
    expected,
  )
  for (const f of Object.values(zip.files))
    if (!f.dir) {
      const s = await f.async('string')
      assert.doesNotMatch(
        s,
        /maya@example|4YvB9K82|application\.log|48291|req-8712|checkout\.internal|Maya Carter|canary83Demo/,
      )
      if (f.name.endsWith('json')) JSON.parse(s)
    }
  for (const { path, sha256 } of entries) {
    assert.match(path, /^artifacts\/artifact-00[1-4]\.(log|json|png|txt)$/)
    assert.equal(
      createHash('sha256')
        .update(await zip.file('reprokit-package/' + path).async('nodebuffer'))
        .digest('hex'),
      sha256,
    )
  }
  const image = await zip
    .file('reprokit-package/' + entries[2].path)
    .async('base64')
  const pixel = await page.evaluate(async (encoded) => {
    const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: 'image/png' }),
    )
    const c = document.createElement('canvas')
    c.width = bitmap.width
    c.height = bitmap.height
    const g = c.getContext('2d')
    g.drawImage(bitmap, 0, 0)
    return [...g.getImageData(90, 161, 1, 1).data]
  }, image)
  assert.deepEqual(pixel, [16, 23, 34, 255])
  const log = await get(entries[0].path),
    json = JSON.parse(await get(entries[1].path))
  assert.equal(json.status, 403)
  assert.equal(json.user.email, 'EMAIL_001')
  assert(
    log.includes(json.user.email) &&
      log.includes(json.request_id) &&
      log.includes('403'),
  )
  assert((await get('README.md')).includes('checkout form'))
  const storage = await page.evaluate(async () => {
    const keys = []
    for (const k of await caches.keys())
      for (const r of await (await caches.open(k)).keys())
        keys.push(new URL(r.url).pathname)
    return {
      keys,
      db: await indexedDB.databases(),
      local: localStorage.length,
      session: sessionStorage.length,
    }
  })
  assert.equal(storage.local + storage.session + storage.db.length, 0)
  assert(
    storage.keys.length > 10 &&
      storage.keys.every(
        (k) =>
          k.startsWith(base) &&
          /^(?:local\/|assets\/|index\.html$)/.test(k.slice(base.length)),
      ),
  )
  for (const scenario of ['Database connection', 'Open-source bug']) {
    await page.reload()
    // Direct launch must initialize both workers before running the example.
    await click(scenario)
    await wait('Review & verify')
    await click('terminal.png')
    console.log(await page.locator('.inspector').innerText())
    await verify()
  }
  await page.reload()
  await click('Text only')
  await click('Failed API')
  await wait('Review & verify')
  assert.equal(await page.getByText('terminal.png', { exact: true }).count(), 0)
  await verify()
  await click('Close')
  await click('Paste text')
  await page.locator('textarea').fill('password=fake_password_921\\nHTTP 401')
  await click('Scan text')
  await wait('fake_password_921')
  await verify()
  await click('Close')
  await click('Clear session')
  await wait('Initialize models')
  assert(!(await page.innerText('body')).includes('fake_password_921'))
  assert.deepEqual(errors, [])
  console.log('PASS', storage)
  const results = {
    browser: browser.version(),
    coldMs: cold,
    cachedMs: warm,
    packageMs: creation,
    onlineRequests: requests,
    storage,
    offline: true,
  }
  if (process.argv.includes('--bench')) {
    await ctx.setOffline(false)
    await build({
      base: '/measure/',
      logLevel: 'error',
      build: {
        outDir: 'dist/measure',
        copyPublicDir: false,
        rollupOptions: { input: 'scripts/measure.html' },
      },
    })
    try {
      await page.goto(origin + '/measure/scripts/measure.html')
      await page.waitForFunction(
        () => document.body.innerText.startsWith('{'),
        null,
        { timeout: 150000 },
      )
      Object.assign(results, JSON.parse(await page.innerText('body')))
    } finally {
      rmSync('dist/measure', { recursive: true, force: true })
    }
    writeFileSync('docs/results.json', JSON.stringify(results, null, 2) + '\n')
  }
  if (deployed || base !== '/')
    writeFileSync(
      deployed ? 'release/hosted-check.json' : 'release/pages-check.json',
      JSON.stringify({ ...results, site: origin + base }, null, 2) + '\n',
    )
  console.log(results)
} catch (e) {
  console.error(e)
  console.log((await page?.innerText('body'))?.slice(-1300))
  process.exitCode = 1
} finally {
  await browser.close()
  server?.httpServer.close()
}
