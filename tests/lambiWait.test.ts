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

describe('"wait here"', () => {
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('keeps the screen and the spot until he walks again', () => {
    const lambi = useLambi()
    expect(lambi.waiting.value).toBeNull()
    lambi.waitAt({ route: 'app-main', x: 120, y: 400 })
    expect(lambi.waiting.value).toEqual({ route: 'app-main', x: 120, y: 400 })
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).waiting.route).toBe('app-main')
    lambi.goOn()
    expect(lambi.waiting.value).toBeNull()
  })

  it('has its button in the menu, and "walk again" while he waits', () => {
    expect(guide).toContain("key: 'wait', kind: 'quiet', label: helpUi.value.waitHere")
    expect(guide).toContain("key: 'walk', kind: 'quiet', label: helpUi.value.goOn")
    for (const l of ['de', 'en', 'es'] as const) expect(HELP_UI[l].waitHere).not.toBe(HELP_UI[l].goOn)
  })

  it('while waiting he does not follow, jump, suggest, cheer or answer a tap aloud', () => {
    expect(guide).toContain('if (pinned.value || asleep.value || waiting.value) return')
    expect(guide).toContain('!pinned.value && !waiting.value && !asleep.value')
    expect(guide).toContain("say(helpUi.value.waiting, 9000, menuChips(), [])")
    expect(corner).toContain("mode.value !== 'idle' || lambi.waiting.value || storyPlaying.value) return")
    expect(corner).toContain("mode.value === 'menu' || lambi.waiting.value || storyPlaying.value) return")
  })
})
