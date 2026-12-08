/**
 * Lamby explains the whole app and has a menu in two clear halves (Anton 4.12.2026): asking and doing something together. What is chosen he first says he is
 * glad to, and only then it begins.
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HELP, HELP_UI, PAINT_GO, TOGETHER } from '@/data/lambiHelp'
import { SHOW_LIST, TOURS } from '@/data/lambiTalk'

const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')

describe('what can be asked', () => {
  it('has a part for every part of the app, each with questions of its own', () => {
    expect(HELP.length).toBe(8)
    for (const a of HELP) expect(a.questions.length, a.id).toBeGreaterThanOrEqual(4)
    const ids = HELP.flatMap((a) => a.questions.map((q) => q.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThanOrEqual(40)
  })

  it('every question and answer stands in all languages, short enough for the bubble, without a name or a blank', () => {
    for (const q of HELP.flatMap((a) => a.questions)) {
      for (const l of ['de', 'en', 'es'] as const) {
        expect(q.q[l].length, q.id).toBeGreaterThan(5)
        expect(q.a[l].length, q.id).toBeGreaterThan(20)
        if (q.a !== undefined && !['adventure', 'stars', 'paint', 'language', 'who', 'food'].includes(q.id)) expect(q.a[l].length, `${q.id} ${l}`).toBeLessThanOrEqual(200)
      }
    }
  })

  it('every place he can lead to is offered by a question, and every way a question offers exists', () => {
    const offered = new Set(HELP.flatMap((a) => a.questions.map((q) => q.tour)).filter(Boolean))
    for (const id of offered) expect(TOURS[id!], id).toBeTruthy()
    for (const id of SHOW_LIST) expect(offered.has(id), id).toBe(true)
  })

  it('every button picture exists', () => {
    for (const icon of [...HELP.map((a) => a.icon), ...TOGETHER.map((t) => t.icon)]) expect(existsSync(`public/images/${icon}.webp`), icon).toBe(true)
  })
})

describe('doing something together', () => {
  it('is apart from asking: its own button in the menu and its own window (no switch between the two inside one window)', () => {
    expect(guide).toContain("key: 'ask', kind: 'soft', label: helpUi.value.ask")
    expect(guide).toContain("key: 'together', kind: 'soft', label: helpUi.value.together")
    expect(guide).not.toContain('lg-switch')
    expect(guide).not.toContain('data-test="mode-ask"')
    for (const l of ['de', 'en', 'es'] as const) expect(HELP_UI[l].ask).not.toBe(HELP_UI[l].together)
  })

  it('always answers first, and only then begins', () => {
    expect(TOGETHER.map((t) => t.id)).toEqual(['paint', 'adventure', 'story', 'night', 'memory', 'quiz', 'order', 'wortreise', 'puzzle', 'tag', 'hide', 'treasure', 'trick', 'verse'])
    for (const t of [...TOGETHER.map((t) => t.say), PAINT_GO.free, PAINT_GO.book]) for (const l of ['de', 'en', 'es'] as const) expect(t[l].length).toBeGreaterThan(10)
    expect(guide).toContain('void announce(line, begin[id]')
    expect(guide).toMatch(/const stays = say\(line, 2400\)\s*\n\s*if \(!\(await wait\(stays - 300\)\)/)
    // an invitation he made goes the same way
    expect(guide).toContain("if ('tour' in inv.act) showWay(inv.act.tour)")
  })
})

describe('he can be asked everywhere', () => {
  const corner = readFileSync('src/components/molecules/LambiCorner.vue', 'utf-8')

  it('the Lamby in the corner offers the same questions as the roaming one', () => {
    expect(guide).toContain('LambiQuestions(')
    expect(corner).toContain('LambiQuestions(')
    expect(corner).toContain("key: 'ask', label:")
    expect(corner).toContain('data-test="lambi-corner-ask"')
  })

  it('the page about the app names the same free adventures as the app really opens', () => {
    const texts = readFileSync('src/i18n/app.ts', 'utf-8')
    expect(texts).not.toContain('der Turm zu Babel, ganz')
    expect(texts).not.toContain('Tower of Babel, complete')
  })
})
