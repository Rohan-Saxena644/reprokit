import { createWorker, OEM, type Worker as OCR } from 'tesseract.js'
export type Span = { start: number; end: number }
export type AI = Span & { kind: string }
export type Box = { x: number; y: number; w: number; h: number }
export type Word = Span & { box: Box }
let ner: Worker | undefined,
  ocr: OCR | undefined,
  epoch = 0
function timed<T>(p: Promise<T>, ms: number) {
  let id: number
  return Promise.race([
    p,
    new Promise<never>((_, reject) => {
      id = window.setTimeout(
        () => reject(Error('Local worker timed out. Clear session and retry.')),
        ms,
      )
    }),
  ]).finally(() => clearTimeout(id))
}
export function classify(text: string | null, progress?: (p: number) => void) {
  return timed(
    new Promise<AI[]>((resolve, reject) => {
      if (!ner) return reject(Error('Model unavailable'))
      const fail = () =>
        reject(Error('Local NER failed. Clear session and retry.'))
      ner.onerror = fail
      ner.onmessage = ({ data }) =>
        data.error
          ? fail()
          : data.result
            ? resolve(data.result)
            : progress?.(data.progress)
      ner.postMessage(
        text ?? { assetPath: new URL('./local/', document.baseURI).pathname },
      )
    }),
    180000,
  )
}
export async function init(progress: (p: number) => void) {
  const version = epoch
  ner = new Worker(new URL('./ner.worker.ts', import.meta.url), {
    type: 'module',
  })
  await classify(null, progress)
  if (epoch !== version) throw Error('Canceled')
  const root = new URL('./local/', document.baseURI).href
  const worker = await timed(
    createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: root + 'worker.min.js',
      workerBlobURL: false,
      corePath: root + 'tesseract-core-lstm.wasm.js',
      langPath: root.slice(0, -1),
      cacheMethod: 'none',
      errorHandler: () => {},
    }),
    60000,
  )
  if (epoch !== version) {
    await worker.terminate()
    throw Error('Canceled')
  }
  ocr = worker
}
export function stop() {
  epoch++
  ner?.terminate()
  ner = undefined
  void ocr?.terminate()
  ocr = undefined
}
export async function readImage(canvas: HTMLCanvasElement) {
  if (!ocr) throw Error('Initialize OCR to load screenshots.')
  const { data } = await timed(
    ocr.recognize(canvas, {}, { blocks: true, text: true }),
    45000,
  )
  let text = ''
  const words: Word[] = []
  for (const block of data.blocks ?? [])
    for (const para of block.paragraphs)
      for (const line of para.lines) {
        for (const word of line.words) {
          const { x0, y0, x1, y1 } = word.bbox
          const start = text.length
          text += word.text
          words.push({
            start,
            end: text.length,
            box: {
              x: Math.max(0, x0 - 5),
              y: Math.max(0, y0 - 5),
              w: x1 - x0 + 10,
              h: y1 - y0 + 10,
            },
          })
          text += ' '
        }
        text = text.trimEnd() + '\n'
      }
  return {
    words,
    text,
    uncertain:
      !words.length ||
      data.confidence < 80 ||
      data.text.replace(/\s/g, '') !== text.replace(/\s/g, ''),
  }
}
