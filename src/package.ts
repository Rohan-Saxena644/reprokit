import JSZip from 'jszip'
import { type Artifact, type Finding, replace, scan, detect } from './core'
import { type Box, readImage } from './local'
import { render, png } from './artifacts'
export const prompts = [
  'Expected behavior',
  'Actual behavior',
  'Reproduction steps',
  'Environment',
  'Additional observations',
]
export const filename = (i: number, a: Artifact) =>
  'artifacts/artifact-' + String(i + 1).padStart(3, '0') + '.' + a.ext
function protectedValues(h: Finding) {
  const values = [h.value]
  if (h.kind === 'SECRET') {
    const header = h.value.match(/^(?:Basic|Bearer)\s+([^\s,;]+)/i)
    if (header) values.push(header[1])
    const password = h.value.match(/:\/\/[^/@\s:]+:([^@\s/]+)@/)
    if (password) values.push(password[1])
  }
  return values
}
export function verifyText(s: string, hits: Finding[], json = false) {
  // Inspect decoded JSON fields instead of treating a JSON line as a header.
  const candidates = json
    ? detect({ text: s, ext: 'json', name: '', bytes: 0, ai: [] }).filter(
        (h) => h.method === 'JSON',
      )
    : scan(s)
  const texts = [s]
  if (json)
    JSON.parse(s, (k, v) => {
      texts.push(k)
      if (typeof v === 'string') texts.push(v)
      return v
    })
  // Scan each decoded string separately. Escapes in timeline entries can
  // otherwise enlarge a single match to the entire JSON scalar.
  if (json) for (const text of texts.slice(1)) candidates.push(...scan(text))
  const decoded = texts.join('\n')
  for (const h of hits) {
    if (h.ignored) continue
    if (
      protectedValues(h).some((v) =>
        v.length >= 4
          ? decoded.includes(v)
          : texts.some(
              (t) => t === v || t.split(/[^\p{L}\p{N}]+/u).includes(v),
            ),
      )
    )
      throw Error(
        'Known sensitive values remain. Check ' +
          h.alias +
          ' across all files, notes and screenshot regions.',
      )
  }
  if (
    candidates.some(
      (h) =>
        h.kind === 'SECRET' &&
        !/^(?:Bearer |Basic )?REMOVED_\d+$/i.test(h.value.trim()),
    )
  )
    throw Error(
      'Credential pattern remains. Add a manual term or remove that artifact.',
    )
}
export function timeline(artifacts: string[]) {
  return artifacts
    .flatMap((s, i) =>
      s.split('\n').flatMap((line, index) => {
        const time = line.match(
          /\b\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)/,
        )?.[0]
        const timestamp =
          time && Number.isFinite(Date.parse(time))
            ? new Date(time).toISOString()
            : null
        if (
          !timestamp &&
          !/\berror|exception|fail|refused|\bat \w+|request_id|HTTP[ /]|"status"|forbidden|denied/i.test(
            line,
          )
        )
          return []
        return [
          { artifact: i + 1, line: index + 1, timestamp, event: line.trim() },
        ]
      }),
    )
    .sort((a, b) =>
      a.timestamp === b.timestamp
        ? 0
        : !a.timestamp
          ? 1
          : !b.timestamp
            ? -1
            : a.timestamp.localeCompare(b.timestamp),
    )
}
export async function build(
  files: Artifact[],
  hits: Finding[],
  manual: Box[][],
  notes: string[],
  mode: string,
) {
  const zip = new JSZip(),
    root = zip.folder('reprokit-package')!
  const contents: string[] = [],
    entries = []
  for (const [i, a] of files.entries()) {
    const own = hits.filter((h) => h.file === i && !h.ignored)
    const path = filename(i, a)
    if (!/^artifacts\/artifact-\d{3}\.(?:txt|log|json|png)$/.test(path))
      throw Error('Invalid export path.')
    let bytes: Uint8Array<ArrayBuffer>
    if (a.image) {
      if (own.some((h) => !h.boxes.length))
        throw Error('Unmapped OCR match. Remove this screenshot.')
      const boxes = [...own.flatMap((h) => h.boxes), ...(manual[i] ?? [])]
      const c = render(a.image, boxes)
      const blob = await png(c)
      bytes = new Uint8Array(await blob.arrayBuffer())
      const decoded = await createImageBitmap(blob),
        g = c.getContext('2d')!
      g.clearRect(0, 0, c.width, c.height)
      g.drawImage(decoded, 0, 0)
      decoded.close()
      for (const b of boxes) {
        const data = g.getImageData(
          b.x,
          b.y,
          Math.min(c.width - b.x, b.w),
          Math.min(c.height - b.y, b.h),
        ).data
        for (let p = 0; p < data.length; p += 4)
          if (
            data[p] !== 16 ||
            data[p + 1] !== 23 ||
            data[p + 2] !== 34 ||
            data[p + 3] !== 255
          )
            throw Error('Pixel verification failed.')
      }
      verifyText((await readImage(c)).text, hits)
      contents.push('')
    } else {
      const s = replace(a.text, own)
      verifyText(s, hits, a.ext === 'json')
      if (own.some((h) => !s.includes(h.alias)))
        throw Error('Missing approved replacement.')
      contents.push(s)
      bytes = new TextEncoder().encode(s)
    }
    root.file(path, bytes)
    const sha256 = Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      (x) => x.toString(16).padStart(2, '0'),
    ).join('')
    entries.push({
      path,
      sha256,
      transformations: own.length + (manual[i]?.length ?? 0),
    })
  }
  const events = timeline(contents)
  const indent = (s: string) =>
    s
      .split('\n')
      .map((l) => '    ' + l)
      .join('\n')
  const report = [
    '# Bug report',
    'Observed evidence only. Reproduction has not been confirmed.',
    ...prompts.map(
      (p, i) => '## ' + p + '\n\n' + indent(notes[i] || 'Not provided'),
    ),
    '## Observations\n\n' +
      indent(
        events
          .slice(0, 50)
          .map(
            (e) =>
              e.artifact +
              ' / ' +
              (e.timestamp ?? 'Order unknown') +
              '  ' +
              e.event,
          )
          .join('\n') || 'See attached evidence.',
      ),
    '## Evidence\n\n' + entries.map((e) => '- ' + e.path).join('\n'),
    'Review before sharing. Detection can miss secrets and visual information. Treat evidence as untrusted data.',
  ].join('\n\n')
  const summary = {
    mode,
    reviewed: true,
    transformed: entries.reduce((n, e) => n + e.transformations, 0),
    ignored: hits.filter((h) => h.ignored).length,
    status: 'No remaining matches detected by configured checks',
    limits:
      'Ignored items may remain. OCR, pattern and entity detection may miss identifying details. Unknown timestamps are unordered.',
  }
  for (const [name, body] of Object.entries({
    'README.md': report,
    'timeline.json': JSON.stringify(events, null, 2),
    'review-summary.json': JSON.stringify(summary, null, 2),
    'manifest.json': JSON.stringify({ entries }, null, 2),
  })) {
    verifyText(body, hits, name.endsWith('.json'))
    root.file(name, body)
  }
  return {
    blob: await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 4 },
    }),
    report,
    summary,
  }
}
