import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { REACT, UI } from '@/data/lambiTalk'

const read = (p: string) => readFileSync(`src/${p}`, 'utf-8')

describe('Lambi: bubbles never cut off, a harder game of tag, jumps of his own (Anton 3.12.2026)', () => {
  it('both lambs place their bubble by measure, wholly on the screen', () => {
    for (const file of ['components/molecules/LambiGuide.vue', 'components/atoms/LkCompanion.vue']) {
      const s = read(file)
      expect(s, file).toContain('function fitBubble()')
      expect(s, file).toContain('window.innerWidth - ')
      expect(s, file).not.toContain('side-left')
    }
  })

  it('in tag he leaps high and far, rests shortly, and flees to other screens; he also jumps over by himself', () => {
    const s = read('components/molecules/LambiGuide.vue')
    expect(s).toContain('function farPlace()')
    expect(s).toContain('leapOntoTab(target)')
    // only a blink in one place, the touch counts at once, and he is off again right after a catch
    expect(s).toContain('Math.max(200, 450 - done * 60)')
    expect(s).toContain('void (ok && tagLoop(mine))')
    expect(s).toContain('await jumpAway()')
    for (const lang of ['de', 'en', 'es'] as const) {
      for (const key of ['jumpAway', 'tagFled']) for (const line of REACT[key]![lang]) expect(line).toContain('{page}')
      expect(UI[lang].tagAway).toContain('{page}')
    }
  })
})
