import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FREE_IDEAS, PAINT_UI, PICTURE_IDEAS, paintLines } from '@/data/lambiPaint'
import { SHOW_LIST, TOURS, UI, type LambiLang } from '@/data/lambiTalk'

const LANGS: LambiLang[] = ['de', 'en', 'es']
const read = (p: string) => readFileSync(`src/${p}`, 'utf-8')
const pages = [
  'App.vue', 'components/molecules/ColoringMenu.vue', 'views/app/AppReadView.vue', 'views/app/AppProfileView.vue', 'views/app/AppCollectionView.vue',
  'views/app/AppGameRoomView.vue', 'views/app/AppLibraryView.vue', 'components/molecules/LibraryShelf.vue', 'components/molecules/LibraryCard.vue', 'views/app/AppColoringBooksView.vue', 'views/app/AppAdventureHomeView.vue'
].map(read).join('\n')

describe('the ways Lamby shows (Anton 3.12.2026: the child taps every button itself)', () => {
  it('"Show me" offers only places that are not on the tab bar', () => {
    for (const id of SHOW_LIST) {
      expect(TOURS[id], id).toBeDefined()
      expect(['start', 'lesen', 'abenteuer', 'malen', 'ich'], id).not.toContain(id)
    }
  })

  it('every way ends on a screen of the app and has its words in all languages', () => {
    const routes = read('router/index.ts')
    for (const [id, t] of Object.entries(TOURS)) {
      expect(routes, id).toContain(`name: '${t.route}'`)
      for (const lang of LANGS) {
        for (const text of [t.label[lang], t.arrived[lang], ...t.steps.map((s) => s.say[lang]), ...(t.mark ?? []).map((m) => m.say[lang])]) expect(text.length, id).toBeGreaterThan(3)
        if (t.pick) expect(t.pick.ask[lang].length).toBeGreaterThan(3)
      }
    }
  })

  it('every button it points at exists on the pages (the anchors are not renamed away)', () => {
    const selectors = Object.values(TOURS).flatMap((t) => [...t.steps.flatMap((s) => s.find), ...(t.mark ?? []).map((m) => m.find), ...(t.pick ? [t.pick.cards, t.pick.title] : [])])
    for (const sel of selectors) {
      if (sel.startsWith('tab:')) continue
      for (const [, attr, value] of sel.matchAll(/\[(data-[a-z-]+)(?:="([^"]+)")?\]/g)) {
        const found = pages.includes(value ? `${attr}="${value}"` : attr!) || (attr === 'data-room' && pages.includes(`'${value}'`))
        expect(found, sel).toBe(true)
      }
      for (const [, cls] of sel.matchAll(/\.([a-z][a-z-]+)/g)) expect(pages.includes(cls!) || (cls!.startsWith('is-') && pages.includes(`'is-' +`)), sel).toBe(true)
    }
  })

  it('has the words of the new windows', () => {
    for (const lang of LANGS) for (const key of ['paintTitle', 'paintFree', 'paintBook', 'guiding', 'here']) expect(UI[lang][key]!.length, key).toBeGreaterThan(3)
  })
})

describe('Lamby at the painting sheet', () => {
  it('names the picture of the book first and offers color ideas for what its words name', () => {
    const lines = paintLines({ title: 'Die Arche auf dem Wasser', text: 'Noah schaut zum Himmel.', reference: '1. Mose 7' }, 'de')
    expect(lines[0]).toBe('Oh, das ist „Die Arche auf dem Wasser“! Die Geschichte steht in 1. Mose 7.')
    expect(lines.join(' ')).toContain('Blautöne')
    expect(lines.join(' ')).toContain('Holz')
    expect(lines.join(' ')).not.toContain('Regenbogen kommt')
  })

  it('on a free sheet it suggests what could be painted', () => {
    expect(paintLines(null, 'de')).toEqual(FREE_IDEAS.de)
    for (const lang of LANGS) {
      expect(FREE_IDEAS[lang].length).toBe(FREE_IDEAS.de.length)
      for (const p of PICTURE_IDEAS) expect(p.idea[lang].length).toBeGreaterThan(10)
      expect(PAINT_UI[lang].hello).toContain('{title}')
    }
  })
})
