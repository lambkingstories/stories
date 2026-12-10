import { beforeEach, describe, expect, it } from 'vitest'
import { NOTICE_AGAIN_MS, NOTICE_FRESH_MS, noteVisit, noticeLambi, resetNotices, takeNotice } from '@/use/useLambiNotice'
import { NOTICES } from '@/data/lambiTalk'

// Anton, 10.12.2026: Lamby notices what the child has just done and says one sentence about it
describe('what Lamby notices', () => {
  beforeEach(() => {
    resetNotices()
    localStorage.clear()
  })

  it('gives out what happened once', () => {
    noticeLambi('stage', 1000)
    expect(takeNotice(2000)).toBe('stage')
    expect(takeNotice(2000)).toBeNull()
  })

  it('keeps the bigger thing when two are waiting', () => {
    noticeLambi('journey', 1000)
    noticeLambi('game', 1500)
    expect(takeNotice(2000)).toBe('journey')
    noticeLambi('game', 1_000_000)
    noticeLambi('story', 1_000_500)
    expect(takeNotice(1_001_000)).toBe('story')
  })

  it('forgets old news and does not repeat itself while a picture is saved again and again', () => {
    noticeLambi('painted', 0)
    expect(takeNotice(NOTICE_FRESH_MS + 1)).toBeNull()
    noticeLambi('painted', 1_000_000)
    expect(takeNotice(1_000_100)).toBe('painted')
    noticeLambi('painted', 1_000_200)
    expect(takeNotice(1_000_300)).toBeNull()
    noticeLambi('painted', 1_000_100 + NOTICE_AGAIN_MS)
    expect(takeNotice(1_000_100 + NOTICE_AGAIN_MS + 1)).toBe('painted')
  })

  it('in quiet mode only what is asked for is taken', () => {
    noticeLambi('stage', 1000)
    expect(takeNotice(2000, ['journey'])).toBeNull()
    expect(takeNotice(2000)).toBe('stage')
  })

  it('is glad after some days away, not after a short break', () => {
    const day = 24 * 60 * 60 * 1000
    noteVisit(100 * day)
    noteVisit(101 * day)
    expect(takeNotice(101 * day + 1)).toBeNull()
    noteVisit(110 * day)
    expect(takeNotice(110 * day + 1)).toBe('back')
  })

  it('has words for everything in all languages', () => {
    for (const n of Object.values(NOTICES)) {
      expect(n.de.length).toBeGreaterThan(1)
      expect(n.en).toHaveLength(n.de.length)
      expect(n.es).toHaveLength(n.de.length)
    }
  })
})
