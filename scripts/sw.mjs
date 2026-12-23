import { readdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
const list = readdirSync('dist', { recursive: true }).filter(
  (s) => s.includes('.') && !s.endsWith('sw.js'),
)
for (const p of list.filter((s) => s.startsWith('assets/ort-wasm-')))
  unlinkSync('dist/' + p)
const urls = list.filter((s) => !s.startsWith('assets/ort-wasm-'))

writeFileSync(
  'dist/sw.js',
  `const base = new URL(self.registration.scope).pathname
const prefix = 'reprokit:' + encodeURIComponent(base) + ':'
const cache = prefix + '${randomUUID()}', urls=${JSON.stringify(urls)}.map(p=>base+p)
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls)))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k)
 await clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url), path=u.pathname===base?base+'index.html':u.pathname
 if(u.origin===location.origin&&!u.search&&urls.includes(path)&&e.request.method==='GET')
 e.respondWith(caches.open(cache).then(c=>c.match(path)).then(r=>r||fetch(e.request)))
}`,
)
