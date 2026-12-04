import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { versePieces, mixPieces, nextVerse, isEvening, MAX_PIECES } from '@/utils/lambiVerse'
import { clipsFor, voiceKey } from '@/use/useLambiVoice'
import { MEMORY_VERSES } from '@/data/memoryVerses'
import { REACT, UI } from '@/data/lambiTalk'
import { PAINT_HELLO_SAID } from '@/data/lambiPaint'
import { SAID } from '@/data/lambiControls'
import useLambi from '@/use/useLambi'

// Anton, 3.12.2026: "do you remember?", tired in the evening, a memory verse, quieter, and what he says is heard
const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf8')

describe('the memory verse with Lambi', () => {
  it('cuts every verse into at most eight pieces that give the verse again', () => {
    for (const v of Object.values(MEMORY_VERSES)) {
      for (const text of [v.de.text, v.en.text]) {
        const pieces = versePieces(text)
        expect(pieces.length).toBeGreaterThan(0)
        expect(pieces.length).toBeLessThanOrEqual(MAX_PIECES)
        expect(pieces.every((p) => p.length > 0)).toBe(true)
        expect(pieces.join(' ')).toBe(text.trim().replace(/\s+/g, ' '))
      }
    }
  })

  it('never shows the pieces in the right order', () => {
    expect(mixPieces(4, () => 0.999)).not.toEqual([0, 1, 2, 3])
    expect([...mixPieces(5)].sort()).toEqual([0, 1, 2, 3, 4])
    expect(mixPieces(1)).toEqual([0])
  })

  it('takes a verse that has not been practised first, then the oldest', () => {
    expect(nextVerse([], [])).toBeNull()
    expect(nextVerse(['a', 'b'], ['a'])).toBe('b')
    expect(nextVerse(['a', 'b'], ['b', 'a'])).toBe('b')
  })

  it('knows the evening', () => {
    expect(isEvening(new Date(2026, 11, 3, 18, 59))).toBe(false)
    expect(isEvening(new Date(2026, 11, 3, 19, 0))).toBe(true)
    expect(isEvening(new Date(2026, 11, 3, 5, 59))).toBe(true)
    expect(isEvening(new Date(2026, 11, 3, 6, 0))).toBe(false)
  })
})

describe('what Lambi remembers', () => {
  beforeEach(() => useLambi().reset())

  it('keeps the last place, the verses and the quieter switch', () => {
    const lambi = useLambi()
    expect(lambi.calm.value).toBe(false)
    lambi.setCalm(true)
    lambi.remember({ kind: 'adventure', id: 'josef' })
    lambi.practised('noah')
    lambi.practised('josef')
    lambi.practised('noah')
    const saved = JSON.parse(localStorage.getItem('lk-lambi-v1')!)
    expect(saved).toMatchObject({ calm: true, last: { kind: 'adventure', id: 'josef' }, verses: ['josef', 'noah'] })
  })
})

describe('his voice', () => {
  const files = { de: { 'Hallo! Ich bin Lambi.': 'a.mp3', 'Erwischt!': 'b.mp3' } }

  it('is found without the name of the child', () => {
    expect(voiceKey('Hallo, {name}! Ich bin Lambi.')).toBe('Hallo! Ich bin Lambi.')
    expect(clipsFor(['Hallo, {name}! Ich bin Lambi.'], 'de', files)).toEqual(['audio/lambi/de/a.mp3'])
  })

  it('says nothing at all when a part has no recording', () => {
    expect(clipsFor(['Erwischt!', 'Noch 2x!'], 'de', files)).toEqual([])
    expect(clipsFor(['Erwischt!'], 'en', files)).toEqual([])
  })

  it('has the new lines and a sentence for the ear where words of the screen stand', () => {
    for (const l of ['de', 'en', 'es'] as const) {
      for (const key of ['recallAdventure', 'recallBook', 'recallPicture', 'tired', 'sleep', 'wake', 'verseOffer', 'verseDone']) expect(REACT[key]![l][0], key).toBeTruthy()
      expect(REACT.recallAdventure![l][0]).toContain('{title}')
      expect(UI[l].verse).toBeTruthy()
      expect(PAINT_HELLO_SAID[l]).not.toContain('{')
      for (const s of Object.values(SAID[l])) expect(s).not.toContain('{')
    }
  })

  it('is stopped with the bubble', () => {
    const hush = guide.slice(guide.indexOf('function hush()'), guide.indexOf('function hush()') + 80)
    expect(hush).toContain('hushLambi()')
  })
})
