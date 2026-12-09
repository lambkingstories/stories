import { describe, expect, it } from 'vitest'
import de from '@/data/bibleQuiz/de.json'
import en from '@/data/bibleQuiz/en.json'
import { isValidItem, toQuestion, type BibleQuizItem } from '@/data/bibleQuiz'

const German = de as unknown as BibleQuizItem[]
const English = en as unknown as BibleQuizItem[]

describe('the Bible quiz bank (Anton 10.12.2026: many more questions, Old and New Testament, an expert level)', () => {
  it('has only valid questions with their own ids', () => {
    for (const list of [German, English]) {
      expect(list.every(isValidItem)).toBe(true)
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length)
    }
  })
  it('has the same questions in German and English (same ids, levels, right answers)', () => {
    expect(English.map((x) => x.id)).toEqual(German.map((x) => x.id))
    German.forEach((g, i) => {
      expect(English[i]!.level, g.id).toBe(g.level)
      expect(English[i]!.answer, g.id).toBe(g.answer)
    })
  })
  it('is big enough on every level and in both testaments', () => {
    expect(German.length).toBeGreaterThanOrEqual(800)
    for (const level of [1, 2, 3, 4]) expect(German.filter((x) => x.level === level).length, `level ${level}`).toBeGreaterThanOrEqual(100)
    for (const part of ['ot', 'nt']) for (const level of [1, 2, 3, 4]) expect(German.map(toQuestion).filter((q) => q.testament === part && q.level === level).length, `${part} ${level}`).toBeGreaterThanOrEqual(30)
  })
  it('never asks the same question twice and has a right answer in every place', () => {
    expect(new Set(German.map((x) => x.q)).size).toBe(German.length)
    for (let i = 0; i < 4; i++) expect(German.filter((x) => x.answer === i).length, `answer ${i}`).toBeGreaterThan(100)
  })
  it('keeps the questions short enough for a phone', () => {
    for (const x of German) {
      expect(x.q.length, x.id).toBeLessThanOrEqual(130)
      for (const o of x.options) expect(o.length, `${x.id} ${o}`).toBeLessThanOrEqual(60)
    }
  })
  it('gives every question a part of the Bible', () => {
    for (const x of German) expect(['ot', 'nt']).toContain(toQuestion(x).testament)
    // the books of the new testament are read from the passage when the item has no part of its own
    expect(toQuestion(German.find((x) => x.id === 'l1-001')!).testament).toBe('ot')
  })
})
