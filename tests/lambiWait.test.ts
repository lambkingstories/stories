/**
 * Anton, 5.12.2026: a tap on Lamby is now and then answered with a bleat; after a change of page he comes without a word; and "wait here" lets him sit exactly
 * there and say nothing more.
 */
import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import voice from '@/data/lambiVoice.json'
import { HELP_UI } from '@/data/lambiHelp'
import { REACT } from '@/data/lambiTalk'
import useLambi from '@/use/useLambi'

const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
const corner = readFileSync('src/components/molecules/LambiCorner.vue', 'utf-8')

describe('the bleat', () => {
  it('has a recording in both languages and comes with a tap now and then', () => {
    for (const lang of ['de', 'en'] as const) {
      const file = (voice as Record<string, Record<string, string>>)[lang]![REACT.baa![lang][0]!]
      expect(existsSync(`public/audio/lambi/${lang}/${file}`), lang).toBe(true)
    }
    expect(guide).toContain('Math.random() < BAA_SHARE ? REACT.baa![lang.value]')
  })
})

describe('after a change of page he is quiet', () => {
  it('says nothing when he comes over, arrives or comes back from explaining', () => {
    expect(guide).not.toContain('REACT.arrive')
    expect(guide).not.toContain('REACT.back')
  })
  it('the corner gives a painting idea by itself only when he led the child there', () => {
    expect(corner).toContain("if (s === 'sheet' && taken) {")
  })
})

describe('"come along" / "stay here" (Anton 7.12.2026)', () => {
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('is off from the start: she is only on the start page until the child takes her along; the choice is kept', () => {
    const lambi = useLambi()
    expect(lambi.follow.value).toBe(false)
    lambi.setFollow(true)
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).follow).toBe(true)
    lambi.setFollow(false)
    expect(lambi.follow.value).toBe(false)
  })

  it('is one switch in her menu, with her own words, recorded', () => {
    expect(guide).toContain("key: 'follow', kind: 'quiet', label: lambi.follow.value ? helpUi.value.waitHere : helpUi.value.goOn")
    expect(HELP_UI.de.goOn).toBe('Komm mit')
    expect(HELP_UI.de.waitHere).toBe('Bleib hier')
    for (const l of ['de', 'en'] as const) {
      for (const line of [HELP_UI[l].coming, HELP_UI[l].waiting]) expect((voice as Record<string, Record<string, string>>)[l]![line], line).toBeTruthy()
    }
  })

  it('does not come over, hop away or sit in a corner unless she was asked to', () => {
    expect(guide).toContain("const mayBeOn = (name: string) => name === HOME_ROUTE || lambi.follow.value || lambi.along.value")
    expect(guide).toContain("if (pinned.value || asleep.value || !mayBeOn(String(route.name ?? ''))) return")
    expect(guide).toContain('if (!lambi.follow.value) return')
    expect(corner).toContain('if (!along) return null')
  })
})
