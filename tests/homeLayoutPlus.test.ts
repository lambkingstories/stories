/** While Plus is switched off, a saved Plus tile is not drawn, so it must not take one of the places (22.12.2026). */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultLayout } from '@/utils/homeTiles'

describe('a start page with a saved Plus tile', () => {
  afterEach(() => {
    localStorage.clear()
    vi.resetModules()
  })

  it('is loaded without it', async () => {
    localStorage.setItem('lk-home-layout-v1', JSON.stringify([...defaultLayout(), { id: 'plus', size: 'small' }]))
    vi.resetModules()
    const { default: useHomeLayout } = await import('@/use/useHomeLayout')
    expect(useHomeLayout().layout.value.map((t) => t.id)).toEqual(defaultLayout().map((t) => t.id))
  })
})
