/**
 * Anton, 5.12.2026: Lambi must not talk over other voices, is caught three times and found three times, and says at most once an hour that she is hungry.
 * Her words about the shop ask the child for nothing.
 */
import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTROLS } from '@/data/lambiControls'
import { REACT } from '@/data/lambiTalk'
import voice from '@/data/lambiVoice.json'
import useLambi, { HUNGER_SAY_EVERY } from '@/use/useLambi'
import { childAsksLambi, hushLambi, speakLambi, voiceKey } from '@/use/useLambiVoice'
import { forgetStory, holdStories, resetStories, resumeStories, storyPlaying, trackStory } from '@/use/useStoryVoice'

/** A recording as the browser has it: `play`/`pause` change `paused` at once, the events come when the test lets them. */
class Story {
  paused = true
  plays = 0
  private events: Array<() => void> = []
  private listeners: Record<string, Array<() => void>> = {}
  addEventListener(type: string, listener: () => void) {
    ;(this.listeners[type] ??= []).push(listener)
  }
  private later(type: string) {
    this.events.push(() => this.listeners[type]?.forEach((l) => l()))
  }
  play() {
    this.paused = false
    this.plays++
    this.later('play')
    return Promise.resolve()
  }
  pause() {
    if (this.paused) return
    this.paused = true
    this.later('pause')
  }
  flush() {
    this.events.splice(0).forEach((e) => e())
  }
}

const story = () => {
  const s = new Story()
  trackStory(s as unknown as HTMLAudioElement)
  void s.play()
  s.flush()
  return s
}

describe('one voice at a time', () => {
  beforeEach(() => {
    hushLambi()
    resetStories()
    vi.useRealTimers()
  })

  it('by herself she stays quiet while a story is told', () => {
    vi.useFakeTimers()
    // longer ago than a question of the child counts
    vi.setSystemTime(Date.now() + 60_000)
    const s = story()
    expect(storyPlaying.value).toBe(true)
    expect(speakLambi([REACT.found!.de[0]!], 'de')).toBe(0)
    expect(s.paused).toBe(false)
  })

  it('when the child asks her, the story waits and then goes on', () => {
    const played = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
    const stopped = vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
    const s = story()
    childAsksLambi()
    expect(speakLambi([REACT.found!.de[0]!], 'de')).toBeGreaterThan(0)
    s.flush()
    expect(s.paused).toBe(true)
    expect(storyPlaying.value).toBe(true)
    hushLambi()
    s.flush()
    expect(s.paused).toBe(false)
    played.mockRestore()
    stopped.mockRestore()
  })

  it('keeps the story waiting when she goes on to a second sentence at once', () => {
    const s = story()
    holdStories()
    // the next sentence comes before the events of the browser
    resumeStories()
    holdStories()
    s.flush()
    expect(s.paused).toBe(true)
    resumeStories()
    s.flush()
    expect(s.paused).toBe(false)
  })

  it('does not start a story again that the child has stopped while she spoke', () => {
    const s = story()
    holdStories()
    s.flush()
    forgetStory(s)
    resumeStories()
    expect(s.paused).toBe(true)
    expect(storyPlaying.value).toBe(false)
  })

  it('hears of every player of the app', () => {
    for (const file of ['components/molecules/ReadAloud.vue', 'components/molecules/games/GameSignal.vue', 'views/app/AppBookDetailView.vue', 'views/app/AppGoodNightView.vue', 'views/app/AppVoicesView.vue']) {
      expect(readFileSync(`src/${file}`, 'utf-8'), file).toContain('trackStory(')
    }
    expect(readFileSync('src/utils/deviceVoice.ts', 'utf-8')).toContain('storyStarted(this')
  })
})

describe('the games', () => {
  const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
  it('are three catches and three hiding places', () => {
    expect(guide).toContain('const TAG_GOAL = 3')
    expect(guide).toContain('const HIDE_ROUNDS = 3')
    for (const lang of ['de', 'en'] as const) {
      expect(REACT.hideAgain![lang]).toHaveLength(2)
      for (const line of REACT.hideAgain![lang]) {
        const file = (voice as Record<string, Record<string, string>>)[lang]![voiceKey(line)]
        expect(existsSync(`public/audio/lambi/${lang}/${file}`), line).toBe(true)
      }
    }
  })
})

describe('hunger', () => {
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('is said at most once an hour', () => {
    const lambi = useLambi()
    lambi.feed()
    const now = Date.now() + 24 * 60 * 60 * 1000
    expect(HUNGER_SAY_EVERY).toBe(60 * 60 * 1000)
    expect(lambi.sayHunger(now)).toBe(true)
    expect(lambi.sayHunger(now + 1000)).toBe(false)
    expect(lambi.sayHunger(now + HUNGER_SAY_EVERY - 1)).toBe(false)
    expect(lambi.sayHunger(now + HUNGER_SAY_EVERY)).toBe(true)
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).hungrySaid).toBe(now + HUNGER_SAY_EVERY)
  })
})

describe('what she says about shop and Plus', () => {
  it('tells what it is and asks the child for nothing', () => {
    const controls = Object.values(CONTROLS).flat().filter((c) => /data-slide="(shop|plus)"/.test(c.find))
    const about = controls.flatMap((c) => [c.say.de, c.say.en])
    expect(about.length).toBeGreaterThanOrEqual(4)
    for (const line of about) expect(line).not.toMatch(/kauf|frag|buy|ask (mum|mom|dad)/i)
  })
})
