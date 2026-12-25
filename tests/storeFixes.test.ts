import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deliverFile, ONE_PIECE } from '@/utils/deliverFile'
import { startPrice } from '@/use/usePurchases'

const invoke = vi.fn()
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke: (...a: unknown[]) => invoke(...a) }))

// Anton, TestFlight 27.11.2026: the parental question opened behind the book, the PDF was not saved, the start price was promised to a subscriber.
const phase = (micros: number, price: string) => ({ priceAmountMicros: micros, formattedPrice: price }) as never

describe('the findings from the first test on the iPad', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('puts the parental question above the book reader and the games', () => {
    const gate = readFileSync('src/components/molecules/ParentalGateModal.vue', 'utf-8')
    expect(gate).toMatch(/\.gate-backdrop\r?\n  z-index: 10000/)
  })

  it('hands a file to the share sheet', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { canShare: () => true, share })
    const file = new File(['x'], 'Buch.pdf', { type: 'application/pdf' })
    expect(await deliverFile(file, true)).toBe('shared')
    expect(share).toHaveBeenCalledWith({ files: [file] })
  })

  it('says so when the phone cannot share, and stays quiet when the person closes the sheet', async () => {
    const file = new File(['x'], 'Buch.pdf', { type: 'application/pdf' })
    vi.stubGlobal('navigator', {})
    expect(await deliverFile(file, true)).toBe('failed')
    vi.stubGlobal('navigator', { canShare: () => true, share: () => Promise.reject(Object.assign(new Error('no'), { name: 'AbortError' })) })
    expect(await deliverFile(file, true)).toBe('cancelled')
  })

  it('saves through the system dialog on Android', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' })
    const file = new File(['abc'], 'Buch.pdf', { type: 'application/pdf' })
    invoke.mockResolvedValueOnce({ status: 'saved' })
    expect(await deliverFile(file, true)).toBe('saved')
    expect(invoke).toHaveBeenCalledWith('plugin:save-file|save', { name: 'Buch.pdf', mime: 'application/pdf', data: 'YWJj' })
    invoke.mockRejectedValueOnce(new Error('no plugin'))
    expect(await deliverFile(file, true)).toBe('failed')
  })

  it('gives a big file to Android in parts, and takes half a file away again', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' })
    const file = new File([new Uint8Array(ONE_PIECE + 5)], 'Sicherung.zip', { type: 'application/zip' })
    const calls = () => invoke.mock.calls.map((c) => String(c[0]).split('|')[1])
    invoke.mockReset().mockResolvedValue({ status: 'open' })
    expect(await deliverFile(file, true)).toBe('saved')
    expect(calls()).toEqual(['begin', 'part', 'part', 'part', 'part', 'part', 'finish'])
    expect(atob((invoke.mock.calls[5]![1] as { data: string }).data)).toHaveLength(5)
    expect(invoke).toHaveBeenLastCalledWith('plugin:save-file|finish', { keep: true })

    invoke.mockReset().mockImplementation((cmd: string) => (cmd.endsWith('part') ? Promise.reject(new Error('full')) : Promise.resolve({ status: 'open' })))
    expect(await deliverFile(file, true)).toBe('failed')
    expect(invoke).toHaveBeenLastCalledWith('plugin:save-file|finish', { keep: false })

    invoke.mockReset().mockResolvedValue({ status: 'cancelled' })
    expect(await deliverFile(file, true)).toBe('cancelled')
    expect(calls()).toEqual(['begin'])
  })

  it('asks for one more tap when the iPhone does not open the share sheet by itself', async () => {
    const file = new File(['x'], 'Film.mp4', { type: 'video/mp4' })
    vi.stubGlobal('navigator', { canShare: () => true, share: () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })) })
    expect(await deliverFile(file, true)).toBe('tap')
  })

  it('no page gives a file away on its own: a plain download does nothing on a phone', () => {
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(vue|ts)$/.test(f) && !f.endsWith('deliverFile.ts'))
    const own = files.filter((f) => /\.download = |navigator\.share\(/.test(readFileSync(`src/${f}`, 'utf-8')))
    expect(own).toEqual([])
  })

  it('names a start price only when the offer has a cheaper first phase', () => {
    const intro = { offerToken: 'i', basePlanId: 'jahr', pricingPhases: [phase(19_990_000, '19,99 €'), phase(29_990_000, '29,99 €')] }
    const plain = { offerToken: 'p', basePlanId: 'jahr', pricingPhases: [phase(29_990_000, '29,99 €')] }
    expect(startPrice(intro)).toBe('19,99 €')
    expect(startPrice(plain)).toBeUndefined()
    expect(startPrice(undefined)).toBeUndefined()
  })
})
