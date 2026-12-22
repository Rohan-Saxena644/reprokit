import { readdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
const list = readdirSync('dist', { recursive: true }).filter(
  (s) => s.includes('.') && !s.endsWith('sw.js'),
)
for (const p of list.filter((s) => s.startsWith('assets/ort-wasm-')))
  unlinkSync('dist/' + p)
const urls = list
  .filter((s) => !s.startsWith('assets/ort-wasm-'))
  .map((p) => '/' + p)
writeFileSync(
  'dist/sw.js',
  `const cache='reprokit-${randomUUID()}', urls=${JSON.stringify(urls)}
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls)))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('reprokit-')&&k!==cache)await caches.delete(k)
 await clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url), path=u.pathname==='/'?'/index.html':u.pathname
 if(u.origin===location.origin&&!u.search&&urls.includes(path)&&e.request.method==='GET')
 e.respondWith(caches.open(cache).then(c=>c.match(path)).then(r=>r||fetch(e.request)))
}`,
)
