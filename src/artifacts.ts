import { type Artifact, jsonTree } from './core'
import { classify, readImage, type Box } from './local'

export function dimensions(w: number, h: number) {
  if (!w || !h || w > 5000 || h > 5000 || w * h > 8000000)
    throw Error('Image exceeds 5,000 px per side or 8 MP, or is invalid.')
}
function preflight(data: DataView, png: boolean) {
  if (
    png &&
    data.getUint32(0) === 0x89504e47 &&
    data.getUint32(4) === 0x0d0a1a0a
  )
    return dimensions(data.getUint32(16), data.getUint32(20))
  if (!png && data.getUint16(0) === 0xffd8) {
    for (let i = 2; i < data.byteLength - 9;) {
      if (data.getUint8(i++) !== 255) break
      const marker = data.getUint8(i++)
      if (marker === 255) {
        i--
        continue
      }
      if ([192, 193, 194].includes(marker))
        return dimensions(data.getUint16(i + 5), data.getUint16(i + 3))
      const n = data.getUint16(i)
      if (n < 2) break
      i += n
    }
  }
  throw Error('Invalid PNG or unsupported JPEG encoding.')
}
export function canvas(w: number, h: number) {
  dimensions(w, h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export function render(source: HTMLCanvasElement, boxes: Box[]) {
  const c = canvas(source.width, source.height),
    g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(source, 0, 0)
  g.fillStyle = '#101722'
  for (const b of boxes)
    g.fillRect(
      Math.floor(b.x),
      Math.floor(b.y),
      Math.ceil(b.w) + 1,
      Math.ceil(b.h) + 1,
    )
  return c
}
export async function png(c: HTMLCanvasElement) {
  return new Promise<Blob>((ok, fail) =>
    c.toBlob(
      (b) => (b ? ok(b) : fail(Error('PNG encoding failed.'))),
      'image/png',
    ),
  )
}
export async function ingest(f: File, ai: boolean): Promise<Artifact> {
  const ext = f.name.split('.').pop()?.toLowerCase() || ''
  const base = { bytes: f.size, name: f.name }
  if (!f.size || f.size > 8 * 1024 * 1024)
    throw Error('Select a nonempty file up to 8 MiB.')
  if (['jpg', 'jpeg', 'png'].includes(ext)) {
    if (!ai)
      throw Error('Screenshots require local OCR. Initialize the models first.')
    preflight(new DataView(await f.arrayBuffer()), ext === 'png')
    const bmp = await createImageBitmap(f)
    const image = canvas(bmp.width, bmp.height)
    image.getContext('2d')!.drawImage(bmp, 0, 0)
    bmp.close()
    const result = await readImage(render(image, []))
    if (result.text.length > 24000)
      throw Error('Crop this screenshot to reduce OCR text.')
    return {
      ...base,
      ...result,
      ext: 'png',
      image,
      ai: await classify(result.text),
    }
  }
  if (
    !['json', 'txt', 'log', 'env', 'conf', 'cfg', 'ini'].includes(ext) ||
    f.size > 24000
  )
    throw Error('Use TXT, LOG, JSON or config text up to 24 KB, PNG or JPEG.')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(
    await f.arrayBuffer(),
  )
  if (
    !text.trim() ||
    /[\x00-\x08\x0e-\x1f]|^\s*(?:<!doctype|<html|<script|MZ|PK\x03)/i.test(text)
  )
    throw Error('Empty, active or binary input rejected.')
  const json = ext === 'json' || (/^\s*[\[{]/.test(text) && isJson(text))
  if (json) jsonTree(text)
  return {
    ...base,
    text,
    ext: json ? 'json' : ext === 'log' ? 'log' : 'txt',
    ai: ai ? await classify(text) : [],
  }
}
function isJson(s: string) {
  try {
    JSON.parse(s)
    return true
  } catch {
    return false
  }
}
export const examples = [
  ['Failed API request', '403 · Logs, JSON, terminal, headers'],
  ['Database connection failure', 'Config, stack trace, terminal'],
  ['Open-source bug report', 'CLI, environment, screenshot, log'],
]
export async function example(n: number) {
  const file = (name: string, s: string) =>
    new File([s], name, { type: 'text/plain' })
  const terminal = async (...lines: string[]) => {
    const c = canvas(1100, 370),
      g = c.getContext('2d')!
    g.fillStyle = '#101825'
    g.fillRect(0, 0, 1100, 370)
    ;['#fc7779', '#ffbf61', '#5ce3ac'].forEach((color, i) => {
      g.fillStyle = color
      g.beginPath()
      g.arc(38 + 28 * i, 32, 8, 0, Math.PI * 2)
      g.fill()
    })
    g.font = '32px monospace'
    lines.forEach((line, i) => {
      g.fillStyle = ['#75edbf', '#eef3fa', '#ff9e9a', '#eef3fa'][i]
      g.fillText(line, 34, 110 + i * 63)
    })
    return new File([await png(c)], 'terminal.png')
  }
  if (n === 0)
    return [
      file(
        'application.log',
        `2026-12-02T09:14:01Z  INFO   Starting checkout
2026-12-02T09:14:02Z  INFO   POST /v1/orders
user_id=48291
email=maya@example.test
request_id=req-8712
host=checkout.internal
Authorization: Bearer demo_token_4YvB9K82

2026-12-02T09:14:03Z  ERROR  HTTP 403 Forbidden
PermissionDenied: missing orders.write
    at createOrder (orders.ts:94:11)
    at checkout (cart.ts:42:9)`,
      ),
      file(
        'response.json',
        JSON.stringify(
          {
            status: 403,
            error: 'Forbidden',
            user: { user_id: 48291, email: 'maya@example.test' },
            request_id: 'req-8712',
            scope: 'orders.write',
          },
          null,
          2,
        ),
      ),
      await terminal(
        '$ curl /v1/orders',
        'maya@example.test',
        'HTTP 403 Forbidden',
        '10.24.7.125',
      ),
      file(
        'headers.txt',
        'POST /v1/orders\nAuthorization: Bearer demo_token_4YvB9K82\nrequest_id=req-8712\nMy name is Maya Carter and I live in London.',
      ),
    ]
  if (n === 1)
    return [
      file(
        'database.env',
        'DATABASE_URL=postgresql://demo:fiction123@db.internal:5432/dev\nDB_PASSWORD=fiction123\nuser_id=66152',
      ),
      file(
        'trace.log',
        '2026-12-02T10:11:02Z ERROR ConnectionRefused db.internal\n    at connect (pool.ts:32:9)\n    at migrate (schema.ts:4:1)\nuser_id=66152',
      ),
      await terminal(
        '$ migrate --dev',
        'db.internal',
        'ERROR Connection refused',
        'Check database port',
      ),
    ]
  return [
    file(
      'output.txt',
      'My name is Alex Morgan and I live in Paris.\nI work at Microsoft.\nError: build failed in /home/alex/demo',
    ),
    file('environment.txt', 'OS=Linux\nNODE_VERSION=22\nHOME=/home/alex/demo'),
    await terminal(
      '$ npm run build',
      'alex@example.test',
      'ERROR Cannot load module',
      'Exit code 1',
    ),
    file(
      'build.log',
      '2026-11-30T10:00:00Z ERROR ModuleNotFound\n    at resolve (index.ts:10:8)\nalex@example.test\n/home/alex/demo',
    ),
  ]
}
