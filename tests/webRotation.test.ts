/**
 * The web app put on the home screen must turn with the phone (Anton 6.12.2026: turned sideways the book stayed on one page; the manifest locked the app upright).
 * Without an entry the phone's own setting for turning decides.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('the web manifest', () => {
  it('does not lock the app upright', () => {
    expect(JSON.parse(readFileSync('public/manifest.json', 'utf8')).orientation).toBeUndefined()
  })
})
