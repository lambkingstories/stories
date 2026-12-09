import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import LambiCorner from '@/components/molecules/LambiCorner.vue'
import { CONTROLS, CORNER_UI, TASKS } from '@/data/lambiControls'
import { SHOW_LIST, TOURS, UI } from '@/data/lambiTalk'
import { HELP } from '@/data/lambiHelp'
import useLambi from '@/use/useLambi'

const LANGS = ['de', 'en', 'es'] as const
const Blank = { template: '<div />' }

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/stage', name: 'app-adventure-stage', component: Blank },
      { path: '/coloring', name: 'app-coloring', component: Blank },
      { path: '/pay', name: 'app-plus', component: Blank }
    ]
  })
  router.push(path)
  await router.isReady()
  const w = mount(LambiCorner, { attachTo: document.body, global: { plugins: [router, createI18n({ legacy: false, locale: 'de', messages: { de: {} } })] } })
  await vi.advanceTimersByTimeAsync(50)
  return w
}

describe('Lamby explains every screen (Anton 3.12.2026)', () => {
  it('says what each thing does in all three languages', () => {
    for (const list of [...Object.values(CONTROLS), ...Object.values(TASKS)])
      for (const c of list!) for (const l of LANGS) if (c.find !== '.gib-task') expect(c.say[l].length, `${c.find} ${l}`).toBeGreaterThan(8)
    for (const l of LANGS) for (const v of Object.values(CORNER_UI[l])) expect(v.length).toBeGreaterThan(1)
  })

  it('names the buttons of the painting program that the tool bar marks', () => {
    const bar = readFileSync('src/components/molecules/ColoringToolbar.vue', 'utf8')
    for (const id of ['tb-colors', 'tb-stay', 'tb-stamp', 'tb-rotate']) {
      expect(bar).toContain(`data-guide="${id}"`)
      expect(CONTROLS.sheet.some((c) => c.find === `[data-guide="${id}"]`)).toBe(true)
    }
    expect(bar).toContain('`tb-${tl.id}`')
    const view = readFileSync('src/views/app/AppColoringView.vue', 'utf8')
    expect(view).toContain('data-guide="paint-more"')
    // a tap on Lamby must not fold the tool bar away while he explains it
    expect(view).toContain('.ac-confirm-overlay, .lc')
  })

  it('has one window for asking: every place stands in exactly one topic, and no menu button says "show me" any more', () => {
    expect(new Set(SHOW_LIST).size).toBe(SHOW_LIST.length)
    for (const id of SHOW_LIST) expect(TOURS[id]).toBeTruthy()
    expect(HELP.map((a) => a.id)).toEqual(['start', 'lesen', 'abenteuer', 'malen', 'spiele', 'ich', 'plus', 'lambi'])
    for (const l of LANGS) expect(UI[l].show).toBeUndefined()
    expect(readFileSync('src/components/molecules/LambiGuide.vue', 'utf8')).not.toContain("openPanel('show')")
  })
})

describe('Lamby in the corner', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    useLambi().reset()
    // she sits in a corner of the other screens only when she walks along (Anton 7.12.2026)
    useLambi().setFollow(true)
  })
  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('sits in an adventure, offers his help and says the task', async () => {
    const w = await mountAt('/stage')
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(true)
    await w.find('[data-test="lambi-corner-body"]').trigger('click')
    expect(w.find('[data-test="corner-task"]').exists()).toBe(true)
    expect(w.find('[data-test="corner-explain"]').exists()).toBe(true)
    expect(w.find('[data-test="corner-idea"]').exists()).toBe(false)
    await w.find('[data-test="corner-explain"]').trigger('click')
    expect(w.find('[data-test="lambi-pane"]').exists()).toBe(true)
    expect(useLambi().explaining.value).toBe(true)
    await w.find('[data-test="explain-done"]').trigger('click')
    expect(useLambi().explaining.value).toBe(false)
    w.unmount()
  })

  it('keeps the explaining (and the tour) open when "Sound on" is tapped in it, however long the child waits (Anton 10.12.2026)', async () => {
    const w = await mountAt('/stage')
    await w.find('[data-test="lambi-corner-body"]').trigger('click')
    await w.find('[data-test="corner-explain"]').trigger('click')
    expect(w.find('[data-test="lambi-pane"]').exists()).toBe(true)
    await w.find('[data-test="lambi-explain"] [data-test="lambi-sound"]').trigger('click')
    // before the fix the bubble timer closed the window after about six seconds and left the roaming Lamby hidden
    await vi.advanceTimersByTimeAsync(40000)
    expect(w.find('[data-test="lambi-pane"]').exists()).toBe(true)
    expect(useLambi().explaining.value).toBe(true)
    await w.find('[data-test="explain-done"]').trigger('click')
    expect(useLambi().explaining.value).toBe(false)
    w.unmount()
  })

  it('walking along she is at the painting sheet too, and can be sent away from it', async () => {
    const w = await mountAt('/coloring')
    useLambi().setSheet({ key: 'free', page: null })
    await vi.advanceTimersByTimeAsync(3000)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(true)
    useLambi().sendAwayFromSheet()
    await vi.advanceTimersByTimeAsync(100)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    // leaving the sheet: next time she is there again
    useLambi().setSheet(null)
    useLambi().setSheet({ key: 'free', page: null })
    await vi.advanceTimersByTimeAsync(100)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(true)
  })

  it('is at the painting sheet only when he is asked for and only while the sheet is open, with painting ideas (Anton 6.12.2026)', async () => {
    useLambi().setFollow(false)
    const w = await mountAt('/coloring')
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    // the sheet is open: he is not there by himself
    useLambi().setSheet({ key: 'free', page: null })
    await vi.advanceTimersByTimeAsync(3000)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    expect(w.text()).not.toContain(CORNER_UI.de.offer)
    // asked for: he comes, with his small menu open
    useLambi().askAtSheet()
    await vi.advanceTimersByTimeAsync(300)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(true)
    expect(w.find('[data-test="corner-idea"]').exists()).toBe(true)
    // he can be sent away again
    expect(w.text()).toContain(CORNER_UI.de.bye)
    await w.find('[data-test="corner-bye"]').trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    // leaving the sheet takes the asking away too
    useLambi().askAtSheet()
    useLambi().setSheet(null)
    useLambi().setSheet({ key: 'free2', page: null })
    await vi.advanceTimersByTimeAsync(300)
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    w.unmount()
  })

  it('is not there on the payment screens, switched off, or told to stay', async () => {
    const pay = await mountAt('/pay')
    expect(pay.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    pay.unmount()
    useLambi().pin(0, 0)
    const w = await mountAt('/stage')
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    useLambi().unpin()
    await w.vm.$nextTick()
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(true)
    useLambi().setEnabled(false)
    await w.vm.$nextTick()
    expect(w.find('[data-test="lambi-corner-body"]').exists()).toBe(false)
    useLambi().setEnabled(true)
    w.unmount()
  })

  it('cheers when an answer is right', async () => {
    const w = await mountAt('/stage')
    await vi.advanceTimersByTimeAsync(10000)
    useLambi().cheer('right')
    await vi.advanceTimersByTimeAsync(10)
    expect(w.text()).toContain(CORNER_UI.de.right)
    await vi.advanceTimersByTimeAsync(4000)
    expect(w.text()).not.toContain(CORNER_UI.de.right)
    w.unmount()
  })
})
