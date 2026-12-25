/**
 * Gets a file out of the app. The web views of the phone ignore `<a download>` (the tap does nothing; Anton, 27.11.2026), so there
 * the share sheet is used ("In Dateien sichern", print, send). The Android web view has no share sheet either, so there the app's
 * own plugin opens the system's "save to" dialog. A computer browser downloads the file.
 * EVERY place that gives a file away goes through here; a plain `<a download>` anywhere else does nothing on a phone.
 */
export async function loadFile(url: string, name: string, type: string): Promise<File> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const blob = await res.blob()
  return new File([blob], name, { type: type || blob.type })
}

/**
 * What became of the file. `tap`: it is ready, but the iPhone opens its share sheet only right after a tap and making the file took longer
 * than that; the person has to tap once more (`useFileNote` asks for that tap).
 */
export type Delivery = 'shared' | 'saved' | 'cancelled' | 'downloaded' | 'tap' | 'failed'

/** Words that go along with the file in the share sheet. */
export interface ShareWords {
  title?: string
  text?: string
}

export const isNative = () => import.meta.env.VITE_APP_NATIVE === 'true'

/** Up to this size a file goes to Android in one piece; a bigger one (a film, the backup of all pictures) in parts, so that the phone does not run out of memory. */
export const ONE_PIECE = 4 * 1024 * 1024
const PART = 1024 * 1024

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

type Invoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>

async function saveInParts(invoke: Invoke, file: File): Promise<Delivery> {
  const begun = await invoke<{ status: 'open' | 'cancelled' }>('plugin:save-file|begin', { name: file.name, mime: file.type })
  if (begun.status !== 'open') return 'cancelled'
  try {
    for (let at = 0; at < file.size; at += PART) await invoke('plugin:save-file|part', { data: await base64Of(file.slice(at, at + PART)) })
    await invoke('plugin:save-file|finish', { keep: true })
    return 'saved'
  } catch (error) {
    // half a file is worse than none: it is taken away again
    await invoke('plugin:save-file|finish', { keep: false }).catch(() => undefined)
    throw error
  }
}

async function saveOnAndroid(file: File): Promise<Delivery> {
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    if (file.size > ONE_PIECE) return await saveInParts(invoke as Invoke, file)
    const res = await invoke<{ status: 'saved' | 'cancelled' }>('plugin:save-file|save', { name: file.name, mime: file.type, data: await base64Of(file) })
    return res.status
  } catch (error) {
    console.warn('[file] saving did not work', error)
    return 'failed'
  }
}

/** A computer browser: the plain download. */
export function download(href: string, name: string, newTab = false) {
  const a = document.createElement('a')
  a.href = href
  a.download = name
  if (newTab) {
    a.target = '_blank'
    a.rel = 'noopener'
  }
  document.body.appendChild(a)
  a.click()
  a.remove()
}

let before: Promise<unknown> = Promise.resolve()

/** One file after the other: a phone shows one share sheet or one "save to" dialog at a time. */
export function deliverFile(file: File, native: boolean = isNative(), words: ShareWords = {}): Promise<Delivery> {
  const mine = before.then(() => deliver(file, native, words))
  before = mine.catch(() => undefined)
  return mine
}

async function deliver(file: File, native: boolean, words: ShareWords): Promise<Delivery> {
  if (native && /Android/i.test(navigator.userAgent ?? '')) return saveOnAndroid(file)
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], ...words })
      return 'shared'
    } catch (error) {
      const name = (error as Error).name
      if (name === 'AbortError') return 'cancelled'
      console.warn('[file] sharing did not work', error)
      if (native) return name === 'NotAllowedError' ? 'tap' : 'failed'
    }
  } else if (native) {
    return 'failed'
  }
  saveInBrowser(file)
  return 'downloaded'
}

export function saveInBrowser(file: File) {
  const url = URL.createObjectURL(file)
  download(url, file.name)
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
