import { preview } from 'vite'
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import JSZip from 'jszip'
const data = JSON.parse(readFileSync('docs/results.json'))
if (!data.offline || data.onlineRequests.length)
  throw Error('Check privacy test first')
const server = await preview({
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
const browser = await chromium.launch()
mkdirSync('release/raw', { recursive: true })
try {
  const size = { width: 1440, height: 820 }
  const ctx = await browser.newContext({
    viewport: size,
    recordVideo: { dir: 'release/raw', size },
  })
  const p = await ctx.newPage(),
    video = p.video(),
    start = Date.now()
  const at = async (n) => {
    console.log(n, Math.round((Date.now() - start) / 1000))
    await p.waitForTimeout(Math.max(0, n * 1000 - Date.now() + start))
  }
  const click = async (name) => {
    const b = p.getByRole('button', { name }).first()
    await b.hover()
    await p.waitForTimeout(240)
    await b.click()
  }
  const card = async (
    title,
    content,
    tag = 'REPROKIT   /   SYNTHETIC FIXTURE',
  ) => {
    await p.setContent(
      '<style>body{background:radial-gradient(ellipse at 80% 0,#163938,#0b121b 65%);color:#ecfaff;padding:6% 10%;font:26px Arial}h1{letter-spacing:-2px;font-size:54px}b{color:#67ebbb;font:600 22px monospace}pre{font:25px/1.65 monospace;white-space:pre-wrap;color:#bcd2de}</style><b></b><h1></h1><pre></pre>',
    )
    await p.evaluate(
      ([title, content, tag]) => {
        document.querySelector('b').textContent = tag
        document.querySelector('h1').textContent = title
        document.querySelector('pre').textContent = content
      },
      [title, content, tag],
    )
  }
  const origin = 'http://127.0.0.1:4173'
  await p.goto(origin)
  await click('Initialize models')
  await p.getByText('Models ready').waitFor()
  await click('Failed API')
  await p.getByText('Review & verify').waitFor()
  const raw = await p.locator('.code').first().locator('span').allTextContents()
  await card(
    'A checkout fails. What can we share?',
    raw.filter(Boolean).slice(1, 10).join('\n'),
  )
  const offset = (Date.now() - start) / 1000
  writeFileSync('release/offset', String(offset))
  const scene = (n) => at(n + offset)
  await scene(9)
  await card(
    'The ticket needs evidence.',
    raw.slice(2, 7).join('\n') +
      '\n\nA customer identifier. An internal host. An access token.',
  )
  await scene(19)
  await p.goto(origin)
  await scene(22)
  await click('Initialize models')
  await p.getByText('Models ready').waitFor()
  await scene(29)
  await click('Privacy')
  await scene(35)
  await click('Close')
  await scene(37)
  await click('Failed API')
  await p.getByText('Review & verify').waitFor()
  await scene(47)
  await click('headers.txt')
  await scene(54)
  await click('terminal.png')
  await scene(60)
  const r = await p.locator('canvas').first().boundingBox()
  await p.mouse.move(r.x + 3, r.y + 2)
  await p.mouse.down()
  await p.mouse.move(r.x + 101, r.y + 54, { steps: 18 })
  await p.mouse.up()
  await scene(65)
  await click('Undo')
  await scene(68)
  await click('application.log')
  await click('Toggle EMAIL')
  await scene(72)
  await click('Toggle EMAIL')
  await scene(76)
  await click('Relationships')
  await scene(85)
  await p
    .locator('dialog')
    .getByRole('button', { name: 'response.json' })
    .first()
    .click()
  await scene(94)
  await click('application.log')
  await scene(100)
  await click('Bug report')
  await p
    .locator('textarea')
    .nth(2)
    .pressSequentially('Submit the checkout form with an expired session.', {
      delay: 65,
    })
  await scene(106)
  await click('Done')
  await scene(110)
  await ctx.setOffline(true)
  await click('Privacy')
  await scene(116)
  await click('Close')
  await p.reload()
  await click('Initialize models')
  await p.getByText('Models ready').waitFor()
  await click('Failed API')
  await p.getByText('Review & verify').waitFor()
  await scene(126)
  await click('headers.txt')
  await scene(131)
  await click('terminal.png')
  await scene(135)
  await click('Review & verify')
  await scene(138)
  await p.getByRole('checkbox').check()
  await scene(140)
  await click('Verify package')
  await p.getByText('Verified package').waitFor()
  await scene(146)
  const dl = p.waitForEvent('download')
  await click('Download ZIP')
  const zip = await JSZip.loadAsync(readFileSync(await (await dl).path()))
  const get = (name) => zip.file('reprokit-package/' + name).async('text')
  await scene(149)
  await card(
    'artifact-002.json',
    await get('artifacts/artifact-002.json'),
    'EXTRACTED   /   REPROKIT-PACKAGE.ZIP',
  )
  await scene(155)
  await card(
    'review-summary.json',
    await get('review-summary.json'),
    'EXTRACTED   /   REPROKIT-PACKAGE.ZIP',
  )
  await scene(160)
  await card(
    'Inside the browser',
    'Text + screenshots → local workers\n\nBERT q8 · ONNX Runtime WASM · Tesseract OCR\nPattern and field scans → shared entity registry\nReview → canvas masks → rescan → SHA-256 + ZIP',
    'REPROKIT   /   ARCHITECTURE',
  )
  await scene(167)
  await card(
    'Measured on synthetic evidence',
    Object.entries(data.scores)
      .map(
        ([k, v]) =>
          k.padEnd(12) +
          '  F1 ' +
          v.f1.toFixed(3) +
          '    FP ' +
          v.fp.length +
          '    FN ' +
          v.fn.length,
      )
      .join('\n') +
      '\n\n' +
      data.removed +
      ' of ' +
      data.total +
      ' labeled occurrences removed.\nSmall fixture set. Inspect every export.',
    'REPROKIT   /   CHROMIUM   /   8 TEXT FIXTURES',
  )
  await scene(175)
  await card(
    'Share the bug. Not the secrets.',
    'Open source. Local-first. Built for developers.\n\nReproKit   ·   SLAY HACKS 2026',
    'REPROKIT',
  )
  await scene(186)
  await ctx.close()
  await video.saveAs('release/footage.webm')
} finally {
  await browser.close()
  server.httpServer.close()
}
