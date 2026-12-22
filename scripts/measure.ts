import { init, classify, readImage } from '../src/local'
import { detect, resolve, replace } from '../src/core'
import { example } from '../src/artifacts'
const rows = [
  ['My name is Maya Carter and I live in London.', ['Maya Carter', 'London']],
  [
    'Alex Morgan works at Microsoft in Paris.',
    ['Alex Morgan', 'Microsoft', 'Paris'],
  ],
  [
    'HTTP 403 Forbidden\nemail=maya@example.test\nuser_id=48291',
    ['maya@example.test', '48291'],
  ],
  [
    '{"email":"maya@example.test","user_id":48291,"token":"demoSecret92","status":403}',
    ['maya@example.test', '48291', 'demoSecret92'],
  ],
  [
    'API_KEY=sampleKey219\npassword=fixturePass22\nAuthorization: Bearer demo-xyz',
    ['sampleKey219', 'fixturePass22', 'Bearer demo-xyz'],
  ],
  [
    'ERROR /home/maya/dev\n10.2.3.4\nservice.internal',
    ['/home/maya/dev', '10.2.3.4', 'service.internal'],
  ],
  ['HTTP 200 OK\nbuild=1178\nversion=2.1\nat render (cart.ts:21:4)', []],
  ['Grace Parker joined Orion Labs.', ['Grace Parker', 'Orion Labs']],
] as const
async function run() {
  await init(() => {})
  const files = [],
    ms = [],
    ocr = []
  for (const [text] of rows) {
    const start = performance.now(),
      ai = await classify(text)
    ms.push(Math.round(performance.now() - start))
    files.push({
      text,
      ext: text.startsWith('{') ? 'json' : 'txt',
      ai,
      name: '',
      bytes: 0,
    })
  }
  for (let n = 0; n < 3; n++) {
    const f = (await example(n)).find((f) => f.name.endsWith('.png'))!
    const bmp = await createImageBitmap(f),
      c = document.createElement('canvas')
    c.width = bmp.width
    c.height = bmp.height
    c.getContext('2d')!.drawImage(bmp, 0, 0)
    const start = performance.now(),
      result = await readImage(c)
    ocr.push({
      ms: Math.round(performance.now() - start),
      text: result.text,
      detected: detect({ ...files[0], text: result.text, ai: [] }).map(
        (h) => h.value,
      ),
    })
  }
  const scores = {}
  for (const mode of ['patterns', 'ner', 'combined']) {
    let tp = 0
    const fp = [],
      fn = []
    for (const [i, a] of files.entries()) {
      const truth = [...rows[i][1]]
      const found =
        mode === 'ner'
          ? a.ai.map((h) => a.text.slice(h.start, h.end))
          : detect({ ...a, ai: mode === 'patterns' ? [] : a.ai }).map(
              (h) => h.value,
            )
      for (const v of new Set(found)) {
        if (truth.includes(v)) {
          tp++
          truth.splice(truth.indexOf(v), 1)
        } else fp.push(v)
      }
      fn.push(...truth)
    }
    scores[mode] = {
      tp,
      fp,
      fn,
      precision: tp / (tp + fp.length),
      recall: tp / (tp + fn.length),
      f1: (2 * tp) / (2 * tp + fp.length + fn.length),
    }
  }
  const hits = resolve(files),
    outputs = files.map((a, i) =>
      replace(
        a.text,
        hits.filter((h) => h.file === i),
      ),
    )
  const removal = rows.flatMap(([_, truth], i) =>
    truth.map((t) => !outputs[i].includes(t)),
  )
  const repeated = ['maya@example.test', '48291'].map((t) => {
    const hs = hits.filter((h) => h.value === t)
    return (
      hs.length === 2 &&
      hs[0].alias === hs[1].alias &&
      hs.every((h) => outputs[h.file].includes(h.alias))
    )
  })
  const diagnostic = ['403', '403', '200', '1178', 'render'].map((s, i) =>
    outputs[[2, 3, 6, 6, 6][i]].includes(s),
  )
  return {
    scores,
    ms,
    ocr,
    removed: removal.filter(Boolean).length,
    total: removal.length,
    repeated,
    diagnostic,
  }
}
run().then((r) => (document.body.innerText = JSON.stringify(r)))
