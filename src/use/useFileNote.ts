/**
 * Gives a file out of the app and says what became of it: "saved", "that did not work", or, on the iPhone, "the file is ready" with a button. The iPhone opens
 * its share sheet only right after a tap; a film or a backup takes longer to make than that, so the person taps once more on the note. The note is one small
 * window for the whole app (`FileNote.vue` in `App.vue`), so no page needs its own.
 */
import { ref, shallowRef } from 'vue'
import { requireParent } from '@/use/useParentalGate'
import { deliverFile, download, isNative, loadFile, saveInBrowser, type Delivery, type ShareWords } from '@/utils/deliverFile'

export type FileNoteKind = 'loading' | 'ready' | 'saved' | 'failed'

const kind = ref<FileNoteKind | null>(null)
/** What the button of the note "ready" does, and what closing it means. */
const waiting = shallowRef<{ go: () => void; leave: () => void } | null>(null)
/** Who the note belongs to: a file that was given away earlier must not wipe the note of a later one. */
let turn = 0
let timer: ReturnType<typeof setTimeout> | undefined

function show(k: FileNoteKind | null) {
  clearTimeout(timer)
  // a file that was still waiting for its tap is given up when something new comes
  const old = waiting.value
  waiting.value = null
  old?.leave()
  kind.value = k
  if (k === 'saved') timer = setTimeout(() => (kind.value = null), 3000)
  if (k === 'failed') timer = setTimeout(() => (kind.value = null), 6000)
}

function askForTap(): Promise<boolean> {
  show('ready')
  return new Promise((resolve) => {
    waiting.value = { go: () => resolve(true), leave: () => resolve(false) }
  })
}

/** `save`: a "save" button (a computer downloads the file); without it the file is to be sent (the share sheet, where there is one). */
export function giveFile(file: File, words: ShareWords = {}, save = false): Promise<Delivery> {
  return give(file, words, save, ++turn)
}

async function give(file: File, words: ShareWords, save: boolean, mine: number): Promise<Delivery> {
  if (save && !isNative()) {
    saveInBrowser(file)
    return 'downloaded'
  }
  let result = await deliverFile(file, isNative(), words)
  while (result === 'tap') {
    if (!(await askForTap())) return 'cancelled'
    result = await deliverFile(file, isNative(), words)
  }
  if (result === 'failed') show('failed')
  else if (mine === turn) show(result === 'saved' ? 'saved' : null)
  return result
}

/** The file could not even be read: the same note as after a failed save. */
export function noteFileFailed(): Delivery {
  show('failed')
  return 'failed'
}

/** The kind of a file by its name, where the server does not say it. */
const KINDS: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg' }
const kindOf = (name: string) => KINDS[name.split('.').pop()?.toLowerCase() ?? ''] ?? ''

/** "Save" for a file that lies on the server (a recording, a picture, a sheet). In the app it leaves the app, so the parental gate comes first; a browser downloads it as before. */
export async function giveUrl(url: string, name: string): Promise<Delivery> {
  if (!isNative()) {
    download(url, name, true)
    return 'downloaded'
  }
  if (!(await requireParent())) return 'cancelled'
  const mine = ++turn
  show('loading')
  try {
    return await give(await loadFile(url, name, kindOf(name)), {}, false, mine)
  } catch (error) {
    console.warn('[file] could not be loaded', error)
    show('failed')
    return 'failed'
  }
}

export default function useFileNote() {
  return {
    kind,
    /** The tap on the button: it has to open the share sheet at once, so nothing is awaited before. */
    go() {
      const w = waiting.value
      waiting.value = null
      kind.value = null
      w?.go()
    },
    close: () => show(null)
  }
}
