import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onImgFallback, PLACEHOLDER_IMAGE } from '@/utils/placeholder'

const COVER = 'https://server.test/uploads/previews/a.jpg?w=240'
let asked: string[] = []
/** What the server answers, one after the other (then always the last one). */
let answers: boolean[] = []

function shelfPicture(src = COVER) {
  const el = document.createElement('img')
  el.src = src
  document.body.append(el)
  return el
}
const fail = (el: HTMLImageElement) => onImgFallback({ target: el } as unknown as Event)

beforeEach(() => {
  vi.useFakeTimers()
  asked = []
  answers = [true]
  vi.stubGlobal('Image', class {
    onload?: () => void
    onerror?: () => void
    set src(url: string) {
      asked.push(url)
      const ok = answers.length > 1 ? answers.shift()! : answers[0]!
      setTimeout(() => (ok ? this.onload : this.onerror)?.(), 10)
    }
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('a cover that did not come (Anton 30.12.2026: grey covers at "Der Christus Code")', () => {
  it('shows the placeholder first and the picture as soon as the server has it', async () => {
    const el = shelfPicture()
    fail(el)
    expect(el.src.endsWith(PLACEHOLDER_IMAGE)).toBe(true)
    await vi.advanceTimersByTimeAsync(2000)
    expect(el.src).toBe(COVER)
  })
  it('asks a few times, near the end for the original, then only once in a while', async () => {
    answers = [false]
    const el = shelfPicture()
    fail(el)
    await vi.advanceTimersByTimeAsync(200_000)
    expect(asked).toEqual([COVER, COVER, COVER.replace('?w=240', ''), COVER])
    await vi.advanceTimersByTimeAsync(300_000)
    expect(asked).toHaveLength(5)
    expect(el.src.endsWith(PLACEHOLDER_IMAGE)).toBe(true)
  })
  it('leaves the place alone when it is gone or shows another picture by now', async () => {
    const [gone, other] = [shelfPicture(), shelfPicture()]
    fail(gone)
    fail(other)
    gone.remove()
    other.src = 'https://server.test/b.jpg'
    await vi.advanceTimersByTimeAsync(100_000)
    expect(asked).toEqual([])
    expect(other.src).toBe('https://server.test/b.jpg')
  })
  it('a picture that is still waiting for its turn when the page is left is not asked for any more', async () => {
    const old = Array.from({ length: 10 }, (_, i) => shelfPicture(`https://server.test/${i}.jpg`))
    old.forEach(fail)
    await vi.advanceTimersByTimeAsync(1505)
    old.forEach((el) => el.remove())
    const here = shelfPicture()
    fail(here)
    await vi.advanceTimersByTimeAsync(2000)
    expect(asked).toHaveLength(5)
    expect(here.src).toBe(COVER)
  })
  it('asks for four pictures at a time, not for the whole shelf at once', async () => {
    const all = Array.from({ length: 10 }, (_, i) => shelfPicture(`https://server.test/${i}.jpg`))
    all.forEach(fail)
    await vi.advanceTimersByTimeAsync(1505)
    expect(asked).toHaveLength(4)
    await vi.advanceTimersByTimeAsync(100)
    expect(all.every((el, i) => el.src === `https://server.test/${i}.jpg`)).toBe(true)
  })
})
