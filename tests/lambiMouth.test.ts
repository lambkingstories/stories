/**
 * Lambi's mouth moves while he is heard (Anton 4.12.2026): every recording has its timing, and only a lamb that sits talks with the mouth.
 */
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import beats from '@/data/lambiMouth.json'
import { mouthAt } from '@/use/useLambiVoice'
import { speakingPose, WAVE_MS } from '@/utils/lambyPoses'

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

  it('moves where he sits, or after his little gesture', () => {
    expect(speakingPose('sitzen', 0, 0)).toBe('sitzen')
    expect(speakingPose('sitzen', 1, 0)).toBe('mund-halb')
    expect(speakingPose('sitzen', 2, 0)).toBe('mund-offen')
    expect(speakingPose('winken', 2, 100)).toBeNull()
    for (const p of ['winken', 'denken', 'stift'] as const) expect(speakingPose(p, 2, WAVE_MS), p).toBe('mund-offen')
    for (const p of ['traurig', 'zeigen', 'schlafen', 'lauf-1', 'freuen'] as const) expect(speakingPose(p, 2, 5000), p).toBeNull()
  })
})
