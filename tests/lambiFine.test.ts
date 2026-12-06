/**
 * Anton, 5.12.2026: Lamby is silent at every start; nothing to look after (no hunger, no food, no water); a finer menu with explaining first; she can be
 * stroked, does tricks and can be asked about herself.
 */
import { existsSync, readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import LambiSound from '@/components/atoms/LambiSound.vue'
import { areaOf, TOGETHER } from '@/data/lambiHelp'
import * as T from '@/data/lambiTalk'
import voice from '@/data/lambiVoice.json'
import useLambi from '@/use/useLambi'
import { soundIsOn, speakLambi, voiceKey } from '@/use/useLambiVoice'

const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
const corner = readFileSync('src/components/molecules/LambiCorner.vue', 'utf-8')

describe('silent at the start', () => {
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('says nothing until the child has switched her voice on', () => {
    expect(soundIsOn()).toBe(false)
    expect(speakLambi([T.REACT.baa!.de[0]!], 'de')).toBe(0)
  })

  it('is switched on and off with the small button, and that is not kept for the next start', async () => {
    const w = mount(LambiSound, { props: { lang: 'de' } })
    expect(w.text()).toBe('Ton an')
    await w.trigger('click')
    expect(soundIsOn()).toBe(true)
    expect(w.emitted('on')).toHaveLength(1)
    expect(w.text()).toBe('Stumm')
    await w.trigger('click')
    expect(soundIsOn()).toBe(false)
    expect(readFileSync('src/use/useLambi.ts', 'utf-8')).toContain('const voiceOn = ref(false)')
    expect(localStorage.getItem('lk-lambi-v1') ?? '').not.toContain('voiceOn')
  })

  it('has the button in both of her menus', () => {
    expect(guide).toContain('LambiSound(')
    expect(corner).toContain('LambiSound(')
  })
})

describe('nothing to look after', () => {
  it('asks for no food and no water, anywhere', () => {
    const all = JSON.stringify([T.INTRO, T.TIPS, T.REACT, T.UI, T.FAQ])
    expect(all).not.toMatch(/hunger|hungry|fütter|feed|füttern|durst|thirst|knurrt/i)
    expect(guide).not.toMatch(/FOODS|snackTime|sayHunger|lg-food/)
    for (const food of ['apfel', 'karotte', 'gras', 'wasser']) expect(existsSync(`public/images/maskottchen/neu/essen-${food}.webp`), food).toBe(false)
  })
})

describe('menu, stroking, tricks and herself', () => {
  it('offers explaining the page first', () => {
    expect(guide).toMatch(/return \[\s*\{ key: 'explain', kind: 'main'/)
    expect(corner).toContain("const list: typeof buttons.value = [{ key: 'explain', kind: 'main'")
  })

  it('is stroked by a finger moving over her or by three taps; held still she is only carried', () => {
    expect(guide).toContain('STROKE_FROM) startStroke(e)')
    expect(guide).toContain('taps.length >= 3')
    expect(corner).toContain('taps.length >= 3')
    expect(guide).not.toContain('not carried at all (held still): that is petting')
  })

  it('keeps the tricks under "play", not in the tap menu', () => {
    expect(TOGETHER.find((t) => t.id === 'trick')!.group).toBe('lambi')
    expect(guide).not.toContain("{ key: 'trick', kind: 'soft'")
    expect(guide).toContain("if (id === 'trick') {")
  })

  it('does four tricks, each with a recorded word', () => {
    for (const name of ['salto', 'dreh', 'sprung', 'tanz']) {
      expect(guide).toContain(`.lg-trick.is-${name}`.slice(10))
      for (const lang of ['de', 'en'] as const) {
        const line = T.REACT[`trick_${name}`]![lang][0]!
        expect((voice as Record<string, Record<string, string>>)[lang]![voiceKey(line)], line).toBeTruthy()
      }
    }
  })

  it('can be asked about herself', () => {
    const ids = areaOf('lambi').questions.map((q) => q.id)
    for (const id of ['hobby', 'paintself', 'readself', 'favstory', 'food', 'favcolor', 'bed', 'tricks']) expect(ids).toContain(id)
  })
})
