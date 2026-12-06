/**
 * The shape of a page turn (Anton 5.12.2026, after a video of a reader): the old page slides over and gets narrower, the new view shows behind its edge.
 */
import { describe, expect, it } from 'vitest'
import { curlAmount, curlHeight, curlSource } from '@/utils/pageCurl'
import { turnDistance, turnFinishes, turnGeometry } from '@/utils/pageTurn'

const W = 400

describe('two pages, forwards', () => {
  it('starts as the old right page and ends with nothing left of it', () => {
    const start = turnGeometry(W, true, 1, 0)
    expect(start.sheet.span).toEqual([400, 800])
    expect(start.sheet.shift).toBe(-0)
    expect(start.old).toEqual([0, 800])
    const end = turnGeometry(W, true, 1, 1)
    expect(end.sheet.span).toEqual([0, 0])
    expect(end.next).toEqual([0, 800])
  })

  it('half way: the edge is at the spine and the sheet half as wide', () => {
    const g = turnGeometry(W, true, 1, 0.5)
    expect(g.edge).toBe(400)
    expect(g.sheet.span).toEqual([200, 400])
    expect(g.sheet.shift).toBe(-400)
    // what the sheet shows is cut out of the old right page
    expect(g.sheet.span[0] - g.sheet.shift).toBeGreaterThanOrEqual(W)
    expect(g.sheet.span[1] - g.sheet.shift).toBeLessThanOrEqual(2 * W)
  })
})

describe('two pages, back', () => {
  it('is the mirror image', () => {
    for (const p of [0, 0.2, 0.5, 0.8, 1]) {
      const f = turnGeometry(W, true, 1, p)
      const b = turnGeometry(W, true, -1, p)
      expect(b.sheet.span[0]).toBeCloseTo(800 - f.sheet.span[1], 6)
      expect(b.sheet.span[1]).toBeCloseTo(800 - f.sheet.span[0], 6)
      expect(b.sheet.shift).toBeCloseTo(-f.sheet.shift, 6)
    }
  })
})

describe('one page', () => {
  it('forwards the old page slides out, back the page before slides in', () => {
    expect(turnGeometry(W, false, 1, 0.25).sheet).toEqual({ of: 'from', shift: -100, span: [0, 300] })
    expect(turnGeometry(W, false, -1, 0.25).sheet).toEqual({ of: 'to', shift: -300, span: [0, 100] })
    expect(turnGeometry(W, false, -1, 1).sheet).toEqual({ of: 'to', shift: 0, span: [0, 400] })
  })
  it('needs half the way of two pages', () => {
    expect(turnDistance(W, false)).toBe(400)
    expect(turnDistance(W, true)).toBe(800)
  })
})

describe('the bent leaf', () => {
  it('lies flat at the start and at the end and bulges in between', () => {
    expect(curlAmount(0)).toBeCloseTo(0, 6)
    expect(curlAmount(1)).toBeCloseTo(0, 6)
    expect(curlAmount(0.5)).toBeCloseTo(1, 6)
    expect(curlHeight(0.3, 0)).toBe(1)
  })
  it('stands highest at the fold and comes down to the free edge along a curve', () => {
    const h = [0, 0.25, 0.5, 0.75, 1].map((u) => curlHeight(u, 1))
    for (let i = 1; i < h.length; i++) expect(h[i]!).toBeLessThan(h[i - 1]!)
    // a curve, no slanted straight board: the fall gets steeper
    expect(h[3]! - h[4]!).toBeGreaterThan(h[0]! - h[1]!)
  })
  it('shows the whole page, from the fold to the free edge, packed closer at the fold', () => {
    expect(curlSource(0, 1)).toBe(0)
    expect(curlSource(1, 1)).toBeCloseTo(1, 6)
    expect(curlSource(0.1, 1) / 0.1).toBeGreaterThan(1)
    for (let u = 0; u < 1; u += 0.05) expect(curlSource(u + 0.05, 1)).toBeGreaterThan(curlSource(u, 1))
  })
})

describe('lifting the finger', () => {
  it('turns when pulled far enough or flicked, and goes back when pushed back', () => {
    expect(turnFinishes(0.3, 0)).toBe(true)
    expect(turnFinishes(0.1, 0)).toBe(false)
    expect(turnFinishes(0.1, 0.6)).toBe(true)
    expect(turnFinishes(0.6, -0.6)).toBe(false)
    expect(turnFinishes(0.01, 2)).toBe(false)
  })
})

describe('nothing is built when a turn begins (Anton 6.12.2026)', () => {
  it('keeps the views next door in the page, almost invisible behind the shown one, each with a clip like the one it gets later', async () => {
    const { mount } = await import('@vue/test-utils')
    const { h } = await import('vue')
    const { default: PageTurner } = await import('@/components/molecules/PageTurner.vue')
    const w = mount(PageTurner, {
      props: { view: 1, views: 4, pageWidth: 300, pageHeight: 300, double: false },
      slots: { spread: ({ view }: { view: number }) => h('i', { class: 'p', 'data-n': view }) }
    })
    const layers = w.findAll('.pt-layer')
    expect(layers.map((l) => l.attributes('data-view')).sort()).toEqual(['0', '1', '2'])
    for (const l of layers) expect(l.attributes('style')).toContain('clip-path')
    const style = (n: number) => w.find(`.pt-layer[data-view="${n}"]`).attributes('style')
    expect(style(1)).toContain('opacity: 1')
    expect(style(0)).toContain('opacity: 0.01')
    expect(style(2)).toContain('opacity: 0.01')
    // at the end of the book there is only one neighbour
    await w.setProps({ view: 3 })
    expect(w.findAll('.pt-layer').map((l) => l.attributes('data-view')).sort()).toEqual(['2', '3'])
    w.unmount()
  })
})
