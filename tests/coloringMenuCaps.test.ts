import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const menu = readFileSync('src/components/molecules/ColoringMenu.vue', 'utf-8').replace(/\r\n/g, '\n')
const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')

describe('Malen start page: tidy, nothing runs down the page (Anton 3.12.2026)', () => {
  it('has the exhibition and "painted lately" as rows that are swiped sideways, with pictures of the same height', () => {
    expect(menu).toMatch(/\n\.ac-exrow\n[\s\S]{0,400}?overflow-x: auto/)
    expect(menu).toMatch(/\n\.ac-row\n[\s\S]{0,400}?overflow-x: auto/)
    expect(menu.match(/height: var\(--ac-pic-h\)/g)?.length).toBe(2)
    expect(menu).not.toContain('coloring.myFinished')
    expect(menu).not.toContain('coloring.myWorks')
  })
})

describe('Lambi on a page that scrolls inside itself', () => {
  it('is kept on his tile at every scroll frame, not only at the next tick', () => {
    const at = guide.indexOf('function onScroll()')
    expect(at).toBeGreaterThan(0)
    expect(guide.slice(at, at + 500)).toContain('syncPerch()')
  })
})
