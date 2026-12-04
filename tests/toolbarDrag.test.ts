import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dockAfterDrag, type Dock } from '../src/use/useToolbarDock'

const left: Dock = { edge: 'left', pos: 0.5 }
const right: Dock = { edge: 'right', pos: 0.5 }
const from = { x: 40, y: 130 }

describe('pushing the tool bar to the left or the right (Anton 3.12.2026)', () => {
  it('a short swipe is enough, and the bar keeps its height', () => {
    expect(dockAfterDrag(from, { x: 120, y: 145 }, left, 390, 844)).toEqual(right)
    expect(dockAfterDrag({ x: 350, y: 130 }, { x: 270, y: 120 }, right, 390, 844)).toEqual(left)
  })

  it('a press that hardly moves changes nothing', () => {
    expect(dockAfterDrag(from, { x: 44, y: 133 }, left, 390, 844)).toBe(left)
  })

  it('up and down along the edge goes to where the finger lets go', () => {
    const d = dockAfterDrag(from, { x: 46, y: 600 }, left, 390, 844)
    expect(d.edge).toBe('left')
    expect(d.pos).toBeCloseTo(600 / 844)
  })

  it('the grip and the folded tab keep the finger: no scrolling takes it away', () => {
    expect(readFileSync('src/components/molecules/ColoringToolbar.vue', 'utf-8').replace(/\r/g, '')).toContain('.tb .tb-grip,\n.tb .tb-tab\n  touch-action: none')
  })

  it('undo and redo are at the top of the screen only, with their right names', () => {
    expect(readFileSync('src/components/molecules/ColoringToolbar.vue', 'utf-8')).not.toMatch(/tb-hist|emit\('undo'\)/)
    expect(readFileSync('src/views/app/AppColoringView.vue', 'utf-8')).toContain('class="ac-quick"')
    expect(readFileSync('src/i18n/app.ts', 'utf-8')).toMatch(/undo: 'Rückgängig',\r?\n\s+redo: 'Wiederholen',/)
  })
})
