/**
 * The painting app, Anton 6.12.2026: the chosen pencil glows, with the eraser all pencils stand down, two glitter pens are free, painting starts when the pen is led
 * from beside the paper onto it, and the buttons that fold the tool bar and the colour box away are loud.
 */
import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import messages from '@/i18n/app'
import ColoringShelf from '@/components/molecules/ColoringShelf.vue'
import { KIT_ARTWORK, PENCIL_BASE } from '@/data/coloringKits'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const read = (p: string) => readFileSync(p, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))

const shelf = (erasing?: boolean) =>
  mount(ColoringShelf, {
    global: { plugins: [i18n] },
    props: { variant: 'pencil', items: PENCIL_BASE, extra: [], rainbow: null, color: PENCIL_BASE[1]!.color, customActive: false, erasing, open: true, arrowIcon: '/arrow.webp' }
  })

describe('the colour box', () => {
  it('lifts and lights the chosen pencil, and with the eraser all of them stand down', async () => {
    const w = shelf(false)
    expect(w.findAll('.sh-item.chosen')).toHaveLength(1)
    expect(w.find('.sh').classes()).not.toContain('erasing')
    await w.setProps({ erasing: true })
    expect(w.findAll('.sh-item.chosen')).toHaveLength(0)
    expect(w.find('.sh').classes()).toContain('erasing')
    expect(w.findAll('.sh-item[aria-pressed="true"]')).toHaveLength(0)
    await w.setProps({ erasing: false })
    expect(w.findAll('.sh-item.chosen')).toHaveLength(1)
  })

  it('lets the chosen pencil glow (it breathes, and stays lit where the person wants less movement)', () => {
    const s = read('src/components/molecules/ColoringShelf.vue')
    expect(s).toMatch(/&\.chosen img[\s\S]*?drop-shadow[\s\S]*?animation: sh-glow/)
    expect(s).toMatch(/prefers-reduced-motion: reduce\)\s+\.sh-item\.chosen img\s+animation: none/)
  })

  it('has a loud tab to fold it away: colour, white arrow, big enough', () => {
    const s = read('src/components/molecules/ColoringShelf.vue')
    const tab = s.slice(s.indexOf('.sh-tab\n'), s.indexOf('.sh.collapsed .sh-tab img'))
    expect(tab).toMatch(/width: 88px/)
    expect(tab).toMatch(/linear-gradient\(180deg, #34908d, #1d666a\)/)
    expect(tab).toMatch(/filter: brightness\(0\) invert\(1\)/)
  })
})

describe('the tool bar', () => {
  it('has a loud button that folds it away', () => {
    const s = read('src/components/molecules/ColoringToolbar.vue')
    const btn = s.slice(s.indexOf('.tb .tb-collapse'), s.indexOf('.tb.edge-left .tb-collapse img'))
    expect(btn).toMatch(/#1d666a/)
    expect(btn).toMatch(/filter: brightness\(0\) invert\(1\)/)
  })
})

describe('glitter pens', () => {
  it('two are free, the others are the box that comes with Plus, and the box can be opened by everybody', () => {
    expect(KIT_ARTWORK.glitter.base).toHaveLength(2)
    expect(KIT_ARTWORK.glitter.extra.length).toBeGreaterThan(10)
    const v = read('src/views/app/AppColoringView.vue')
    const select = v.slice(v.indexOf('function selectKit'), v.indexOf('/** The drawing tool of a box'))
    expect(select).not.toContain('showUpsell')
    expect(v).toContain("!hasFeature(kitDef.value.feature ?? 'colors')")
  })
})

describe('painting from beside the paper', () => {
  const v = read('src/views/app/AppColoringView.vue')
  it('a finger that comes down beside the paper starts painting where it reaches the paper', () => {
    expect(v).toContain('edgeTouchId = e.target instanceof Element && e.target.closest')
    expect(v).toMatch(/if \(c\.identifier !== edgeTouchId \|\| !onPaper\(c\.clientX, c\.clientY\)\) continue[\s\S]*?beginStroke\(/)
  })
  it('the same for a mouse or a pen that is pressed beside the paper', () => {
    expect(v).toContain('edgePress = e.pointerType')
    expect(v).toMatch(/if \(edgePress && !drawing && e\.pointerType !== 'touch' && \(e\.buttons & 1\) !== 0[\s\S]*?beginStroke\(/)
  })
  it('a press on a button or on the tool bar is not led onto the paper', () => {
    expect(v).toContain('button, a, input, select, textarea, [role="dialog"]')
  })
})

describe('watercolour and the eraser (Anton 6.12.2026)', () => {
  it('watercolour is not wiped under the new stroke, so going over it again leaves no white veil', () => {
    const v = read('src/views/app/AppColoringView.vue')
    expect(v).toContain("if (!overlap.value && t !== 'watercolor') {")
    // the other tools keep their rule: the same place looks the same however often it is gone over
    expect(v).toContain("drawCtx.globalCompositeOperation = 'destination-out'")
  })

  it('the eraser has two clear buttons in the tool bar: wipe, or take away a whole area with one tap', async () => {
    const { default: ColoringToolbar } = await import('@/components/molecules/ColoringToolbar.vue')
    const tools = [{ id: 'eraser', label: 'Radiergummi', sprite: '/e.webp' }, { id: 'pencil', label: 'Buntstift', sprite: '/p.webp' }]
    const w = mount(ColoringToolbar, {
      global: { plugins: [i18n] },
      props: {
        expanded: true, tools, tool: 'eraser', color: '#ff0000', size: 30, strength: 80, tips: {}, stayInside: true, eraserField: true,
        stamp: { shape: 0, size: 30, color: '#ff0000', glitter: false }, stampOn: false, rotation: 0, shelfOpen: true, edge: 'left', currentSprite: '/e.webp'
      }
    })
    // a second tap on the chosen eraser opens its settings
    await w.findAll('.tb-tool')[0]!.trigger('click')
    expect(w.find('[data-test="eraser-field"]').classes()).toContain('on')
    expect(w.find('[data-test="eraser-wipe"]').classes()).not.toContain('on')
    await w.get('[data-test="eraser-wipe"]').trigger('click')
    expect(w.emitted('set-eraser-field')).toEqual([[false]])
    await w.get('[data-test="eraser-field"]').trigger('click')
    expect(w.emitted('set-eraser-field')![1]).toEqual([true])
    // no such buttons for another tool
    await w.setProps({ tool: 'pencil' })
    await w.findAll('.tb-tool')[1]!.trigger('click')
    expect(w.find('[data-test="eraser-field"]').exists()).toBe(false)
  })
})
