/** The screen stays on while a story is read aloud, in the browser and on Android, and goes dark again afterwards. */
import { afterEach, describe, expect, it, vi } from 'vitest'

const invoke = vi.fn()
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a: unknown[]) => invoke(...a) }))

async function load(native = false) {
  vi.resetModules()
  vi.stubEnv('VITE_APP_NATIVE', native ? 'true' : 'false')
  return (await import('@/utils/keepAwake')).keepAwake
}
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('keeping the screen on', () => {
  it('holds one lock for all who read, and gives it back after the last one', async () => {
    const release = vi.fn().mockResolvedValue(undefined)
    const request = vi.fn().mockResolvedValue({ release })
    vi.stubGlobal('navigator', { wakeLock: { request } })
    const keepAwake = await load()
    const a = keepAwake()
    const b = keepAwake()
    await a(true)
    await b(true)
    await a(false)
    expect(request).toHaveBeenCalledTimes(1)
    expect(release).not.toHaveBeenCalled()
    await b(false)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('gives the lock back when it arrives after the reading has stopped', async () => {
    const release = vi.fn().mockResolvedValue(undefined)
    let give: (v: unknown) => void = () => undefined
    vi.stubGlobal('navigator', { wakeLock: { request: () => new Promise((r) => (give = r)) } })
    const on = (await load())()
    const asked = on(true)
    await on(false)
    give({ release })
    await asked
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('asks again when the app comes back to the front', async () => {
    const request = vi.fn().mockResolvedValue({ released: true, release: vi.fn() })
    vi.stubGlobal('navigator', { wakeLock: { request } })
    const on = (await load())()
    await on(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    await on(false)
  })

  it('uses the plugin of the app on Android', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' })
    invoke.mockResolvedValue({ status: 'on' })
    const on = (await load(true))()
    await on(true)
    expect(invoke).toHaveBeenLastCalledWith('plugin:save-file|keep_awake', { on: true })
    await on(false)
    expect(invoke).toHaveBeenLastCalledWith('plugin:save-file|keep_awake', { on: false })
  })
})
