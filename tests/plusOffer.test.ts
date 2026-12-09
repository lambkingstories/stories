import { afterEach, describe, expect, it } from 'vitest'
import { introRuns, plusOffer } from '@/data/plus'

describe('the introductory price on the Plus page', () => {
  const before = { ...plusOffer }
  afterEach(() => Object.assign(plusOffer, before))

  it('is 9,99 € in the first year and 0,99 € in the first month, then 19,99 € and 1,99 € (Anton 9.12.2026)', () => {
    expect(plusOffer.introPrice).toBe('9,99 €')
    expect(plusOffer.introMonthPrice).toBe('0,99 €')
    expect(plusOffer.year).toBe('19,99 €')
    expect(plusOffer.month).toBe('1,99 €')
    expect(plusOffer.familyYear).toBe('34,99 €')
    // a start offer without a fixed end: the stores end it
    expect(plusOffer.introUntil).toBeNull()
  })

  it('is said while the offer runs and goes by itself after its last day', () => {
    plusOffer.introUntil = '2026-12-01'
    expect(introRuns(new Date('2026-11-15T10:00:00'))).toBe(true)
    expect(introRuns(new Date('2026-12-01T23:00:00'))).toBe(true)
    expect(introRuns(new Date('2026-12-02T00:30:00'))).toBe(false)
  })

  it('is said without an end date, and not at all without a price', () => {
    plusOffer.introUntil = null
    expect(introRuns()).toBe(true)
    plusOffer.introPrice = null
    expect(introRuns()).toBe(true)
    plusOffer.introMonthPrice = null
    expect(introRuns()).toBe(false)
  })
})
