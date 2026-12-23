import {
  pipeline,
  env,
  type TokenClassificationPipeline,
} from '@huggingface/transformers'
env.allowRemoteModels = false
env.allowLocalModels = true
env.useBrowserCache = false
Object.assign(env.backends.onnx.wasm!, {
  numThreads: 1,
})
let model: TokenClassificationPipeline
const kinds: Record<string, string> = {
  PER: 'PERSON',
  LOC: 'LOCATION',
  ORG: 'ORG',
  MISC: 'OTHER',
}

async function infer(text: string) {
  const hits: { start: number; end: number; kind: string }[] = []
  for (let base = 0; base < text.length;) {
    const chunk = text.slice(base, base + 410)
    const result = await model(chunk, { ignore_labels: [] })
    let p = 0,
      last: (typeof hits)[number] | undefined
    for (const token of result.flat()) {
      const part = token.word.replace(/^##/, '')
      while (/\s/.test(chunk[p] || '')) p++
      const i = chunk.indexOf(part, p)
      if (i < 0) {
        last = undefined
        continue
      }
      p = i + part.length
      const kind = kinds[token.entity.slice(2)]
      if (!kind || token.score < 0.6) {
        last = undefined
        continue
      }
      if (
        last &&
        last.kind === kind &&
        (token.entity.startsWith('I') || token.word.startsWith('##')) &&
        /^\s*$/.test(text.slice(last.end, i + base))
      )
        last.end = p + base
      else {
        last = { start: i + base, end: p + base, kind }
        hits.push(last)
      }
    }
    if (base + chunk.length >= text.length) break
    base += 345
  }
  return hits.filter((h) => {
    const s = text.slice(h.start, h.end)
    return (
      !/^(ERROR|WARN|INFO|DEBUG|HTTP)\b/.test(s) &&
      s.length >= 3 &&
      !/^[A-Z_]+$/.test(s) &&
      !/[a-zA-Z0-9_]/.test(text[h.start - 1] || '') &&
      !/[a-zA-Z0-9_]/.test(text[h.end] || '') &&
      !/^(Error|Forbidden|Permission|Connection|Cannot|Check|Exit|Denied)$/.test(
        s,
      )
    )
  })
}
self.onmessage = async ({ data }) => {
  try {
    if (typeof data !== 'string') {
      const root = new URL(data.assetPath, location.origin)
      if (root.origin !== location.origin) throw Error('Invalid model origin')
      env.localModelPath = root.pathname
      env.backends.onnx.wasm!.wasmPaths = root.href
      model = await (
        pipeline as unknown as (
          task: string,
          id: string,
          opts: object,
        ) => Promise<TokenClassificationPipeline>
      )('token-classification', 'ner', {
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (e: {
          status: string
          file: string
          progress: number
        }) => {
          if (e.status === 'progress' && e.file.endsWith('.onnx'))
            postMessage({ progress: Math.round(e.progress) })
        },
      })
      postMessage({ result: [] })
    } else postMessage({ result: await infer(data) })
  } catch (e) {
    if (typeof data !== 'string') console.error(e)
    postMessage({ error: true })
  }
}
