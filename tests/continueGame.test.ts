// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { askResume, lastGame, takeResume } from '@/use/useContinue'
import useFamilySave from '@/use/useFamilySave'
import useBigGames, { bigRoundToResume, keepBigRound, keptBigRound } from '@/use/useBigGames'

const put = (key: string, at: number, state: unknown = { a: 1 }, v = 1) => localStorage.setItem('lk-family-save-' + key, JSON.stringify({ v, at, state }))

describe('keep playing', () => {
  beforeEach(() => localStorage.clear())

  it('offers the round that was played last', () => {
    expect(lastGame()).toBeNull()
    const now = Date.now()
    put('quiz', now - 5000)
    put('puzzle', now - 1000)
    put('board', now - 3000)
    expect(lastGame(now)?.key).toBe('puzzle')
    useFamilySave('puzzle').clear()
    expect(lastGame(now)?.key).toBe('board')
  })

  it('forgets rounds that are old or of another shape', () => {
    const now = Date.now()
    put('quiz', now - 8 * 24 * 60 * 60 * 1000)
    put('who', now - 10, { a: 1 }, 2)
    expect(lastGame(now)).toBeNull()
  })

  it('tells only the asked game to go on, and only once', () => {
    askResume('memory')
    expect(takeResume('quiz')).toBe(false)
    expect(takeResume('memory')).toBe(true)
    expect(takeResume('memory')).toBe(false)
  })

  it('keeps the level of a bonus game until it is over', () => {
    keepBigRound({ id: 'david', level: 2 })
    expect(lastGame()?.key).toBe('big')
    expect(bigRoundToResume('david')).toBeNull()
    askResume('big')
    expect(bigRoundToResume('david')?.level).toBe(2)
    useBigGames().record('elia', 0, 1)
    expect(keptBigRound()).not.toBeNull()
    useBigGames().record('david', 2, 3)
    expect(keptBigRound()).toBeNull()
  })
})
