import { parseTree, type Node } from 'jsonc-parser'
import type { AI, Box, Word } from './local'

export type Artifact = {
  name: string
  ext: 'txt' | 'log' | 'json' | 'png'
  text: string
  ai: AI[]
  image?: HTMLCanvasElement
  words?: Word[]
  uncertain?: boolean
  bytes: number
}
export type Options = {
  fields: string
  terms: string
  paths: boolean
  hosts: boolean
  times: boolean
  ids: boolean
}
export const defaults: Options = {
  fields: '',
  terms: '',
  paths: true,
  hosts: true,
  times: false,
  ids: true,
}
export type Hit = AI & { value: string; method: string; quote?: boolean }
export type Finding = Hit & {
  file: number
  id: string
  alias: string
  boxes: Box[]
  ignored: boolean
}
const priority = (h: Hit) =>
  h.kind === 'SECRET'
    ? 6
    : h.method === 'Manual'
      ? 5
      : h.method === 'JSON'
        ? 4
        : h.method === 'Pattern'
          ? 3
          : h.method === 'Entropy'
            ? 2
            : 1
export function merge(hits: Hit[], text: string) {
  const out: Hit[] = []
  for (const h of hits.sort(
    (a, b) => a.start - b.start || priority(b) - priority(a) || b.end - a.end,
  )) {
    const last = out.at(-1)
    if (!last || h.start >= last.end) {
      out.push({ ...h })
      continue
    }
    const top = priority(h) > priority(last) ? h : last
    // Partial intersections expand the protected interval. No lower-priority
    // rule can uncover a portion of an already protected credential.
    if (h.end > last.end || top === h) {
      const end = Math.max(last.end, h.end),
        start = last.start
      out[out.length - 1] = {
        ...top,
        start,
        end,
        value:
          top.start === start && top.end === end
            ? top.value
            : text.slice(start, end),
      }
    }
  }
  return out
}
const patterns: [string, RegExp][] = [
  [
    'SECRET',
    /-----BEGIN [\w ]*PRIVATE KEY-----[\s\S]*?(?:-----END [\w ]*PRIVATE KEY-----|$)/g,
  ],
  [
    'SECRET',
    /\b(?:postgres(?:ql)?|mysql|redis(?:s)?|mongodb(?:\+srv)?|amqp|mssql):\/\/[^\s"'<>]+|\b[a-z]+:\/\/[^/\s:@]+:[^\s/@]+@[^\s"']+/gi,
  ],
  [
    'SECRET',
    /\b(?:authorization|proxy-authorization|cookie|set-cookie)[ \t]*[:=][ \t]*([^\r\n]+)/gi,
  ],
  ['SECRET', /\b(?:Bearer|Basic)\s+([^\s"',;]+)/gi],
  [
    'SECRET',
    /\b(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|(?:AKIA|ASIA)[A-Z0-9]{16}|gh[pousr]_[\w]{12,}|sk[-_][\w-]{12,}|AIza[\w-]{30,}|xox[baprs]-[\w-]{10,})\b/g,
  ],
  ['EMAIL', /[\w.%+-]{1,128}@[\w.-]{1,200}\.[a-z]{2,32}\b/gi],
  [
    'IP',
    /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g,
  ],
  [
    'PATH',
    /(?:\/(?:Users|home|root|private|var|opt|srv)\/|[A-Z]:\\Users\\)[^\s"',)]+/gi,
  ],
  ['HOST', /\b(?:[\w-]{1,63}\.){1,8}(?:internal|corp|lan|local|intranet)\b/gi],
  [
    'TIME',
    /\b\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?/g,
  ],
]
function field(key: string, opt: Options) {
  const k = key.toLowerCase().replace(/[-_]/g, '')
  if (
    opt.fields
      .toLowerCase()
      .split(',')
      .some((f) => f.trim() === key.toLowerCase()) ||
    /(password|passwd|pwd|token|secret|apikey|accesskey|privatekey|authorization|sessionid|connectionstring|cookie|credential|databaseurl)$/.test(
      k,
    )
  )
    return 'SECRET'
  if (k === 'email') return 'EMAIL'
  if (opt.ids)
    return new Map([
      ['userid', 'USER'],
      ['accountid', 'ACCOUNT'],
      ['correlationid', 'REQUEST'],
      ['requestid', 'REQUEST'],
      ['traceid', 'REQUEST'],
    ]).get(k)
}
export function scan(text: string, opt = defaults) {
  const hits: Hit[] = []
  function add(start: number, value: string, kind: string, method = 'Pattern') {
    if (value)
      hits.push({ start, end: start + value.length, value, kind, method })
  }
  for (const [kind, re] of patterns) {
    if (
      (kind === 'PATH' && !opt.paths) ||
      (kind === 'HOST' && !opt.hosts) ||
      (kind === 'TIME' && !opt.times)
    )
      continue
    for (const m of text.matchAll(re)) {
      const v = m[1] ?? m[0]
      add(m.index + m[0].length - v.length, v, kind)
    }
  }
  for (const m of text.matchAll(
    /\b([\w.-]{1,100})["']?[ \t]*[:=][ \t]*(?:"([^"\n]+)"|'([^'\n]+)'|([^\s,;}"']+))/g,
  )) {
    const kind = field(m[1], opt),
      v = m[2] ?? m[3] ?? m[4]
    if (kind) add(m.index + m[0].lastIndexOf(v), v, kind)
  }
  for (const m of text.matchAll(/\b[A-Za-z0-9_+/=-]{24,128}\b/g)) {
    const counts = new Map<string, number>()
    for (const c of m[0]) counts.set(c, (counts.get(c) ?? 0) + 1)
    const entropy = [...counts.values()].reduce((s, n) => {
      const p = n / m[0].length
      return s - p * Math.log2(p)
    }, 0)
    if (entropy >= 4.4 && /[A-Z]/.test(m[0]) && /\d/.test(m[0]))
      add(m.index, m[0], 'POSSIBLE', 'Entropy')
  }
  for (const term of opt.terms
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)) {
    for (
      let i = text.indexOf(term);
      i >= 0;
      i = text.indexOf(term, i + term.length)
    )
      add(i, term, 'PRIVATE', 'Manual')
  }
  return hits
}
export function jsonTree(text: string) {
  let depth = 0,
    string = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (string && c === '\\') {
      i++
      continue
    }
    if (c === '"') string = !string
    if (!string && '[{'.includes(c) && ++depth > 40)
      throw Error('JSON exceeds 40 levels.')
    if (!string && ']}'.includes(c)) depth--
  }
  try {
    JSON.parse(text)
  } catch {
    throw Error('Invalid JSON. Check quotes, commas and nesting.')
  }
  const root = parseTree(text)!
  function unique(n: Node) {
    if (n.type === 'object') {
      const keys = n.children!.map((p) => p.children![0].value)
      if (new Set(keys).size !== keys.length)
        throw Error(
          'Duplicate JSON keys. Rename before importing or exporting.',
        )
    }
    n.children?.forEach(unique)
  }
  unique(root)
  return root
}
export function detect(a: Artifact, opt = defaults) {
  const segment = (s: string, base: number) => [
    ...scan(s, opt),
    ...a.ai
      .filter((h) => h.start >= base && h.end <= base + s.length)
      .map((h) => ({
        ...h,
        start: h.start - base,
        end: h.end - base,
        value: a.text.slice(h.start, h.end),
        method: 'Local AI',
      })),
  ]
  if (a.ext !== 'json') return merge(segment(a.text, 0), a.text)
  const out: Hit[] = []
  function visit(n: Node, inherited?: string) {
    if (n.type === 'property') {
      const [k, v] = n.children!
      visit(k)
      const localKind = field(k.value, opt)
      visit(v, inherited === 'SECRET' ? inherited : localKind || inherited)
      return
    }
    if (n.children) {
      for (const c of n.children) visit(c, inherited)
      return
    }
    const str = n.type === 'string',
      base = n.offset + Number(str)
    const raw = a.text.slice(base, n.offset + n.length - Number(str))
    const s = str ? String(n.value) : raw
    const local = segment(s, base)
    if (inherited && s)
      local.push({
        kind: inherited,
        start: 0,
        end: s.length,
        value: s,
        method: 'JSON',
      })
    if (!local.length) return
    if (!str || raw !== s) {
      const best = local.sort((a, b) => priority(b) - priority(a))[0]
      out.push({
        ...best,
        start: base,
        end: base + raw.length,
        value: s,
        quote: !str,
      })
    } else
      for (const h of merge(local, s))
        out.push({ ...h, start: h.start + base, end: h.end + base })
  }
  visit(jsonTree(a.text))
  return out
}
export function resolve(
  files: Artifact[],
  opt = defaults,
  ignored = new Set<string>(),
) {
  const aliases = new Map<string, string>(),
    counts = new Map<string, number>()
  const original = files.map((a) => a.text).join('\n')
  const findings: Finding[] = []
  const names = new Map(
    files.flatMap((a) =>
      a.ai.map((h) => [a.text.slice(h.start, h.end), h.kind] as const),
    ),
  )
  if (names.size > 500)
    throw Error('Too many AI candidates. Split this session.')
  files.forEach((a, file) => {
    const ai = [...a.ai]
    for (const [name, kind] of names) {
      if (!name) continue
      for (
        let i = a.text.indexOf(name);
        i !== -1;
        i = a.text.indexOf(name, i + name.length)
      ) {
        if (
          !/[a-zA-Z0-9_]/.test(a.text[i - 1] || '') &&
          !/[a-zA-Z0-9_]/.test(a.text[i + name.length] || '')
        )
          ai.push({ kind, start: i, end: i + name.length })
      }
    }
    for (const h of detect({ ...a, ai }, opt)) {
      if (findings.length >= 1000)
        throw Error('Over 1,000 findings. Split this session.')
      const id = h.kind + '\0' + h.value
      let alias = aliases.get(id)
      if (!alias) {
        const group = ['SECRET', 'POSSIBLE'].includes(h.kind)
          ? 'REMOVED'
          : h.kind
        let n = counts.get(group) ?? 0
        do {
          alias = group + '_' + String(++n).padStart(3, '0')
        } while (original.includes(alias))
        counts.set(group, n)
        aliases.set(id, alias)
      }
      const boxes =
        a.words
          ?.filter((w) => w.end > h.start && w.start < h.end)
          .map((w) => w.box) ?? []
      findings.push({
        ...h,
        file,
        id,
        alias,
        boxes,
        ignored: h.kind !== 'SECRET' && ignored.has(id),
      })
    }
  })
  return findings
}
export function replace(text: string, hits: Finding[]) {
  let cursor = 0,
    out = ''
  for (const h of hits) {
    if (h.ignored) continue
    if (h.start < cursor || h.end > text.length)
      throw Error('Invalid replacement range.')
    out +=
      text.slice(cursor, h.start) +
      (h.quote ? JSON.stringify(h.alias) : h.alias)
    cursor = h.end
  }
  return out + text.slice(cursor)
}
