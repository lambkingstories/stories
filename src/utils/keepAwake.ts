/**
 * Keeps the screen on while a story is read aloud: a phone that locks itself stops the sound of a web view in the middle of the story.
 * On Android the app's own plugin holds the screen on; everywhere else the browser's wake lock does (iPhone from iOS 16.4). Where there is neither, nothing
 * happens. A wake lock is given back by the system whenever the app goes to the background, so it is asked for again when the app is back.
 *
 * Every place that reads aloud has its own switch (`keepAwake()`), and the screen may go dark again once all of them are off.
 */
interface Sentinel {
  released?: boolean
  release: () => Promise<void>
}

const holders = new Set<symbol>()
let sentinel: Sentinel | null = null
let asking = false
let listening = false

const onAndroidApp = () => import.meta.env.VITE_APP_NATIVE === 'true' && /Android/i.test(navigator.userAgent ?? '')

async function android(on: boolean): Promise<boolean> {
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    await invoke('plugin:save-file|keep_awake', { on })
    return true
  } catch (error) {
    console.warn('[awake] the screen could not be kept on by the app', error)
    return false
  }
}

async function ask(): Promise<void> {
  if (asking || (sentinel && !sentinel.released)) return
  const lock = (navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } }).wakeLock
  if (!lock) return
  asking = true
  try {
    sentinel = await lock.request('screen')
  } catch {
    // not allowed right now (battery saver, app in the background)
    sentinel = null
  } finally {
    asking = false
  }
  // switched off while the system was still answering
  if (!holders.size) await letGo()
}

async function letGo(): Promise<void> {
  const s = sentinel
  sentinel = null
  try {
    await s?.release()
  } catch {
    // it was given back already
  }
}

async function update(): Promise<void> {
  if (onAndroidApp() && (await android(holders.size > 0))) return
  if (holders.size) await ask()
  else await letGo()
}

function listen() {
  if (listening || typeof document === 'undefined') return
  listening = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && holders.size) void update()
  })
}

/** A switch of its own for one place: `on(true)` while it reads, `on(false)` when it is silent. Calling it twice with the same value does nothing. */
export function keepAwake(): (on: boolean) => Promise<void> {
  const me = Symbol('reading')
  return async (on: boolean) => {
    if (on === holders.has(me)) return
    const before = holders.size > 0
    if (on) holders.add(me)
    else holders.delete(me)
    listen()
    if (before !== holders.size > 0) await update()
  }
}
