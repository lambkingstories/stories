/** A file that leaves the app: what the note says, the second tap of the iPhone, and that nothing claims to be saved when it is not. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const gate = vi.fn(() => Promise.resolve(true))
vi.mock('@/use/useParentalGate', () => ({ requireParent: () => gate() }))

async function load() {
  vi.resetModules()
  vi.stubEnv('VITE_APP_NATIVE', 'true')
  const m = await import('@/use/useFileNote')
  return { ...m, note: m.default() }
}
const file = () => new File(['x'], 'Bild.png', { type: 'image/png' })
const notAllowed = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }))

beforeEach(() => {
  gate.mockClear().mockResolvedValue(true)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the note about a file', () => {
  it('waits for one more tap when the share sheet needs it, and shares then', async () => {
    const share = vi.fn().mockImplementationOnce(notAllowed).mockResolvedValueOnce(undefined)
    vi.stubGlobal('navigator', { canShare: () => true, share })
    const { giveFile, note } = await load()
    const done = giveFile(file(), { title: 'Bild' })
    await flushPromises()
    expect(note.kind.value).toBe('ready')
    note.go()
    expect(await done).toBe('shared')
    expect(share).toHaveBeenCalledTimes(2)
    expect(note.kind.value).toBeNull()
  })

  it('is cancelled, not done, when the note is closed', async () => {
    vi.stubGlobal('navigator', { canShare: () => true, share: notAllowed })
    const { giveFile, note } = await load()
    const done = giveFile(file())
    await flushPromises()
    note.close()
    expect(await done).toBe('cancelled')
  })

  it('asks the parents before a file from the server leaves the app, and says so when it cannot be loaded', async () => {
    vi.stubGlobal('navigator', { canShare: () => true, share: vi.fn() })
    const get = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', get)
    const { giveUrl, note } = await load()
    gate.mockResolvedValueOnce(false)
    expect(await giveUrl('https://x.test/a.mp3', 'a.mp3')).toBe('cancelled')
    expect(get).not.toHaveBeenCalled()
    expect(await giveUrl('https://x.test/a.mp3', 'a.mp3')).toBe('failed')
    expect(note.kind.value).toBe('failed')
  })
})
