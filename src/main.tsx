import {
  useState as state,
  useRef,
  useEffect,
  useMemo,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  ShieldCheck,
  LockKeyhole,
  Trash2,
  FileText,
  Braces,
  Terminal,
  Image,
  Plus,
  CloudOff,
  ArrowRight,
  Upload,
  ScanLine,
  Check,
  Network,
  X,
  SlidersHorizontal,
  Download,
  Copy,
  Eye,
  EyeOff,
  Database,
  GitBranch,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  LoaderCircle,
  Cpu,
  ClipboardPaste,
  ShieldAlert,
  SquareDashedMousePointer,
  RotateCcw,
} from 'lucide-react'
import { init, stop, classify, type Box } from './local'
import { defaults, resolve, replace, type Artifact, type Finding } from './core'
import { ingest, examples, example, render } from './artifacts'
import { build, prompts, verifyText } from './package'
import './style.css'

const icons = { json: Braces, log: Terminal, txt: FileText, png: Image }
const title = (s: string) =>
  s === 'IP'
    ? 'IP address'
    : s === 'ORG'
      ? 'Organization'
      : s === 'POSSIBLE'
        ? 'Possible secret'
        : s[0] + s.slice(1).toLowerCase()
function clear() {
  stop()
  document.querySelectorAll('input,textarea').forEach((el) => {
    ;(el as HTMLInputElement).value = ''
  })
  location.reload()
}
function Logo() {
  return (
    <div className="brand">
      <svg width="34" height="36" viewBox="0 0 36 38">
        <path fill="#69edbe" d="M18 1 34 7v13q-1 10-16 17Q3 30 2 20V7z" />
        <path
          stroke="#0a231e"
          fill="none"
          strokeWidth="3.5"
          d="m9 13 6 5-6 5m9 0h9"
        />
      </svg>
      ReproKit
    </div>
  )
}
function Art() {
  return (
    <svg className="art" viewBox="0 0 460 285" fill="none" aria-hidden>
      <defs>
        <pattern id="grid" width="32" height="18" patternUnits="userSpaceOnUse">
          <path
            d="M0 0 32 18M0 18 32 0"
            stroke="#7fd7d2"
            opacity=".12"
            strokeWidth=".7"
          />
        </pattern>
        <linearGradient id="plate" x2="1" y2="1">
          <stop stopColor="#2c4353" />
          <stop offset="1" stopColor="#13202e" />
        </linearGradient>
        <linearGradient id="shield" x2=".8" y2=".9">
          <stop stopColor="#abffe1" />
          <stop offset="1" stopColor="#28c492" />
        </linearGradient>
      </defs>
      <rect width="460" height="285" fill="url(#grid)" />
      {[76, 38, 0].map((y, i) => (
        <g transform={'translate(0 ' + y + ')'} key={i}>
          <path
            d="M66 105v9q0 6 9 10l135 75q15 8 30 0l149-83q7-4 7-11v-8"
            fill="#0d1a26"
            stroke={i === 1 ? '#48e5b0' : '#476173'}
          />
          <path
            d="M73 95 220 14q14-8 28 0l141 75q14 8 0 16l-148 83q-15 8-30 0L73 112q-15-8 0-17Z"
            fill={i === 1 ? '#124b40' : 'url(#plate)'}
            stroke={i === 1 ? '#6effce' : '#688696'}
          />
        </g>
      ))}
      <g
        transform="matrix(.86 .48 -.86 .48 230 28)"
        strokeLinecap="round"
        strokeWidth="7"
      >
        <path
          d="M12 20h45M12 42h18m14 0h64M12 65h58M12 88h29m17 0h48M12 111h48"
          stroke="#7690a0"
        />
        <path d="M76 20h38M89 65h18M72 111h33" stroke="#63eaba" />
      </g>
      <path
        d="M298 64l57 21v48q0 38-57 65-57-27-57-65V85Z"
        fill="#0c453b"
        stroke="#96ffdd"
        strokeWidth="2"
      />
      <path
        d="M305 61l57 21v48q0 38-57 65-57-27-57-65V82Z"
        fill="url(#shield)"
        stroke="#c7ffed"
        strokeWidth="2"
      />
      <path
        d="M288 116v-10a17 17 0 0 1 34 0v10"
        stroke="#103731"
        strokeWidth="8"
      />
      <rect x="278" y="114" width="54" height="40" rx="7" fill="#103731" />
      <circle cx="305" cy="132" r="5" fill="#62e6b6" />
      <path d="M305 132v9" stroke="#62e6b6" strokeWidth="5" />
      {[
        [65, 65],
        [370, 36],
        [120, 222],
        [396, 160],
      ].map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y}h12m-6-6v12`}
          stroke="#78ebc5"
          strokeWidth="2"
        />
      ))}
    </svg>
  )
}
function Modal({
  name,
  close,
  children,
}: {
  name: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="row">
        <h2>{name}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
function Code({
  a,
  hits,
  safe,
  select,
  active,
}: {
  a: Artifact
  hits: Finding[]
  safe: boolean
  select: (id: string) => void
  active: string
}) {
  const bits: ReactNode[][] = [[]]
  function add(s: string, h?: Finding) {
    s.split('\n').forEach((t, i) => {
      if (i) bits.push([])
      bits.at(-1)!.push(
        h ? (
          <mark
            key={h.start}
            className={
              (active === h.id ? 'focus ' : '') +
              (h.ignored
                ? 'skip'
                : safe
                  ? 'green'
                  : h.kind === 'SECRET'
                    ? 'red'
                    : 'amber')
            }
            onClick={() => select(h.id)}
          >
            {t}
          </mark>
        ) : (
          t
        ),
      )
    })
  }
  let p = 0
  for (const h of hits) {
    add(a.text.slice(p, h.start))
    add(
      safe && !h.ignored
        ? h.quote
          ? JSON.stringify(h.alias)
          : h.alias
        : a.text.slice(h.start, h.end),
      h,
    )
    p = h.end
  }
  add(a.text.slice(p))
  return (
    <div className="code">
      {bits.map((line, i) => (
        <div key={i}>
          <small>{i + 1}</small>
          <span>{line}</span>
        </div>
      ))}
    </div>
  )
}
function Photo({
  a,
  hits,
  extra,
  set,
  zoom,
  safe,
  selected,
  select,
}: {
  a: Artifact
  hits: Finding[]
  extra: Box[]
  set: (b: Box[]) => void
  zoom: number
  safe: boolean
  selected: string
  select: (s: string) => void
}) {
  const src = a.image!,
    ref = useRef<HTMLCanvasElement>(null),
    start = useRef<number[]>([])
  const [draft, draw] = state<Box>()
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    const approved = hits.filter((h) => !h.ignored).flatMap((h) => h.boxes)
    g.clearRect(0, 0, src.width, src.height)
    g.drawImage(safe ? render(src, [...approved, ...extra]) : src, 0, 0)
    if (!safe) {
      const outline = (b: Box, color: string) => {
        g.strokeStyle = color
        g.lineWidth = 4
        g.strokeRect(b.x, b.y, b.w, b.h)
      }
      hits.forEach((h) =>
        h.boxes.forEach((b) =>
          outline(
            b,
            h.id === selected ? '#60ffbc' : h.ignored ? '#9caabd' : '#ffb95f',
          ),
        ),
      )
      extra.forEach((b) => outline(b, '#9d9fff'))
      if (draft) outline(draft, 'white')
    }
  }, [src, hits, extra, draft, safe, selected])
  function point(e: PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect()
    return [
      Math.max(
        0,
        Math.min(
          src.width,
          Math.round(((e.clientX - r.left) * src.width) / r.width),
        ),
      ),
      Math.max(
        0,
        Math.min(
          src.height,
          Math.round(((e.clientY - r.top) * src.height) / r.height),
        ),
      ),
    ]
  }
  function rect(e: PointerEvent) {
    const [x, y] = point(e),
      [u, v] = start.current
    return {
      x: Math.min(x, u),
      y: Math.min(y, v),
      w: Math.abs(u - x),
      h: Math.abs(v - y),
    }
  }
  return (
    <div className="photo">
      <canvas
        width={src.width}
        height={src.height}
        ref={ref}
        style={{
          width: zoom + '%',
          touchAction: safe ? 'auto' : 'none',
          cursor: safe ? 'default' : 'crosshair',
        }}
        onPointerDown={(e) => {
          if (!safe) {
            start.current = point(e)
            e.currentTarget.setPointerCapture(e.pointerId)
          }
        }}
        onPointerMove={(e) => {
          if (start.current.length) draw(rect(e))
        }}
        onPointerUp={(e) => {
          if (!start.current.length) return
          const b = rect(e),
            [x, y] = point(e)
          if (b.w >= 3 && b.h >= 3) set([...extra, b])
          else {
            const index = extra.findIndex(
              (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
            )
            if (index !== -1) set(extra.filter((_, i) => i !== index))
            else
              select(
                hits.find((h) =>
                  h.boxes.some(
                    (r) =>
                      x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
                  ),
                )?.id ?? '',
              )
          }
          start.current = []
          draw(undefined)
        }}
        onPointerCancel={() => {
          start.current = []
          draw(undefined)
        }}
      />
    </div>
  )
}
type Result = Awaited<ReturnType<typeof build>>
function App() {
  const [mode, setMode] = state('Models not initialized'),
    [busy, work] = state(''),
    [files, save] = state<Artifact[]>([]),
    [current, go] = state(0),
    [modal, open] = state(''),
    [error, fail] = state(''),
    [paste, write] = state(''),
    [opt, options] = state(defaults),
    [ignored, ignore] = state(new Set<string>()),
    [manual, mask] = state<Box[][]>([]),
    [selected, select] = state(''),
    [zoom, scale] = state(100),
    [notes, note] = state(prompts.map(() => '')),
    [result, finish] = state<Result>(),
    [review, approve] = state(false),
    [offline, cache] = state(false),
    [copied, copy] = state(false),
    [sample, label] = state(''),
    [online, network] = state(navigator.onLine)
  const input = useRef<HTMLInputElement>(null)
  const full = mode === 'Models ready',
    ready = full || mode === 'Deterministic only',
    a = files[current]
  const computed = useMemo(() => {
    try {
      return { hits: resolve(files, opt, ignored), problem: '' }
    } catch (e) {
      return { hits: [], problem: (e as Error).message }
    }
  }, [files, opt, ignored])
  const { hits, problem } = computed,
    own = hits.filter((h) => h.file === current),
    extra = manual[current] ?? []
  const grouped = [...new Map(hits.map((h) => [h.id, h])).values()]
  const locations = new Map<string, Set<number>>()
  for (const h of hits) {
    if (!locations.has(h.id)) locations.set(h.id, new Set())
    locations.get(h.id)!.add(h.file)
  }
  const links = grouped.filter((h) => locations.get(h.id)!.size > 1)
  useEffect(() => {
    // Follow the same occurrence across both panes and the file inspector.
    for (const pane of document.querySelectorAll('.code, .findings')) {
      const target = pane.querySelector('mark.focus, section.picked')
      if (target) {
        const box = target.getBoundingClientRect(),
          viewport = pane.getBoundingClientRect()
        if (box.top < viewport.top || box.bottom > viewport.bottom)
          pane.scrollTop +=
            box.top - viewport.top - (viewport.height - box.height) / 2
      } else if (!selected) pane.scrollTop = 0
    }
  }, [current, selected])
  const count = hits.filter((h) => !h.ignored).length + manual.flat().length
  function reset() {
    finish(undefined)
    approve(false)
    copy(false)
    fail('')
  }
  function change(i: number) {
    go(i)
    scale(100)
    select('')
  }
  function update(boxes: Box[]) {
    reset()
    const arr = manual.slice()
    arr[current] = boxes
    mask(arr)
  }
  async function task(name: string, fn: () => Promise<void>) {
    work(name)
    fail('')
    try {
      await fn()
    } catch (e) {
      fail(
        e instanceof Error ? e.message : 'Processing failed. Check the input.',
      )
    } finally {
      work('')
    }
  }
  async function load(sampleIndex?: number) {
    setMode('Models downloading')
    await task('Loading local models', async () => {
      try {
        if (import.meta.env.PROD && 'serviceWorker' in navigator) {
          try {
            work('Downloading or checking offline assets')
            const reg = await navigator.serviceWorker.register('./sw.js')
            if (!reg.active)
              await new Promise<void>((ok, no) => {
                const w = reg.installing ?? reg.waiting
                if (!w) return no()
                w.addEventListener('statechange', () => {
                  if (w.state === 'activated') ok()
                  if (w.state === 'redundant') no()
                })
              })
            cache(true)
          } catch {
            cache(false)
          }
        }
        work('Loading local NER model')
        await init((p) =>
          work(
            p >= 100
              ? 'Starting ONNX and English OCR'
              : 'Loading NER · ' + p + '%',
          ),
        )
        setMode('Models ready')
      } catch {
        stop()
        setMode('Initialization failed')
        throw Error(
          'Model setup failed. Check local assets or use deterministic text mode.',
        )
      }
      if (sampleIndex !== undefined) await importEvidence(sampleIndex, true)
    })
  }
  useEffect(() => {
    document.documentElement.spellcheck = false
    window.addEventListener('dragover', (e) => e.preventDefault())
    window.addEventListener('drop', (e) => e.preventDefault())
    const update = () => network(navigator.onLine)
    window.addEventListener('offline', update)
    window.addEventListener('online', update)
    window.addEventListener('pagehide', stop)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) clear()
    })
  }, [])
  function add(list: File[] | number) {
    if (!ready || busy) return
    reset()
    open('')
    void task('Preparing evidence', () => importEvidence(list, full))
  }
  async function importEvidence(list: File[] | number, withAI: boolean) {
    const incoming =
      typeof list === 'number'
        ? (await example(list)).filter(
            (f) => withAI || !f.name.endsWith('.png'),
          )
        : list
    if (
      files.length + incoming.length > 12 ||
      files.reduce((s, f) => s + f.bytes, 0) +
        incoming.reduce((s, f) => s + f.size, 0) >
        24000000
    )
      throw Error('Session limit is 12 artifacts and 24 MB.')
    const all = [...files]
    for (const [i, f] of incoming.entries()) {
      work('Scanning ' + (i + 1) + ' of ' + incoming.length + ' · ' + f.name)
      all.push(await ingest(f, withAI))
    }
    resolve(all, opt, ignored)
    save(all)
    change(files.length)
    write('')
    label(typeof list === 'number' ? 'Synthetic · ' + examples[list][0] : '')
  }
  async function verify() {
    await task('Verifying generated artifacts', async () => {
      const safeNotes = []
      for (const s of notes) {
        const n: Artifact = {
          text: s,
          name: '',
          ext: 'txt',
          bytes: 0,
          ai: s && full ? await classify(s) : [],
        }
        const nh = resolve([n], opt)
        const clean = replace(
          s,
          nh.map((h) => ({
            ...h,
            alias:
              hits.find((x) => x.id === h.id && !x.ignored)?.alias ??
              'REMOVED_' + (10000 + safeNotes.length * 1000 + nh.indexOf(h)),
          })),
        )
        verifyText(clean, nh)
        safeNotes.push(clean)
      }
      finish(await build(files, hits, manual, safeNotes, mode))
      open('Verified package')
    })
  }
  const close = () => open('')
  const upload = () => input.current?.click()
  const inspect = () => open('Privacy inspector')
  const alert = error || problem
  const notice = alert && (
    <div role="alert" className="alert">
      <ShieldAlert />
      {alert}
      <button onClick={() => fail('')}>
        <X />
      </button>
    </div>
  )
  const controls = (
    <>
      <button onClick={() => open('Paste text')}>
        <ClipboardPaste />
        Paste text
      </button>
      <button className="primary" onClick={upload}>
        <Plus />
        Add files
      </button>
    </>
  )
  return (
    <>
      <input
        autoComplete="off"
        type="file"
        hidden
        multiple
        ref={input}
        accept=".txt,.log,.json,.conf,.cfg,.env,.ini,.png,.jpg,.jpeg"
        onChange={(e) => {
          add(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <header>
        <Logo />
        <span className="divide" />
        <span className="sub">Evidence workspace</span>
        <div className="spacer" />
        <button className="status" onClick={inspect}>
          <i className={full ? 'on' : ''} />
          {mode}
        </button>
        <button title="Privacy inspector" onClick={inspect}>
          <ShieldCheck />
          <span>Privacy</span>
        </button>
        <button title="Clear session" onClick={clear}>
          <Trash2 />
          <span>Clear session</span>
        </button>
      </header>
      {!a ? (
        <main className="home">
          {notice}
          <section className="hero">
            <div>
              <div className="eyebrow">
                <LockKeyhole /> Local-first debugging
              </div>
              <h1>
                Share the bug.
                <br />
                <em>Not the secrets.</em>
              </h1>
              <p>
                Sanitize logs, API responses and screenshots into a reviewed bug
                report, entirely on your device.
              </p>
            </div>
            <Art />
          </section>
          {!ready ? (
            <section className="setup">
              <span className="tile">
                <Cpu />
              </span>
              <div>
                <h3>Prepare local AI</h3>
                <p>English NER + OCR · 139 MB of public assets · No API key</p>
              </div>
              <div className="spacer" />
              <button
                className="plain"
                onClick={() => {
                  setMode('Deterministic only')
                  fail('')
                }}
              >
                Text only
              </button>
              <button className="primary" onClick={() => load()}>
                Initialize models <ArrowRight />
              </button>
            </section>
          ) : (
            <section
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                add([...e.dataTransfer.files])
              }}
            >
              <Upload />
              <h3>Drop debugging evidence here</h3>
              <p>
                TXT, LOG, JSON, config · 24 KB each{' '}
                {full ? ' · PNG, JPEG up to 8 MiB' : ''}
              </p>
              <div className="actions">{controls}</div>
            </section>
          )}
          <div className="row section">
            <h3>Try a synthetic example</h3>
            <span>
              {full
                ? 'Runs the same scanner as your files'
                : ready
                  ? 'Text only · Screenshots excluded'
                  : 'Selecting an example loads the models first (139 MB)'}
            </span>
          </div>
          <section className="examples">
            {examples.map(([name, desc], i) => {
              const Icon = [Terminal, Database, GitBranch][i]
              return (
                <button key={name} onClick={() => (ready ? add(i) : load(i))}>
                  <span className={'tile t' + i}>
                    <Icon />
                  </span>
                  <ChevronRight />
                  <strong>{name}</strong>
                  <span>
                    {ready && !full ? 'Text only · No screenshot' : desc}
                  </span>
                </button>
              )
            })}
          </section>
          <footer>
            <LockKeyhole /> Session memory only <b>·</b> No cloud inference{' '}
            <b>·</b> No account
          </footer>
        </main>
      ) : (
        <main className="desk">
          <div className="bar">
            <div className="steps">
              {['Import', 'Scan', 'Review', 'Verify', 'Export'].map((s, i) => (
                <span
                  className={
                    i < (result ? 4 : 2)
                      ? 'done'
                      : i === (result ? 4 : 2)
                        ? 'active'
                        : ''
                  }
                  key={s}
                >
                  <b>{i < (result ? 4 : 2) ? <Check /> : i + 1}</b>
                  {s}
                </span>
              ))}
            </div>
            <div className="actions">{controls}</div>
          </div>
          {notice}
          <div className="workspace">
            <aside className="inventory">
              <h4>
                Artifacts <b>{files.length}</b>
              </h4>
              {files.map((f, i) => {
                const Icon = icons[f.ext]
                return (
                  <button
                    key={i}
                    className={current === i ? 'chosen' : ''}
                    onClick={() => change(i)}
                  >
                    <Icon />
                    <span>{f.name}</span>
                    <b>{hits.filter((h) => h.file === i).length}</b>
                  </button>
                )
              })}
              <hr />
              <button onClick={() => open('Relationships')}>
                <Network />
                Relationships <b>{links.length}</b>
              </button>
              <button onClick={() => open('Scan settings')}>
                <SlidersHorizontal />
                Scan settings
              </button>
              <button onClick={() => open('Bug report')}>
                <FileText />
                Bug report
              </button>
              <div className="spacer" />
              <p>{sample || 'Private session'}</p>
              <div className="local">
                <CloudOff />
                {online ? 'On-device processing' : 'Browser offline'}
              </div>
            </aside>
            <section className="center">
              <div className="row file">
                <h3>{a.name}</h3>
                {a.image && (
                  <>
                    <button
                      aria-label="Zoom out"
                      onClick={() => scale(Math.max(100, zoom - 25))}
                    >
                      <ZoomOut />
                    </button>
                    {zoom}%
                    <button
                      aria-label="Zoom in"
                      onClick={() => scale(Math.min(400, zoom + 25))}
                    >
                      <ZoomIn />
                    </button>
                  </>
                )}
                <button
                  title="Remove artifact"
                  onClick={() => {
                    save(files.filter((_, i) => i !== current))
                    mask(
                      files
                        .map((_, i) => manual[i] ?? [])
                        .filter((_, i) => i !== current),
                    )
                    change(0)
                    reset()
                    if (files.length === 1) {
                      note(prompts.map(() => ''))
                      ignore(new Set())
                      options(defaults)
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              {a.image && (
                <div className="hint">
                  <SquareDashedMousePointer />{' '}
                  {a.uncertain ? 'Uncertain OCR. ' : ''}Check every pixel. Drag
                  on original to mask. Click a manual box to remove and redraw.{' '}
                  {extra.length > 0 && (
                    <button onClick={() => update(extra.slice(0, -1))}>
                      <RotateCcw />
                      Undo
                    </button>
                  )}
                </div>
              )}
              <div className={'panes ' + (a.image ? 'stack' : '')}>
                {[false, true].map((safe) => (
                  <article key={String(safe)}>
                    <h4>
                      {safe ? (
                        <>
                          <ShieldCheck />
                          Sanitized
                        </>
                      ) : (
                        <>
                          <Eye />
                          Original
                        </>
                      )}
                    </h4>
                    {problem ? (
                      'Preview unavailable'
                    ) : a.image ? (
                      <Photo
                        {...{
                          a,
                          hits: own,
                          extra,
                          set: update,
                          zoom,
                          safe,
                          selected,
                          select,
                        }}
                      />
                    ) : (
                      <Code
                        {...{ a, hits: own, safe, select, active: selected }}
                      />
                    )}
                  </article>
                ))}
              </div>
            </section>
            <aside className="inspector">
              <h4>
                <ScanLine /> Findings <b>{own.length}</b>
              </h4>
              <button className="outline" onClick={() => open('Scan settings')}>
                <Plus />
                Protect a term
              </button>
              <div className="findings">
                {grouped
                  .filter((h) => own.some((x) => x.id === h.id))
                  .map((h) => {
                    const here = own.find((x) => x.id === h.id)!,
                      locked = h.kind === 'SECRET'
                    return (
                      <section
                        key={h.id}
                        className={selected === h.id ? 'picked' : ''}
                        onClick={() => select(h.id)}
                      >
                        <div className="row">
                          <strong
                            className={
                              locked ? 'red' : h.ignored ? '' : 'amber'
                            }
                          >
                            {title(h.kind)}
                          </strong>
                          <small>
                            {a.image ? 'OCR + ' : ''}
                            {here.method}
                          </small>
                          <button
                            aria-label={'Toggle ' + h.alias}
                            title={
                              locked
                                ? 'Mandatory removal'
                                : h.ignored
                                  ? 'Protect across files'
                                  : 'Ignore across files'
                            }
                            aria-pressed={!h.ignored}
                            disabled={locked}
                            className={h.ignored ? '' : 'checked'}
                            onClick={() => {
                              const next = new Set(ignored)
                              if (h.ignored) next.delete(h.id)
                              else next.add(h.id)
                              ignore(next)
                              reset()
                            }}
                          >
                            {locked ? (
                              <LockKeyhole />
                            ) : h.ignored ? (
                              <EyeOff />
                            ) : (
                              <Check />
                            )}
                          </button>
                        </div>
                        <code>{h.value}</code>
                        <div className="alias">
                          {h.ignored
                            ? 'Kept in output'
                            : a.image
                              ? 'Opaque mask'
                              : h.alias}
                          <span>
                            {locations.get(h.id)!.size > 1
                              ? locations.get(h.id)!.size + ' files'
                              : '×' + own.filter((x) => x.id === h.id).length}
                          </span>
                        </div>
                      </section>
                    )
                  })}
                {!own.length && (
                  <p>
                    No matches in this artifact. Review manually before export.
                  </p>
                )}
              </div>
            </aside>
          </div>
          <div className="bottom">
            <span className="green">
              <ShieldCheck />
              {count} protected
            </span>
            <span>{hits.filter((h) => h.ignored).length} ignored</span>
            <div className="spacer" />
            <button onClick={() => open('Bug report')}>
              <FileText />
              Edit report
            </button>
            <button
              className="primary"
              disabled={!!problem}
              onClick={() =>
                open(result ? 'Verified package' : 'Review package')
              }
            >
              {result ? 'Export package' : 'Review & verify'}
              <ArrowRight />
            </button>
          </div>
        </main>
      )}
      {busy ? (
        <Modal name="Local processing" close={clear}>
          <div className="processing">
            <LoaderCircle className="spin" />
            {busy}
          </div>
          <p>
            Keep this tab open. Cancel clears the session and stops workers.
          </p>
          <button onClick={clear}>Cancel & clear</button>
        </Modal>
      ) : (
        modal && (
          <Modal name={modal} close={close}>
            {notice}
            {modal === 'Privacy inspector' && (
              <>
                <p>
                  Inference runs in local Web Workers. Only public app and model
                  files belong in the offline cache. Inputs and mappings live in
                  tab memory.
                </p>
                {Object.entries({
                  'AI and English OCR': mode,
                  'App assets': offline
                    ? 'Offline cache installed'
                    : 'Offline readiness unconfirmed',
                  Browser: online ? 'Online' : 'Offline',
                  Export: result
                    ? result.summary.status
                    : files.length
                      ? 'Review required'
                      : 'No files',
                  'Pending review': result
                    ? 'Completed'
                    : files.length + ' artifacts',
                }).map(([k, v]) => (
                  <div className="metric" key={k}>
                    {k}
                    <strong>{v}</strong>
                  </div>
                ))}
                <p>
                  After initialization, open DevTools → Network, clear the list
                  and switch to Offline. Scan a synthetic example and verify the
                  ZIP. Browser extensions and device access remain outside this
                  boundary.
                </p>
                {!ready && (
                  <button
                    onClick={() => {
                      close()
                      load()
                    }}
                  >
                    Initialize models
                  </button>
                )}
              </>
            )}
            {modal === 'Paste text' && (
              <>
                <textarea
                  autoFocus
                  spellCheck={false}
                  placeholder="Logs, JSON or configuration"
                  value={paste}
                  rows={10}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!paste}
                  onClick={() => add([new File([paste], 'snippet.txt')])}
                >
                  Scan text
                </button>
              </>
            )}
            {modal === 'Scan settings' && (
              <>
                <label>
                  Manual terms · one exact value per line
                  <textarea
                    rows={4}
                    maxLength={1500}
                    value={opt.terms}
                    onChange={(e) => {
                      options({ ...opt, terms: e.target.value })
                      reset()
                    }}
                  />
                </label>
                <label>
                  Custom secret fields · comma separated
                  <input
                    value={opt.fields}
                    maxLength={500}
                    onChange={(e) => {
                      options({ ...opt, fields: e.target.value })
                      reset()
                    }}
                  />
                </label>
                {(['paths', 'hosts', 'times', 'ids'] as const).map((k, i) => (
                  <label className="check" key={k}>
                    <input
                      type="checkbox"
                      checked={opt[k]}
                      onChange={() => {
                        options({ ...opt, [k]: !opt[k] })
                        reset()
                      }}
                    />
                    {
                      [
                        'Private filesystem paths',
                        'Internal hostnames',
                        'ISO timestamps',
                        'Account, user and request IDs',
                      ][i]
                    }
                  </label>
                ))}
                <p>
                  Applies immediately across all artifacts, including recognized
                  OCR text. Review screenshot masks manually.
                </p>
                <button className="primary" onClick={close}>
                  Done
                </button>
              </>
            )}
            {modal === 'Relationships' && (
              <>
                {!links.length && <p>No exact matches across files yet.</p>}
                {links.map((h) => (
                  <section className="relation" key={h.id}>
                    <strong>{h.ignored ? 'Ignored' : h.alias}</strong>
                    <code>{h.value}</code>
                    {files.map(
                      (f, i) =>
                        locations.get(h.id)!.has(i) && (
                          <button
                            key={i}
                            onClick={() => {
                              change(i)
                              select(h.id)
                              close()
                            }}
                          >
                            {f.name}
                            {f.image ? ' · mask' : ''}
                            <ChevronRight />
                          </button>
                        ),
                    )}
                  </section>
                ))}
              </>
            )}
            {modal === 'Bug report' && (
              <>
                <p>
                  Use sanitized descriptions. Notes are scanned during
                  verification. Inspect the generated report before sharing.
                </p>
                {prompts.map((p, i) => (
                  <label key={p}>
                    {p}
                    <textarea
                      rows={2}
                      maxLength={1500}
                      spellCheck={false}
                      value={notes[i]}
                      onChange={(e) => {
                        note(
                          notes.map((v, j) => (j === i ? e.target.value : v)),
                        )
                        reset()
                      }}
                    />
                  </label>
                ))}
                <button className="primary" onClick={close}>
                  Done
                </button>
              </>
            )}
            {modal === 'Review package' && (
              <>
                <p>
                  {files.length} artifacts · {count} transformations ·{' '}
                  {hits.filter((h) => h.ignored).length} ignored occurrences
                </p>
                {files.map((f, i) => (
                  <div className="metric" key={i}>
                    {f.name}
                    <strong>
                      {hits.filter((h) => h.file === i && !h.ignored).length +
                        (manual[i]?.length ?? 0)}{' '}
                      protected
                    </strong>
                  </div>
                ))}
                <p>
                  Ignored values remain visible. Detection can miss secrets and
                  identifying details.{' '}
                  {files.some((f) => f.image) &&
                    'Inspect each screenshot for missed pixels.'}
                </p>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={review}
                    onChange={(e) => approve(e.target.checked)}
                  />
                  I reviewed the previews, masks, ignored findings and notes.
                </label>
                <button className="primary" disabled={!review} onClick={verify}>
                  <ScanLine />
                  Verify package
                </button>
              </>
            )}
            {modal === 'Verified package' && result && (
              <>
                <h3 className="green">{result.summary.status}</h3>
                <p>{result.summary.limits} Inspect this generated report.</p>
                <pre>{result.report}</pre>
                <div className="actions">
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(result.report)
                        copy(true)
                      } catch {
                        fail(
                          'Clipboard unavailable. Select the report to copy.',
                        )
                      }
                    }}
                  >
                    <Copy />
                    {copied ? 'Copied' : 'Copy reviewed bug report'}
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      const el = document.createElement('a')
                      el.href = URL.createObjectURL(result.blob)
                      el.download = 'reprokit-package.zip'
                      el.click()
                      setTimeout(() => URL.revokeObjectURL(el.href), 1000)
                    }}
                  >
                    <Download />
                    Download ZIP
                  </button>
                </div>
              </>
            )}
          </Modal>
        )
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
