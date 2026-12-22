/**
 * Reading the books aloud (Anton 22.12.2026): "read this page" reads what is on show; "read the whole book" reads page after page and turns by itself; pause,
 * go on and stop; the recordings are only for open books, and what is listed lies in `public/`.
 */
import { existsSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import BookFlip from '@/components/molecules/BookFlip.vue'
import bookAudio from '@/data/bookAudio.json'
import { digitalBooks } from '@/data/storeBooks'
import { coloringVoice, pictureVoice, voiceKey, type BookVoice } from '@/utils/bookVoice'
import { AFTER_MS, AFTER_SPREAD_MS, BETWEEN_MS, COVER_MS, LOOK_MS, TURNED_MS, TURN_LOST_MS, useBookReading } from '@/use/useBookReading'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })

/** A player that records what was started; a recording ends when the test says so. */
class FakeAudio {
  static made: FakeAudio[] = []
  src = ''
  volume = 1
  paused = true
  played: string[] = []
  private on: Record<string, (() => void)[]> = {}
  constructor() {
    FakeAudio.made.push(this)
  }
  addEventListener(name: string, fn: () => void) {
    ;(this.on[name] ??= []).push(fn)
  }
  play() {
    this.paused = false
    this.played.push(this.src)
    this.on.play?.forEach((f) => f())
    return Promise.resolve()
  }
  pause() {
    this.paused = true
    this.on.pause?.forEach((f) => f())
  }
  end() {
    this.paused = true
    this.on.ended?.forEach((f) => f())
  }
}

const player = () => FakeAudio.made.at(-1)!
/** The recordings that were started, without the silence of the first tap. */
const heard = () => FakeAudio.made.flatMap((a) => a.played).filter((s) => !s.endsWith('stille.mp3')).map((s) => s.replace(/^.*?audio\/buecher\//, ''))

function size(w: number, h: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true })
  window.dispatchEvent(new Event('resize'))
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)
/** The recording ends and the pause before the turn passes, and the turn itself. */
async function endAndTurn(pause: number) {
  player().end()
  await wait(pause + 1000 + TURNED_MS)
}

const pages = Array.from({ length: 5 }, (_, i) => `p/seite-${i + 1}.webp`)
const say = (name: string, extra = false): BookVoice => ({ src: `audio/buecher/x/de/${name}.mp3`, extra })
const open = (voices: (BookVoice | null)[]) => mount(BookFlip, { global: { plugins: [i18n] }, props: { pages, voices }, attachTo: document.body })
const click = (w: ReturnType<typeof open>, sel: string) => w.get(`[data-test="${sel}"]`).trigger('click')

beforeEach(() => {
  FakeAudio.made = []
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => setTimeout(() => cb(0), 0) as unknown as number)
  vi.stubGlobal('Audio', FakeAudio)
  size(400, 800)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('the bar of the reader', () => {
  it('is not there without a recording', () => {
    const w = open([null, null, null, null, null])
    expect(w.find('[data-test="voice-bar"]').exists()).toBe(false)
    w.unmount()
  })

  it('reads the page that is on show and stops', async () => {
    const w = open([say('1'), say('2'), say('3'), null, null])
    expect(w.find('[data-test="voice-bar"]').exists()).toBe(true)
    await click(w, 'voice-page')
    expect(heard()).toEqual(['x/de/1.mp3'])
    expect(w.get('[data-test="voice-status"]').text()).toBe('Oma liest vor …')
    player().end()
    await wait(10_000)
    expect(heard()).toEqual(['x/de/1.mp3'])
    // back to the two buttons, and the page was not turned
    expect(w.find('[data-test="voice-page"]').exists()).toBe(true)
    expect((w.vm as unknown as { page: number }).page).toBe(0)
    w.unmount()
  })

  it('reads the whole book and turns the pages by itself, up to the last words', async () => {
    const w = open([say('1'), say('2'), say('3'), null, null])
    await click(w, 'voice-book')
    await endAndTurn(AFTER_MS)
    await endAndTurn(AFTER_MS)
    expect(heard()).toEqual(['x/de/1.mp3', 'x/de/2.mp3', 'x/de/3.mp3'])
    expect((w.vm as unknown as { page: number }).page).toBe(2)
    player().end()
    await wait(10_000)
    // nothing more to read: it stays on the page
    expect((w.vm as unknown as { page: number }).page).toBe(2)
    expect(w.find('[data-test="voice-book"]').exists()).toBe(true)
    w.unmount()
  })

  it('shows the cover without words a moment, then goes on; a picture is shown with its words only read once', async () => {
    // the coloring book in portrait: cover, words, picture, words, picture
    const w = open([null, say('a'), say('a', true), say('b'), say('b', true)])
    await click(w, 'voice-book')
    expect(heard()).toEqual([])
    await wait(COVER_MS + 1000 + TURNED_MS)
    expect(heard()).toEqual(['x/de/a.mp3'])
    await endAndTurn(AFTER_MS)
    // the picture: no words again, a look at it
    expect(heard()).toEqual(['x/de/a.mp3'])
    await wait(LOOK_MS + 1000 + TURNED_MS)
    expect(heard()).toEqual(['x/de/a.mp3', 'x/de/b.mp3'])
    // the last picture is still shown, then it is over
    await endAndTurn(AFTER_MS)
    await wait(LOOK_MS + 2000)
    expect((w.vm as unknown as { page: number }).page).toBe(4)
    expect(w.find('[data-test="voice-book"]').exists()).toBe(true)
    w.unmount()
  })

  it('reads the picture page words again when asked for this page', async () => {
    const w = open([null, say('a'), say('a', true), say('b'), say('b', true)])
    ;(w.vm as unknown as { go: (d: 1) => void }).go(1)
    await wait(1000)
    ;(w.vm as unknown as { go: (d: 1) => void }).go(1)
    await wait(1000)
    await click(w, 'voice-page')
    expect(heard()).toEqual(['x/de/a.mp3'])
    w.unmount()
  })

  it('reads left and right page of a spread one after the other, then turns', async () => {
    size(900, 400)
    const w = open([say('1'), say('2'), say('3'), say('4'), say('5')])
    await click(w, 'voice-book')
    await endAndTurn(AFTER_SPREAD_MS)
    expect(heard()).toEqual(['x/de/1.mp3', 'x/de/2.mp3'])
    player().end()
    await wait(BETWEEN_MS + 10)
    expect(heard()).toEqual(['x/de/1.mp3', 'x/de/2.mp3', 'x/de/3.mp3'])
    w.unmount()
  })

  it('reads a coloring spread (words and their picture) once when asked for this page', async () => {
    size(900, 400)
    const w = open([null, say('a'), say('a', true), say('b'), say('b', true)])
    ;(w.vm as unknown as { go: (d: 1) => void }).go(1)
    await wait(1000)
    await click(w, 'voice-page')
    player().end()
    await wait(10_000)
    expect(heard()).toEqual(['x/de/a.mp3'])
    w.unmount()
  })

  it('begins again in front after it has read to the end', async () => {
    const w = open([say('1'), say('2'), null, null, null])
    await click(w, 'voice-book')
    await endAndTurn(AFTER_MS)
    player().end()
    await wait(10_000)
    expect((w.vm as unknown as { page: number }).page).toBe(1)
    await click(w, 'voice-book')
    await wait(TURNED_MS + 100)
    expect((w.vm as unknown as { page: number }).page).toBe(0)
    expect(heard().at(-1)).toBe('x/de/1.mp3')
    w.unmount()
  })

  it('reads what is on show when the phone is turned during the whole book: no page is left out', async () => {
    const w = open([say('1'), say('2'), say('3'), say('4'), say('5')])
    await click(w, 'voice-book')
    await endAndTurn(AFTER_MS)
    expect(heard().at(-1)).toBe('x/de/2.mp3')
    size(900, 400)
    await wait(TURNED_MS + 100)
    // the spread of the pages 2 and 3, from its left page on
    expect(heard().at(-1)).toBe('x/de/2.mp3')
    player().end()
    await wait(BETWEEN_MS + 10)
    expect(heard().at(-1)).toBe('x/de/3.mp3')
    w.unmount()
  })

  it('goes on with the words when the child turns on to their picture', async () => {
    const w = open([null, say('a'), say('a', true), say('b'), say('b', true)])
    const go = () => (w.vm as unknown as { go: (d: 1) => void }).go(1)
    go()
    await wait(1000)
    await click(w, 'voice-book')
    go()
    await wait(1000)
    expect(player().paused).toBe(false)
    expect(heard()).toEqual(['x/de/a.mp3'])
    await endAndTurn(AFTER_MS)
    expect(heard()).toEqual(['x/de/a.mp3', 'x/de/b.mp3'])
    w.unmount()
  })

  it('reads the words of a picture page when the whole book is started there', async () => {
    const w = open([null, say('a'), say('a', true), say('b'), say('b', true)])
    const go = () => (w.vm as unknown as { go: (d: 1) => void }).go(1)
    go()
    await wait(1000)
    go()
    await wait(1000)
    await click(w, 'voice-book')
    expect(heard()).toEqual(['x/de/a.mp3'])
    w.unmount()
  })

  it('begins in front after the end even when the phone was turned in between', async () => {
    const w = open([say('1'), say('2'), null, null, null])
    await click(w, 'voice-book')
    await endAndTurn(AFTER_MS)
    player().end()
    await wait(10_000)
    size(900, 400)
    await wait(100)
    await click(w, 'voice-book')
    await wait(TURNED_MS + 100)
    expect((w.vm as unknown as { page: number }).page).toBe(0)
    w.unmount()
  })

  it('goes on turning after two fingers, the last one lifted from the read-aloud bar', async () => {
    const w = open([say('1'), say('2'), say('3'), null, null])
    await click(w, 'voice-book')
    const root = w.get('.bf-root')
    const finger = (x: number) => ({ clientX: x, clientY: 300, identifier: x })
    await root.trigger('touchstart', { touches: [finger(10), finger(200)], changedTouches: [finger(200)] })
    await root.trigger('touchend', { touches: [finger(10)], changedTouches: [finger(200)] })
    await w.get('[data-test="voice-bar"]').trigger('touchend', { touches: [], changedTouches: [finger(10)] })
    await endAndTurn(AFTER_MS)
    expect(heard()).toEqual(['x/de/1.mp3', 'x/de/2.mp3'])
    w.unmount()
  })

  it('asks for the page again when a turn was broken off', async () => {
    let view = 0
    let asked = 0
    let reading: ReturnType<typeof useBookReading> | undefined
    const host = mount(
      defineComponent({
        setup() {
          reading = useBookReading({
            voicesOf: (v) => (v < 2 ? [say(String(v + 1))] : []),
            view: () => view,
            views: () => 2,
            double: () => false,
            // the first turn is broken off (a second finger): nothing turns, nobody says so
            turnOn: () => {
              if (++asked > 1) {
                view = 1
                setTimeout(() => reading!.turned(), 10)
              }
              return true
            },
            rewind: () => (view = 0)
          })
          return () => null
        }
      })
    )
    reading!.readBook()
    player().end()
    await wait(AFTER_MS + 10)
    expect(asked).toBe(1)
    await wait(TURN_LOST_MS + TURNED_MS + 100)
    expect(asked).toBe(2)
    expect(heard()).toEqual(['x/de/1.mp3', 'x/de/2.mp3'])
    host.unmount()
  })

  it('pauses and goes on, and a page turned by hand is read from there', async () => {
    const w = open([say('1'), say('2'), say('3'), say('4'), say('5')])
    await click(w, 'voice-book')
    await click(w, 'voice-pause')
    expect(player().paused).toBe(true)
    expect(w.get('[data-test="voice-status"]').text()).toBe('Pause')
    await click(w, 'voice-pause')
    expect(player().paused).toBe(false)
    ;(w.vm as unknown as { go: (d: 1) => void }).go(1)
    await wait(1000 + TURNED_MS)
    expect(heard().at(-1)).toBe('x/de/2.mp3')
    await click(w, 'voice-stop')
    expect(player().paused).toBe(true)
    expect(w.find('[data-test="voice-book"]').exists()).toBe(true)
    w.unmount()
  })

  it('stops when the book is closed', async () => {
    const w = open([say('1'), null, null, null, null])
    await click(w, 'voice-book')
    w.unmount()
    expect(player().paused).toBe(true)
  })

  it('makes room for the bar below the book', () => {
    const w = open([say('1'), null, null, null, null])
    const book = document.body.querySelector<HTMLElement>('.bf-book')!
    expect(parseInt(book.style.height, 10)).toBeLessThanOrEqual(800 - 64)
    w.unmount()
  })
})

describe('the recordings', () => {
  const list = bookAudio as Record<string, Partial<Record<'de' | 'en', string[]>>>

  it('lie where the list says, with the silence for the first tap', () => {
    expect(existsSync('public/audio/buecher/stille.mp3')).toBe(true)
    for (const [book, langs] of Object.entries(list))
      for (const [lang, names] of Object.entries(langs)) for (const n of names!) expect(existsSync(`public/audio/buecher/${book}/${lang}/${n}.mp3`), `${book}/${lang}/${n}`).toBe(true)
  })

  it('cover every story page of the three picture books, in German and English', () => {
    // not read: the song page with the code and the back cover (and the second title page of "Eine Nacht voller Freude")
    const silent: Record<string, number[]> = { 'der-mann-im-baum-zachaeus': [29, 30], 'eine-nacht-voller-freude': [2, 40], 'der-gast-in-simons-boot': [37] }
    for (const b of digitalBooks()) {
      for (const lang of ['de', 'en'] as const) {
        const pages = (lang === 'en' ? b.digitalEn ?? b.digital! : b.digital!).pages.length
        const missing = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => !silent[b.id]!.includes(n) && !pictureVoice(b.id, lang, n))
        expect(missing, `${b.id} ${lang}`).toEqual([])
      }
    }
  })

  it('name a coloring page after its words, the same way the recording tool does', () => {
    expect(voiceKey('Am Anfang: Dunkelheit und Leere', '')).toBe('7eda01c1')
    expect(voiceKey('Gott erschafft das Licht', 'Gott sprach: **Es werde Licht!**\n\nUnd es ward Licht.')).toBe('897c794f')
    // a changed word is another recording
    expect(voiceKey('Gott erschafft das Licht', 'Gott sprach: Es werde Licht!')).not.toBe('897c794f')
    expect(coloringVoice('ba-99', 'de', 'x', 'y')).toBeNull()
  })
})
