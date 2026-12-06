/**
 * Lambi, Anton 6.12.2026: the small menu has no "About you" (it is under the questions), during the game of tag only Lambi can be tapped (a miss shows a ring), and in
 * hide and seek she is not drawn at her old place while the screen where she hides settles.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (p: string) => readFileSync(p, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))
const guide = read('src/components/molecules/LambiGuide.vue')
const between = (a: string, b: string) => guide.slice(guide.indexOf(a), guide.indexOf(b, guide.indexOf(a)))

describe('the menu of a tap', () => {
  it('has no "About you" button any more, and the questions still have the part about her', () => {
    const menu = between('function menuChips(): Chip[]', 'const isMenu')
    expect(menu).not.toContain("key: 'about'")
    expect(menu).toContain("key: 'explain'")
    expect(menu).toContain("key: 'ask'")
    expect(guide).not.toContain('function openAbout')
    expect(read('src/data/lambiHelp.ts')).toContain("id: 'lambi'")
  })
})

describe('the game of tag', () => {
  it('lies a clear pane over the whole app, so that only Lambi and "Stop" can be tapped', () => {
    expect(guide).toContain("const blocked = computed(() => game.value === 'tag' && active.value && !modalOpen.value && !tagRoute.value)")
    expect(guide).toContain('div(v-if="blocked" class="lg-blocker" data-test="tag-blocker" :style="{ bottom: `${navRoom}px` }" @pointerdown.prevent="miss" @click.stop.prevent)')
    // the layer (and Lambi) and the pill with "Stop" lie over the pane
    expect(guide).toMatch(/\.lg-layer\.is-tag\s+z-index: 1400/)
    expect(guide).toMatch(/\.lg-pill\.is-over\s+z-index: 1500/)
    expect(guide).toMatch(/\.lg-blocker\s+position: fixed\s+inset: 0 0 auto 0\s+pointer-events: auto/)
  })
  it('leaves the bar of the screens at the foot free, so that the child can follow him when he flees to another screen', () => {
    expect(guide).toContain("navRoom.value = r && r.height > 0 && r.top < window.innerHeight ? Math.max(0, Math.round(window.innerHeight - r.top + 4)) : 0")
    expect(guide).toContain(':style="{ bottom: `${navRoom}px` }"')
  })
  it('shows a small ring where a tap missed, and takes it away again', () => {
    expect(guide).toContain('rings.value = [...rings.value.slice(-5), ring]')
    expect(guide).toContain('setTimeout(() => (rings.value = rings.value.filter((r) => r.id !== ring.id)), 600)')
    expect(guide).toMatch(/@keyframes lg-miss[\s\S]*?scale\(1\.25\)/)
  })
  it('is not there while Lambi has fled to another screen (the bar must be tapped then), and the game ends with "Stop" or when it is won', () => {
    expect(guide).toContain('!tagRoute.value)')
    expect(guide).toContain('button(v-if="game === \'tag\' || game === \'treasure\'" type="button" class="lg-pill-btn" @click="endGame()") {{ ui.stop }}')
  })
})

describe('hide and seek', () => {
  it('does not draw her at her old place while the screen where she hides settles', () => {
    expect(guide).toContain('const settling = ref(false)')
    expect(guide).toMatch(/const visible = computed\(\(\) => placed\.value && active\.value && !lambi\.explaining\.value && !settling\.value/)
    expect(guide).toContain("settling.value = game.value === 'hide' && hiding.value && here === hideRoute.value")
    // she is drawn again when her hiding place is there, and when the game is over
    expect(between('async function resumeGame', '// ── the treasure hunt')).toMatch(/placeHidden\(\)\n    \}\n    settling\.value = false/)
    expect(between('function finishGame()', 'function endGame')).toContain('settling.value = false')
  })
})
