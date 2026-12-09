import { describe, expect, it } from 'vitest'
import {
  BOARD_LEVELS,
  BOARD_STEPS,
  boardRanking,
  drawQuestion,
  fieldPoint,
  fieldSize,
  newDeck,
  normalizeLevels,
  pathBetween,
  pieceOffset,
  playRound,
  rollDie
} from '@/utils/quizBoard'
import type { FamilyQuestion } from '@/utils/familyQuiz'

const q = (text: string, level: 1 | 2 | 3): FamilyQuestion => ({ q: text, options: ['a', 'b', 'c', 'd'], answer: 2, from: '', journey: '', stage: '', level })

describe('the die', () => {
  it('only shows the levels that are allowed', () => {
    for (let i = 0; i < 50; i++) expect([2, 3]).toContain(rollDie([2, 3]))
    expect(rollDie([3], () => 0.99)).toBe(3)
  })
  it('shows 1 to 3 when nothing is allowed (never nothing)', () => {
    expect(BOARD_LEVELS).toContain(rollDie([]))
  })
  it('reaches every allowed number', () => {
    expect(rollDie([1, 2, 3], () => 0)).toBe(1)
    expect(rollDie([1, 2, 3], () => 0.5)).toBe(2)
    expect(rollDie([1, 2, 3], () => 0.999)).toBe(3)
  })
  it('keeps one level on and in order', () => {
    expect(normalizeLevels([])).toEqual([1, 2, 3])
    expect(normalizeLevels([3, 2])).toEqual([2, 3])
  })
})

describe('the ring', () => {
  it('has START at the bottom left and the GOAL at the bottom right, with the gap between them', () => {
    const steps = BOARD_STEPS.mid
    const start = fieldPoint(0, steps)
    const goal = fieldPoint(steps, steps)
    expect(start.y).toBeGreaterThan(80)
    expect(goal.y).toBeGreaterThan(80)
    expect(start.x).toBeLessThan(50)
    expect(goal.x).toBeGreaterThan(50)
    // the next field after the START goes up on the left (clockwise)
    expect(fieldPoint(1, steps).x).toBeLessThan(start.x)
  })
  it('keeps every field inside the board', () => {
    for (const steps of Object.values(BOARD_STEPS)) {
      for (let i = 0; i <= steps; i++) {
        const p = fieldPoint(i, steps)
        expect(p.x).toBeGreaterThan(5)
        expect(p.x).toBeLessThan(95)
        expect(p.y).toBeGreaterThan(5)
        expect(p.y).toBeLessThan(95)
      }
    }
  })
  it('gives the circles a size that never lets two touch', () => {
    for (const steps of Object.values(BOARD_STEPS)) {
      const gap = Math.hypot(fieldPoint(1, steps).x - fieldPoint(2, steps).x, fieldPoint(1, steps).y - fieldPoint(2, steps).y)
      expect(fieldSize(steps)).toBeLessThan(gap)
      expect(fieldSize(steps)).toBeLessThanOrEqual(12)
    }
  })
  it('spreads pieces that share a field', () => {
    expect(pieceOffset(0, 1, 10)).toEqual({ x: 0, y: 0 })
    const a = pieceOffset(0, 2, 10)
    const b = pieceOffset(1, 2, 10)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(8)
  })
})

describe('a round', () => {
  it('moves the right ones by the number of the die and leaves the others', () => {
    const r = playRound([0, 4, 7], [2, 1, null], 2, 3, 20)
    expect(r.right).toEqual([true, false, false])
    expect(r.positions).toEqual([3, 4, 7])
    expect(r.winners).toEqual([])
  })
  it('never goes past the goal, and everybody who arrives has won', () => {
    const r = playRound([19, 18, 5], [1, 1, 1], 1, 3, 20)
    expect(r.positions).toEqual([20, 20, 8])
    expect(r.winners).toEqual([0, 1])
  })
  it('walks field by field', () => {
    expect(pathBetween(4, 7)).toEqual([5, 6, 7])
    expect(pathBetween(4, 4)).toEqual([])
  })
  it('ranks the fields, the same field shares a rank', () => {
    expect(boardRanking([5, 20, 5, 9])).toEqual([
      { seat: 1, rank: 1 },
      { seat: 3, rank: 2 },
      { seat: 0, rank: 3 },
      { seat: 2, rank: 3 }
    ])
  })
})

describe('the questions', () => {
  const bank = [q('A', 1), q('B', 1), q('C', 2), q('D', 3)]
  it('asks a question of the level of the die', () => {
    const d = drawQuestion(bank, 2, newDeck(), () => 0)
    expect(d?.question.level).toBe(2)
    expect(d?.question.options[d.question.answer]).toBe('c')
  })
  it('does not ask the same one twice until all of the level were asked', () => {
    let deck = newDeck()
    const seen: string[] = []
    for (let i = 0; i < 2; i++) {
      const d = drawQuestion(bank, 1, deck)!
      deck = d.deck
      seen.push(d.question.q)
    }
    expect(new Set(seen).size).toBe(2)
    // all were asked: it starts again
    expect(drawQuestion(bank, 1, deck)).not.toBeNull()
  })
  it('gives nothing for a level the bank does not have', () => {
    expect(drawQuestion([q('A', 1)], 3, newDeck())).toBeNull()
  })
})

describe('the calm music', () => {
  it('has five pieces that exist and play in the family games and the puzzle', async () => {
    const { CALM_MUSIC } = await import('@/utils/sfxFiles')
    const { existsSync } = await import('node:fs')
    expect(CALM_MUSIC).toHaveLength(5)
    for (const f of CALM_MUSIC) expect(existsSync(`public/audio/abenteuer/${f}.mp3`), f).toBe(true)
  })
})
