import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { journeys, loadPreviewJourneys } from '@/data/adventures'
import { englishTextsOf } from '@/data/adventures/localize'
import { adventureLanguage } from '@/use/adventureLanguage'

// all the adventures a build can have, as a store build has them
const src = readFileSync(resolve(__dirname, '../src/data/adventures/index.ts'), 'utf-8')
const flags = [...new Set([...src.matchAll(/VITE_SHOW_[A-Z]+/g)].map((m) => m[0]))]

describe('the titles of the adventures follow the language of the app', () => {
  beforeAll(async () => {
    for (const f of flags) vi.stubEnv(f, 'true')
    adventureLanguage.value = 'de'
    await loadPreviewJourneys()
  })
  afterAll(() => {
    adventureLanguage.value = 'de'
    vi.unstubAllEnvs()
  })

  it('loads the adventures', () => {
    expect(journeys.length).toBeGreaterThanOrEqual(39)
  })

  it('shows the English title after switching to English, and the German one again after switching back', () => {
    const german = new Map(journeys.map((j) => [j.id, j.title]))
    adventureLanguage.value = 'en'
    const wrong = journeys.filter((j) => {
      const en = (englishTextsOf(j) as { title?: string } | undefined)?.title
      return !en || j.title !== en
    })
    expect(wrong.map((j) => j.id)).toEqual([])
    adventureLanguage.value = 'de'
    expect(journeys.filter((j) => j.title !== german.get(j.id)).map((j) => j.id)).toEqual([])
  })
})
