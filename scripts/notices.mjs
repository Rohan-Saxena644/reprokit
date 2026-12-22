import {
  readFileSync,
  readdirSync,
  existsSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from 'node:fs'
const out = 'dist/notices/'
mkdirSync(out, { recursive: true })
copyFileSync('LICENSE', out + 'LICENSE.txt')
copyFileSync('docs/THIRD_PARTY_NOTICES.md', out + 'THIRD_PARTY_NOTICES.txt')
const licenses = []
for (const [path, pkg] of Object.entries(
  JSON.parse(readFileSync('package-lock.json')).packages,
)) {
  if (!path || pkg.dev || !existsSync(path)) continue
  const name = path.split('node_modules/').at(-1)
  const terms = readdirSync(path)
    .filter((n) =>
      /^(?:licen[sc]e|notice|copying)(?:\.(?:txt|md|markdown))?$/i.test(n),
    )
    .map((n) => readFileSync(path + '/' + n, 'utf-8'))
  licenses.push(
    [name + ' ' + pkg.version + ' ' + pkg.license, ...terms].join('\n'),
  )
}
licenses.push(
  'ONNX Runtime Web\nCopyright (c) Microsoft Corporation. All rights reserved.\n' +
    readFileSync('LICENSE', 'utf8').split('contributors\n')[1],
)
writeFileSync(out + 'licenses.txt', licenses.join('\n\n'))
