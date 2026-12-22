/**
 * Reading a book aloud (Anton 22.12.2026): "read this page" reads what is shown and stops; "read the whole book" reads page after page and turns the pages by
 * itself, in the calm pace of a bedtime story (the recordings are made in that pace). A page without words is shown a while, then it turns. The reader can
 * pause, go on and stop; a finger that turns a page while the book is read goes on from the new page. While the book is read the screen stays on.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import useSoundSettings from '@/use/useSoundSettings'
import { forgetStory, trackStory } from '@/use/useStoryVoice'
import { prependBaseUrl } from '@/utils/function'
import type { BookVoice } from '@/utils/bookVoice'

export type ReadingMode = 'off' | 'page' | 'book'

/** A tenth of a second of silence: played inside the tap, so that the player may go on by itself later (iPhones ask for a touch once). */
export const SILENCE = 'audio/buecher/stille.mp3'
/** Between two recordings of one view (left page, right page). */
export const BETWEEN_MS = 800
/** After the words, before the page turns. */
export const AFTER_MS = 1400
/** Two pages on show: a moment to look at the picture as well. */
export const AFTER_SPREAD_MS = 2400
/** The cover, before the book is opened. */
export const COVER_MS = 1500
/** A page without words (a picture). */
export const LOOK_MS = 3200
/** After a page has turned, before it is read. */
export const TURNED_MS = 450
/** A page that was to turn by itself and did not is asked to again. */
export const TURN_LOST_MS = 1500

interface Options {
  /** The recordings of what a view shows, in reading order. */
  voicesOf: (view: number) => BookVoice[]
  view: () => number
  views: () => number
  double: () => boolean
  /** Turns one page on; `false` while it cannot (a page is turning). */
  turnOn: () => boolean
  /** Back to the cover (the book was read to its end). */
  rewind: () => void
}

export function useBookReading(o: Options) {
  const { voiceVolume } = useSoundSettings()
  const mode = ref<ReadingMode>('off')
  const paused = ref(false)

  /** There is something to hear in this book. */
  const available = computed(() => {
    for (let v = 0; v < o.views(); v++) if (o.voicesOf(v).length) return true
    return false
  })
  /** There is something to hear on what is shown. */
  const here = computed(() => o.voicesOf(o.view()).length > 0)

  let player: HTMLAudioElement | null = null
  /** The recording that is running; empty while nothing or only the silence runs. */
  let playing = ''
  let queue: string[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  /** What the timer is waiting to do (kept over a pause). */
  let step: (() => void) | null = null
  /** The whole book was read to its end: "read the whole book" begins again in front. */
  let atEnd = false
  /** The recording that was heard to its end last: its picture does not repeat it. */
  let lastDone = ''

  function schedule(fn: () => void, ms: number) {
    clearTimeout(timer)
    step = fn
    timer = setTimeout(() => {
      const f = step
      step = null
      f?.()
    }, ms)
  }
  function unschedule() {
    clearTimeout(timer)
    step = null
  }

  function element(): HTMLAudioElement {
    if (!player) {
      player = new Audio()
      trackStory(player)
      player.addEventListener('ended', () => playing && recordingDone())
      player.addEventListener('error', () => playing && recordingDone())
    }
    player.volume = voiceVolume.value
    return player
  }

  function play(src: string) {
    const a = element()
    playing = src
    a.src = prependBaseUrl(src)
    void a.play()?.catch((e: { name?: string }) => {
      // a new recording took over before this one had started
      if (e?.name !== 'AbortError') stop()
    })
  }

  function recordingDone() {
    lastDone = playing
    playing = ''
    if (mode.value === 'off' || paused.value) return
    const next = queue.shift()
    if (next) schedule(() => play(next), BETWEEN_MS)
    else viewDone(true)
  }

  /** Reads what is on show now (in "whole book" without the pictures whose words were just read). */
  function startView() {
    unschedule()
    if (mode.value === 'off') return
    const all = o.voicesOf(o.view())
    // (the picture of words just heard does not say them again; a coloring book lying on the side shows both: the same recording once)
    queue = [...new Set((mode.value === 'book' ? all.filter((v) => !(v.extra && v.src === lastDone)) : all).map((v) => v.src))]
    const first = queue.shift()
    if (first) play(first)
    else viewDone(false)
  }

  /** There are words further on, or the picture that belongs to the words just read is still to be shown. */
  function more(): boolean {
    const v = o.view()
    const n = o.views()
    for (let i = v + 1; i < n; i++) if (o.voicesOf(i).some((x) => !x.extra)) return true
    return v + 1 < n && o.voicesOf(v + 1).some((x) => x.extra)
  }

  function turnLater(ms: number) {
    schedule(() => {
      if (!more()) return finish()
      // a turn that is broken off (a second finger, the phone turned) never arrives: look again after a while
      schedule(() => turnLater(0), TURN_LOST_MS)
      // a page is just turning under a finger: ask again a moment later
      if (!o.turnOn()) turnLater(700)
    }, ms)
  }

  function finish() {
    if (mode.value === 'book') atEnd = true
    stop()
  }

  function viewDone(spoke: boolean) {
    if (mode.value !== 'book' || !more()) return finish()
    turnLater(spoke ? (o.double() ? AFTER_SPREAD_MS : AFTER_MS) : o.view() === 0 ? COVER_MS : LOOK_MS)
  }

  // the screen stays on while the book is read (it would otherwise go dark in the middle of the story)
  let lock: { release: () => Promise<void> } | null = null
  async function keepAwake(on: boolean) {
    try {
      const wake = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
      if (on && !lock) lock = (await wake?.request('screen')) ?? null
      else if (!on && lock) {
        const l = lock
        lock = null
        await l.release()
      }
    } catch {
      lock = null
    }
  }

  function stop() {
    mode.value = 'off'
    paused.value = false
    unschedule()
    queue = []
    playing = ''
    if (player) {
      player.pause()
      forgetStory(player)
    }
    void keepAwake(false)
  }

  function readPage() {
    stop()
    mode.value = 'page'
    startView()
  }

  /** The view has words that are read by themselves (not only the picture of the words before). */
  const speaks = (v: number) => o.voicesOf(v).some((x) => !x.extra)

  function readBook() {
    stop()
    // at the end of the book: once more from the start
    let left = false
    for (let i = o.view(); i < o.views() && !left; i++) left = speaks(i)
    if (atEnd || !left) o.rewind()
    atEnd = false
    lastDone = ''
    mode.value = 'book'
    if (!speaks(o.view())) {
      const a = element()
      a.src = prependBaseUrl(SILENCE)
      void a.play()?.catch(() => undefined)
    }
    void keepAwake(true)
    startView()
  }

  function pause() {
    if (mode.value === 'off') return
    paused.value = true
    clearTimeout(timer)
    if (playing) player?.pause()
    void keepAwake(false)
  }

  function goOn() {
    if (mode.value === 'off') return
    paused.value = false
    if (mode.value === 'book') void keepAwake(true)
    if (step) {
      const f = step
      step = null
      f()
    } else if (playing && player) void player.play()?.catch(() => stop())
    else startView()
  }

  /** The phone was turned while the book is read: what is on show now is read (one page became two, or the other way round). */
  function reshaped() {
    if (mode.value !== 'book') return
    unschedule()
    queue = []
    playing = ''
    player?.pause()
    if (paused.value) step = startView
    else schedule(startView, TURNED_MS)
  }

  /** The page has turned, by itself or under a finger. */
  function turned() {
    atEnd = false
    if (mode.value === 'off') return
    // the person turned away from the page that was read
    if (mode.value === 'page') return stop()
    // turned on to the picture of the words that are being read: they go on
    const now = o.voicesOf(o.view())
    if (playing && now.length && now.every((v) => v.extra && v.src === playing)) return
    unschedule()
    queue = []
    playing = ''
    player?.pause()
    if (paused.value) step = startView
    else schedule(startView, TURNED_MS)
  }

  watch(voiceVolume, (v) => {
    if (player) player.volume = v
  })

  const hidden = () => document.visibilityState === 'hidden' && !paused.value && pause()
  document.addEventListener('visibilitychange', hidden)
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', hidden)
    stop()
  })

  return { mode, paused, available, here, readPage, readBook, pause, goOn, stop, turned, reshaped }
}
