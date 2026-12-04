import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isUsableThumb } from '../src/utils/coloringThumb'

describe('the preview of a painting', () => {
  it('knows an empty or failed preview', () => {
    expect(isUsableThumb('')).toBe(false)
    expect(isUsableThumb(undefined)).toBe(false)
    expect(isUsableThumb('data:,')).toBe(false)
    expect(isUsableThumb('data:image/jpeg;base64,' + 'A'.repeat(60))).toBe(true)
  })

  it('is made before anything is awaited, so leaving the sheet cannot save an empty one', () => {
    const view = readFileSync('src/views/app/AppColoringView.vue', 'utf8')
    const body = view.slice(view.indexOf('async function persistNow()'), view.indexOf('async function restoreSavedDrawing'))
    expect(body.indexOf('const thumb = makeThumb()')).toBeGreaterThan(0)
    expect(body.indexOf('const thumb = makeThumb()')).toBeLessThan(body.indexOf('await '))
  })
})
