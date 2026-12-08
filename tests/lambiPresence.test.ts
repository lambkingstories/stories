import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONTROLS, FALLBACK } from '@/data/lambiControls'
import { REACT } from '@/data/lambiTalk'

// Anton, 3.12.2026 (iPad): gone after explaining, pushed over the screen, stuck when tapped early, nothing to say about the big pictures, too small
const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf8')

describe('Lamby stays present and moves like a lamb', () => {
  it('knows every slide of the big pictures on the start screen', () => {
    for (const id of ['welcome', 'shop', 'plus', 'sponsors']) expect(CONTROLS.main.some((c) => c.find === `.hero-slide[data-slide="${id}"]`), id).toBe(true)
    expect(readFileSync('src/components/molecules/HomeHero.vue', 'utf8')).toContain(':data-slide="s.id"')
    for (const l of ['de', 'en', 'es'] as const) {
      expect(FALLBACK[l].tap).toContain('{text}')
      expect(FALLBACK[l].read).toContain('{text}')
      expect(REACT.back![l].length).toBeGreaterThan(0)
    }
  })

  it('stands still where he is when something cuts his way off', () => {
    const cancel = guide.slice(guide.indexOf('function cancelPlan()'), guide.indexOf('function cancelPlan()') + 120)
    expect(cancel).toContain('freeze()')
  })

  it('hops longer ways instead of gliding, and comes back after explaining', () => {
    for (const fn of ['async function stepIn', 'async function leave', 'async function walkBackLater']) {
      const body = guide.slice(guide.indexOf(fn), guide.indexOf(fn) + 1200)
      expect(body, fn).toContain('travel(')
    }
    // the longer ways between the pages: see tests/lambiTrip
    expect(guide).toContain('sendTo(HOME_ROUTE)')
    expect(guide).toContain("mayBeOn(String(route.name ?? '')) && void comeBack()")
    // he always follows to a new screen
    expect(guide).not.toContain('if (Math.random() < 0.3) return')
  })
})
