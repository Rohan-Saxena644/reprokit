import { test, expect } from 'vitest'
import * as fc from 'fast-check'
import JSZip from 'jszip'
import {
  type Artifact,
  defaults,
  detect,
  resolve,
  replace,
  scan,
  jsonTree,
} from '../src/core'
import { filename, build, verifyText, timeline } from '../src/package'
import { dimensions } from '../src/artifacts'
const file = (text: string, json = false): Artifact => ({
  text,
  ext: json ? 'json' : 'log',
  name: '../../customer.log',
  bytes: 0,
  ai: [],
})
const sanitize = (f: Artifact) => replace(f.text, resolve([f]))
test.each([
  'password=demo',
  'api_key = "demo"',
  'Authorization: Basic demo',
  'Bearer fake',
  'postgres://user:test@db.internal',
  'https://a:test@internal',
  'eyJ123.abc.xyz',
  '-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----',
  'SESSION_ID=sample',
  'ghp_123456789abc',
])('protects %s', (s) => {
  expect(scan(s).some((h) => h.kind === 'SECRET')).toBe(true)
  expect(sanitize(file(s))).toContain('REMOVED_')
})
test('nested structured values, escaped strings, keys and custom fields', () => {
  const f = file(
    '{"a@b.test":[{"password":"\\\\u0041","account_id":82,"pin":"red"}]}',
    true,
  )
  const hits = resolve([f], { ...defaults, fields: 'pin' })
  expect(JSON.parse(replace(f.text, hits))).toEqual({
    EMAIL_001: [
      {
        password: 'REMOVED_001',
        account_id: 'ACCOUNT_001',
        pin: 'REMOVED_002',
      },
    ],
  })
})
test('UTF-16 and AI offsets', () => {
  const f = file('😀 Zoë  London')
  f.ai = [
    { kind: 'PERSON', start: 3, end: 6 },
    { kind: 'LOCATION', start: 8, end: 14 },
  ]
  expect(sanitize(f)).toBe('😀 PERSON_001  LOCATION_001')
})
test('adjacent overlap never uncovers required credentials', () => {
  const f = file('before token=example after')
  const hits = resolve([f], { ...defaults, terms: 'example af' })
  expect(replace(f.text, hits)).toBe('before token=REMOVED_001ter')
  expect(
    resolve([f], defaults, new Set(hits.map((h) => h.id)))[0].ignored,
  ).toBe(false)
})
test('pseudonyms avoid collisions and stay consistent', () => {
  fc.assert(
    fc.property(
      fc.uniqueArray(fc.integer({ min: 1, max: 99999 }), {
        minLength: 2,
        maxLength: 24,
      }),
      (ns) => {
        const a = file('USER_001\n' + ns.map((n) => 'user_id=' + n).join('\n'))
        const hits = resolve([a, a])
        expect(new Set(hits.map((h) => h.alias)).size).toBe(ns.length)
        expect(hits[0].alias).toBe('USER_002')
        expect(hits[0].alias).toBe(hits[ns.length].alias)
      },
    ),
  )
})
test('JSON remains valid for generated scalar replacements', () => {
  fc.assert(
    fc.property(fc.string(), fc.integer(), (token, n) => {
      const a = file(
        JSON.stringify({ inner: [{ token, user_id: n }], status: 403 }),
        true,
      )
      expect(JSON.parse(sanitize(a)).status).toBe(403)
    }),
  )
})
test('replacement boundaries preserve unrelated suffixes', () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[a-z]{2,30}$/), (v) => {
      const a = file('left password=' + v + ' !right')
      expect(sanitize(a)).toBe('left password=REMOVED_001 !right')
    }),
  )
})
test('invalid input bounded', () => {
  expect(() => jsonTree('['.repeat(41))).toThrow()
  expect(() => jsonTree('{"x":0,"x":1}')).toThrow()
  expect(() => dimensions(4999, 4999)).toThrow()
})
test('export rejects known values, including escaped JSON', () => {
  const hits = resolve([file('password=demo')])
  expect(() => verifyText('{"data":"d\\u0065mo"}', hits, true)).toThrow()
  expect(() => verifyText('API_KEY=other', [])).toThrow()
})
test('ZIP contains sanitized evidence only', async () => {
  const a = file('HTTP 403\npassword=fiction123\nemail=a@example.test')
  expect(filename(0, a)).toBe('artifacts/artifact-001.log')
  const { blob } = await build([a], resolve([a]), [], [], 'deterministic')
  const zip = await JSZip.loadAsync(await blob.arrayBuffer())
  for (const f of Object.values(zip.files)) {
    expect(f.name).not.toMatch(/customer|\.\./)
    expect(await f.async('text')).not.toMatch(/fiction123|a@example|customer/)
  }
  expect(
    await zip
      .file('reprokit-package/artifacts/artifact-001.log')!
      .async('text'),
  ).toContain('403')
})
test('sort observations without guessing missing times', () => {
  const events = timeline([
    'ERROR\n2026-12-12T01:00:00Z done\n2026-01-01T01:00:00Z begin',
  ])
  expect(events[0].event).toContain('begin')
  expect(events[2].timestamp).toBeNull()
})
test('bare credential fragments cannot survive generation', () => {
  for (const text of [
    'Authorization: Bearer bareSecret987',
    'postgres://user:bareSecret987@db.local',
  ])
    expect(() =>
      verifyText('details bareSecret987', resolve([file(text)])),
    ).toThrow()
})
test('a repeated AI name is protected even when only classified once', () => {
  const a = file('Eva Rose')
  a.ai = [{ kind: 'PERSON', start: 0, end: 8 }]
  const hits = resolve([a, file('User: Eva Rose')])
  expect(hits.map((h) => h.alias)).toEqual(['PERSON_001', 'PERSON_001'])
})

test('a sanitized JSON authorization field can pass the entire ZIP check', async () => {
  const a = file(
    '{"authorization":"Bearer fictionalExample123","status":403}',
    true,
  )
  const hits = resolve([a])
  expect(JSON.parse(replace(a.text, hits))).toEqual({
    authorization: 'REMOVED_001',
    status: 403,
  })
  await expect(
    build([a], hits, [], [], 'deterministic'),
  ).resolves.toHaveProperty('blob')
})
test('decoded JSON credential fields and embedded secret strings are checked', () => {
  for (const raw of [
    '{"auth\\u006frization":"plainExample"}',
    '{"accounts":[{"token":"demo123"}]}',
    '{"log":"Authorization: Bearer demo123"}',
  ])
    expect(() => verifyText(raw, [], true)).toThrow(/Credential/)
})
test('credentials take precedence inside a nested ID field', () => {
  const a = file('{"user_id":{"password":"demoExample"}}', true)
  const [hit] = resolve([a])
  expect(hit.kind).toBe('SECRET')
  expect(resolve([a], defaults, new Set([hit.id]))[0].ignored).toBe(false)
})
