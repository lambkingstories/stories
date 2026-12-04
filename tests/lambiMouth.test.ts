/**
 * Lambi's mouth moves while he is heard (Anton 4.12.2026): every recording has its timing, and only a lamb that sits talks with the mouth.
 */
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import beats from '@/data/lambiMouth.json'
import { mouthAt } from '@/use/useLambiVoice'
import { speakingPose } from '@/utils/lambyPoses'

describe("Lambi's mouth", () => {
  // after a new or changed recording: python D:\Claude\Lektorat\Lambi-Stimme\mund.py
  it('every recording has its timing', () => {
    for (const lang of ['de', 'en']) {
      const missing = readdirSync(`public/audio/lambi/${lang}`).filter((f) => !(beats as Record<string, string>)[`${lang}/${f}`])
      expect(missing, lang).toEqual([])
    }
  })

  it('the timing holds only closed, half and open, and ends with a closed mouth', () => {
    for (const [file, beat] of Object.entries(beats as Record<string, string>)) expect(beat, file).toMatch(/^[012]*0$/)
  })

  it('reads the place in the recording, and is closed after its end', () => {
    const [file, beat] = Object.entries(beats as Record<string, string>).find(([, b]) => b.includes('2'))!
    const i = beat.indexOf('2')
    expect(mouthAt(`audio/lambi/${file}`, i * 80 + 10)).toBe(2)
    expect(mouthAt(`audio/lambi/${file}`, beat.length * 80 + 500)).toBe(0)
    expect(mouthAt('audio/lambi/de/none.mp3', 0)).toBe(0)
  })

  // Anton, 4.12.2026: he moves his mouth whenever he talks, in every pose
  it('moves in every pose he talks in', () => {
    for (const p of ['sitzen', 'winken', 'freuen', 'zeigen', 'stift', 'denken', 'traurig', 'staunen', 'gaehnen', 'streicheln', 'schlafen', 'blick'] as const) {
      expect([0, 1, 2].map((m) => speakingPose(p, m)), p).toEqual([p, `${p}-halb`, `${p}-offen`])
    }
    for (const p of ['lauf-1', 'huepf-2'] as const) expect(speakingPose(p, 2), p).toBeNull()
    expect(speakingPose('essen-1', 2)).toBeNull()
  })
})
