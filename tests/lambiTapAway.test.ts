/**
 * Anton, 5.12.2026: Lambi's words go away with a short tap anywhere else.
 */
import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import useTapAway from '@/use/useTapAway'

const tap = (el: Element, detail = 1) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }))

describe('a tap anywhere closes the bubble', () => {
  it('closes on a tap elsewhere, not on a tap on Lambi, not on a click of the program, and stops listening when she is gone', () => {
    const words = ref('Hallo!')
    let closed = 0
    const Host = defineComponent({
      setup() {
        useTapAway(
          () => !!words.value,
          () => {
            closed++
            words.value = ''
          }
        )
        return () => h('div', [h('div', { class: 'lg' }, [h('button', { id: 'own' })]), h('button', { id: 'else' })])
      }
    })
    const w = mount(Host, { attachTo: document.body })
    tap(document.querySelector('#own')!)
    tap(document.querySelector('#else')!, 0)
    expect(closed).toBe(0)
    tap(document.querySelector('#else')!)
    expect(closed).toBe(1)
    tap(document.querySelector('#else')!)
    expect(closed).toBe(1)
    words.value = 'Noch einmal'
    w.unmount()
    tap(document.body)
    expect(closed).toBe(1)
  })

  it('is used by every lamb that speaks', () => {
    for (const file of ['components/molecules/LambiGuide.vue', 'components/molecules/LambiCorner.vue', 'components/molecules/LambiPath.vue', 'components/atoms/LkCompanion.vue']) {
      expect(readFileSync(`src/${file}`, 'utf-8'), file).toContain('useTapAway(')
    }
  })
})

describe('Lambi on her way across a page', () => {
  it('keeps the height she was seen at, so that a page that is scrolled does not pull her along in jumps (Anton 6.12.2026)', () => {
    const s = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
    expect(s).toContain('if (!onTheWay.value || tripY === null) tripY = window.innerHeight - 112 - layerTop.value')
    expect(s).toContain('const next = { x: share * (window.innerWidth + SIZE) - SIZE / 2, y: tripY }')
  })
})
