import { prependBaseUrl } from '@/utils/function'

// Routed through `prependBaseUrl` so the production GH-Pages builds
// (which serve under `/little-bible-stories/<flavor>/`) resolve the
// asset under the deploy subpath instead of the origin root.
export const PLACEHOLDER_IMAGE = prependBaseUrl('images/placeholder.webp')

// Returns the first non-empty candidate or the placeholder. Used wherever
// a book preview/cover URL may be missing (legacy data, optimistic UI,
// or while the API response hasn't returned yet).
export function withPlaceholder(...candidates: Array<string | undefined | null>): string {
  for (const c of candidates) if (c) return c
  return PLACEHOLDER_IMAGE
}

/**
 * Waiting times (ms) before a picture that did not come is asked for again. The book server makes the small versions (`?w=`) two at a time and may be waking up, so a
 * full shelf can lose some pictures the first time (Anton 30.12.2026: grey covers at "Der Christus Code", all of them were on the server).
 */
const RETRY_AFTER = [1500, 5000, 15000, 45000]
/** After that it is asked for once in a while as long as the page is open (a Wi-Fi without internet, for example). */
const RETRY_LATER = 300_000
/** So many pictures are asked for again at the same time (a shelf of grey covers must not be the next rush on the server). */
const RETRY_PARALLEL = 4

/** Pictures that show the placeholder for now, and what belongs there. */
const missing = new WeakMap<HTMLImageElement, { url: string }>()
let running = 0
const queue: (() => void)[] = []
function next() {
  while (running < RETRY_PARALLEL && queue.length) {
    running++
    queue.shift()!()
  }
}

/** The picture itself, loaded beside the page: true when it came. */
function loads(url: string, wanted: () => boolean): Promise<boolean> {
  return new Promise((resolve) => {
    queue.push(() => {
      // the page was left while the picture was waiting for its turn: the others go first
      if (!wanted()) {
        running--
        return resolve(false)
      }
      const probe = new Image()
      let over = false
      const done = (ok: boolean) => {
        if (over) return
        over = true
        clearTimeout(patience)
        running--
        next()
        resolve(ok)
      }
      // a server that never answers must not hold the place of the others
      const patience = setTimeout(() => {
        done(false)
        probe.src = ''
      }, 60_000)
      probe.onload = () => done(true)
      probe.onerror = () => done(false)
      probe.src = url
    })
    next()
  })
}

const online = () => (navigator.onLine === false ? new Promise<void>((resolve) => window.addEventListener('online', () => resolve(), { once: true })) : Promise.resolve())
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Asks again until the picture comes; stops when the place is gone or shows another picture by now. */
async function bringBack(el: HTMLImageElement, url: string) {
  const job = { url }
  missing.set(el, job)
  const stillMissing = () => missing.get(el) === job && el.isConnected && el.src.endsWith(PLACEHOLDER_IMAGE)
  for (let i = 0; ; i++) {
    await wait(RETRY_AFTER[i] ?? RETRY_LATER)
    await online()
    if (!stillMissing()) return
    // near the end the original instead of the small version: the server only has to send the file
    const ask = i === RETRY_AFTER.length - 2 ? url.replace(/\?w=\d+$/, '') : url
    const came = await loads(ask, stillMissing)
    if (!stillMissing()) return
    if (came) {
      missing.delete(el)
      el.src = ask
      return
    }
  }
}

// `@error` handler — shows the placeholder when the network/decoder fails on the real image, and asks for a picture from the
// net again a few times. Idempotent: if already pointing at the placeholder, do nothing so we don't loop.
export function onImgFallback(event: Event): void {
  const el = event.target as HTMLImageElement | null
  if (!el) return
  if (el.src.endsWith(PLACEHOLDER_IMAGE)) return
  const url = el.src
  el.src = PLACEHOLDER_IMAGE
  if (/^https?:/i.test(url)) void bringBack(el, url)
}
