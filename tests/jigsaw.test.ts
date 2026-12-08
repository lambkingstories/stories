import { describe, expect, it } from 'vitest'
import { PIECE_MARGIN, fits, gridFor, makeJigsaw, seeded, shuffled } from '@/utils/jigsaw'

describe('the cutting of a picture into puzzle pieces', () => {
  it('finds columns and rows that give nearly square pieces', () => {
    expect(gridFor(6, 1200, 800)).toEqual({ cols: 3, rows: 2 })
    expect(gridFor(6, 800, 1200)).toEqual({ cols: 2, rows: 3 })
    expect(gridFor(12, 1200, 900)).toEqual({ cols: 4, rows: 3 })
    expect(gridFor(24, 800, 1200)).toEqual({ cols: 4, rows: 6 })
    const g = gridFor(24, 1000, 1000)
    expect(g.cols * g.rows).toBeGreaterThanOrEqual(20)
    expect(g.cols * g.rows).toBeLessThanOrEqual(25)
  })

  it('cuts every cell once, with a box around the piece whose middle is the middle of the cell', () => {
    const j = makeJigsaw(4, 3, 1200, 900, 7)
    expect(j.pieces).toHaveLength(12)
    expect(j.pieces.map((p) => p.id)).toEqual([...Array(12).keys()])
    for (const p of j.pieces) {
      expect(p.path.startsWith('M')).toBe(true)
      expect(p.path.endsWith('Z')).toBe(true)
      expect(p.path).not.toContain('NaN')
      expect(p.box.x + p.box.w / 2).toBeCloseTo(p.cx)
      expect(p.box.y + p.box.h / 2).toBeCloseTo(p.cy)
      expect(p.box.w).toBeCloseTo(j.cellW + 2 * PIECE_MARGIN * Math.min(j.cellW, j.cellH))
    }
  })

  it('keeps every knob inside the box of its piece', () => {
    const j = makeJigsaw(5, 5, 1000, 1400, 99)
    for (const p of j.pieces) {
      const nums = p.path.replace(/[MCLZ]/g, ' ').trim().split(/\s+/).map(Number)
      for (let i = 0; i < nums.length; i += 2) {
        expect(nums[i]!).toBeGreaterThanOrEqual(p.box.x - 0.01)
        expect(nums[i]!).toBeLessThanOrEqual(p.box.x + p.box.w + 0.01)
        expect(nums[i + 1]!).toBeGreaterThanOrEqual(p.box.y - 0.01)
        expect(nums[i + 1]!).toBeLessThanOrEqual(p.box.y + p.box.h + 0.01)
      }
    }
  })

  it('gives straight edges at the rim and the same cut for two neighbours', () => {
    const j = makeJigsaw(2, 1, 200, 100, 3)
    const [a, b] = j.pieces as [(typeof j.pieces)[number], (typeof j.pieces)[number]]
    // the left piece: straight top, a knob edge to the right, straight bottom and left
    expect((a.path.match(/C/g) ?? []).length).toBe(3)
    expect((b.path.match(/C/g) ?? []).length).toBe(3)
    // the shared edge is the same numbers, once down and once up
    const pts = (d: string) => new Set(d.match(/-?\d+(\.\d+)? -?\d+(\.\d+)?/g))
    const shared = [...pts(a.path)].filter((p) => pts(b.path).has(p))
    expect(shared.length).toBeGreaterThanOrEqual(8)
  })

  it('is the same puzzle for the same seed and another one for another seed', () => {
    expect(makeJigsaw(3, 2, 600, 400, 5).pieces.map((p) => p.path)).toEqual(makeJigsaw(3, 2, 600, 400, 5).pieces.map((p) => p.path))
    expect(makeJigsaw(3, 2, 600, 400, 5).pieces[0]!.path).not.toBe(makeJigsaw(3, 2, 600, 400, 6).pieces[0]!.path)
    expect(shuffled([1, 2, 3, 4, 5, 6], seeded(4)).sort()).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('lets a piece snap only when it is near its place and upright', () => {
    const j = makeJigsaw(3, 2, 600, 400, 5)
    const p = j.pieces[4]!
    expect(fits(j, p, p.cx + 20, p.cy - 20, 0)).toBe(true)
    expect(fits(j, p, p.cx + 20, p.cy - 20, 360)).toBe(true)
    expect(fits(j, p, p.cx + 20, p.cy - 20, 90)).toBe(false)
    expect(fits(j, p, p.cx + 120, p.cy, 0)).toBe(false)
  })
})
