import { afterEach, describe, expect, it } from 'vitest'
import { mayStartSwipe, neighbourTab, swipeDirection, TAB_ORDER } from '@/use/useSwipeTabs'

afterEach(() => (document.body.innerHTML = ''))

const at = (html: string, selector = '#t') => {
  document.body.innerHTML = html
  return document.querySelector(selector)!
}

describe('a swipe between the main pages', () => {
  it('counts only a quick, mostly level stroke', () => {
    expect(swipeDirection(-120, 10, 200)).toBe('next')
    expect(swipeDirection(120, -10, 200)).toBe('prev')
    expect(swipeDirection(-40, 0, 200)).toBeNull()
    expect(swipeDirection(-120, 90, 200)).toBeNull()
    expect(swipeDirection(-120, 0, 1500)).toBeNull()
  })

  it('goes along the tab bar and stops at both ends', () => {
    // ("Me" is not in the bar any more, Anton 8.12.2026: the picture of the child at the top right leads there)
    expect(TAB_ORDER).toEqual(['home', 'series', 'abenteuer', 'malen', 'spielen'])
    expect(neighbourTab('app-main', 'next')).toBe('series')
    expect(neighbourTab('app-adventure', 'prev')).toBe('series')
    expect(neighbourTab('app-coloring', 'next')).toBe('spielen')
    expect(neighbourTab('app-gameroom', 'next')).toBeNull()
    expect(neighbourTab('app-gameroom', 'prev')).toBe('malen')
    expect(neighbourTab('app-main', 'prev')).toBeNull()
    expect(neighbourTab('app-profile', 'prev')).toBeNull()
    expect(neighbourTab('app-profile', 'next')).toBeNull()
  })

  it('does nothing on the pages behind a main page', () => {
    for (const name of ['app-library', 'app-library-book', 'app-buy-books', 'app-adventure-map', 'app-adventure-stage', 'app-reader', 'app-games-adventure']) {
      expect(neighbourTab(name, 'next')).toBeNull()
      expect(neighbourTab(name, 'prev')).toBeNull()
    }
  })

  it('starts on the plain page, not at the edge of the screen', () => {
    const el = at('<div><p id="t">Hallo</p></div>')
    expect(mayStartSwipe(el, 180, 390)).toBe(true)
    expect(mayStartSwipe(el, 8, 390)).toBe(false)
    expect(mayStartSwipe(el, 385, 390)).toBe(false)
  })

  it('leaves the finger to windows, sliders, the painting, the tab bar and Lamby', () => {
    for (const html of [
      '<div role="dialog"><p id="t">x</p></div>',
      '<input id="t" type="range">',
      '<canvas id="t"></canvas>',
      '<nav class="z-bottom-nav"><button id="t">x</button></nav>',
      '<div class="lg"><img id="t"></div>',
      '<div class="lc"><button id="t">x</button></div>',
      '<div style="position: fixed"><p id="t">x</p></div>'
    ]) {
      expect(mayStartSwipe(at(html), 180, 390), html).toBe(false)
    }
  })

  it('swipes over the big tiles of a page, which are a nav too', () => {
    expect(mayStartSwipe(at('<nav class="doors"><button id="t">x</button></nav>'), 180, 390)).toBe(true)
  })

  it('swipes on the painting page although it is a layer of its own', () => {
    expect(mayStartSwipe(at('<div style="position: fixed" data-swipe-page><p id="t">x</p></div>'), 180, 390)).toBe(true)
  })

  it('leaves a row that is swiped sideways alone, but not a row that fits', () => {
    const el = at('<div id="row" style="overflow-x: auto"><p id="t">x</p></div>')
    const row = document.getElementById('row')!
    Object.defineProperty(row, 'clientWidth', { value: 300, configurable: true })
    Object.defineProperty(row, 'scrollWidth', { value: 900, configurable: true })
    expect(mayStartSwipe(el, 180, 390)).toBe(false)
    Object.defineProperty(row, 'scrollWidth', { value: 300, configurable: true })
    expect(mayStartSwipe(el, 180, 390)).toBe(true)
  })
})
