import { describe, expect, it } from 'vitest'
import {
  BOARD_LEVELS,
  BOARD_LYING,
  BOARD_MARGIN,
  BOARD_UPRIGHT,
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

describe('the way on the rectangle', () => {
  const both = [BOARD_UPRIGHT, BOARD_LYING]
  it('offers 20, 30 and 40 fields', () => {
    expect(Object.values(BOARD_STEPS)).toEqual([20, 30, 40])
  })
  it('has START at the bottom left and the GOAL at the bottom right, with the gap between them', () => {
    for (const aspect of both)
      for (const steps of Object.values(BOARD_STEPS)) {
        const start = fieldPoint(0, steps, aspect)
        const goal = fieldPoint(steps, steps, aspect)
        expect(start.y, 'start y').toBeGreaterThan(80)
        expect(goal.y, 'goal y').toBeGreaterThan(80)
        expect(start.x).toBeLessThan(50)
        expect(goal.x).toBeGreaterThan(50)
        // symmetrical around the middle of the bottom edge
        expect(start.x + goal.x).toBeCloseTo(100, 5)
        // the first step after the START goes on (clockwise, up the left side)
        expect(fieldPoint(1, steps, aspect).x).toBeLessThanOrEqual(start.x + 0.001)
      }
  })
  it('keeps every field inside the board and on the rectangle', () => {
    for (const aspect of both)
      for (const steps of Object.values(BOARD_STEPS))
        for (let i = 0; i <= steps; i++) {
          const p = fieldPoint(i, steps, aspect)
          expect(p.x).toBeGreaterThanOrEqual(BOARD_MARGIN - 0.001)
          expect(p.x).toBeLessThanOrEqual(100 - BOARD_MARGIN + 0.001)
          const margin = (BOARD_MARGIN * aspect * 100) / 100
          expect(p.y).toBeGreaterThanOrEqual(margin - 0.001)
          expect(p.y).toBeLessThanOrEqual(100 - margin + 0.001)
          // on the edge of the rectangle: left, right, top or bottom
          const edge = [p.x, 100 - p.x].some((d) => Math.abs(d - BOARD_MARGIN) < 0.001) || [p.y, 100 - p.y].some((d) => Math.abs(d - margin) < 0.001)
          expect(edge, `${aspect}/${steps}/${i}`).toBe(true)
        }
  })
  it('spaces the fields evenly, and the circles never touch', () => {
    for (const aspect of both)
      for (const steps of Object.values(BOARD_STEPS)) {
        const h = 1 / aspect
        const px = (i: number) => {
          const p = fieldPoint(i, steps, aspect)
          return { x: p.x, y: p.y * h }
        }
        let min = Infinity
        for (let i = 0; i < steps; i++) min = Math.min(min, Math.hypot(px(i).x - px(i + 1).x, px(i).y - px(i + 1).y))
        expect(fieldSize(steps, aspect), `${aspect}/${steps}`).toBeLessThan(min)
        expect(fieldSize(steps, aspect)).toBeLessThanOrEqual(11)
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
