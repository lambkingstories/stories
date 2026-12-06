import { describe, expect, it } from 'vitest'
import { HUNT_SIZE, TREASURES, pickScreen, pickTreasures, warmthOf } from '@/utils/lambiTreasure'
import { REACT, UI } from '@/data/lambiTalk'

// Anton, 3.12.2026: a new game with Lamby, the treasure hunt through the app with "warm" and "cold"
describe('the treasure hunt', () => {
  it('loses three different things', () => {
    for (let i = 0; i < 20; i++) {
      const things = pickTreasures()
      expect(things).toHaveLength(HUNT_SIZE)
      expect(new Set(things).size).toBe(HUNT_SIZE)
    }
  })

  it('hides on another screen, never twice in a row on the same one', () => {
    for (let i = 0; i < 30; i++) {
      expect(['a', 'b', 'c']).toContain(pickScreen(['a', 'b', 'c'], 'a'))
      expect(pickScreen(['a', 'b', 'c'], 'a', 'b')).toBe('c')
    }
  })

  it('says cold, warm and hot', () => {
    expect(warmthOf(false, 300, 800)).toBe('cold')
    expect(warmthOf(true, -200, 800)).toBe('up')
    expect(warmthOf(true, 760, 800)).toBe('down')
    // under the pill at the top it is not to be seen yet
    expect(warmthOf(true, 130, 800)).toBe('up')
    expect(warmthOf(true, 400, 800)).toBe('hot')
  })

  it('has words for every thing', () => {
    for (const l of ['de', 'en', 'es'] as const) {
      for (const id of TREASURES) for (const k of [`lost_${id}`, `found_${id}`]) expect(REACT[k]![l][0], k).toBeTruthy()
      for (const k of ['warm_cold', 'warm_up', 'warm_down', 'warm_hot', 'treasurePage', 'treasureDone']) expect(REACT[k]![l][0], k).toBeTruthy()
      for (const w of ['cold', 'up', 'down', 'hot']) expect(UI[l][`pill_${w}`]).toBeTruthy()
    }
  })
})
