/**
 * The thinking of Lambi, the lamb that lives in the app: which answer belongs to a question (in three languages), how the hunger and the full tummy are
 * counted, which tip comes next, where he may walk, and what the app remembers of him.
 */
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { beforeEach, describe, expect, it } from 'vitest'
import LkCompanion from '@/components/atoms/LkCompanion.vue'
import { FAQ, INVITES, MOODS, PAGE_NAMES, REACT, SUGGESTIONS, TIPS, TOURS, UI, INTRO, type LambiLang } from '@/data/lambiTalk'
import useLambi from '@/use/useLambi'
import { FULL_MEALS, FULL_WINDOW_MS, HUNGER_AFTER_MS, answerOf, hungerOf, isFull, lambiMayWalkOn, matchFaq, nextTip, normalize, pickLine, withName } from '@/utils/lambiBrain'

const LANGS: LambiLang[] = ['de', 'en', 'es']

describe('the answers', () => {
  it('finds the topic of a question, also with umlauts, capital letters and marks', () => {
    expect(matchFaq('Wo kann ich malen?', 'de')?.id).toBe('paint')
    expect(matchFaq('WIE BEKOMME ICH STERNE???', 'de')?.id).toBe('stars')
    expect(matchFaq('Was ist ein Abenteuer?', 'de')?.id).toBe('adventure')
    expect(matchFaq('Wer bist du?', 'de')?.id).toBe('who')
    expect(matchFaq('Wo sind die Geschichten?', 'de')?.id).toBe('read')
    expect(matchFaq('Ich bin müde.', 'de')?.id).toBe('night')
    expect(matchFaq('Hast du Hunger?', 'de')?.id).toBe('feed')
    expect(matchFaq('Kann ich Spiele spielen', 'de')?.id).toBe('games')
    expect(matchFaq('Wo ändere ich die Sprache', 'de')?.id).toBe('language')
    expect(matchFaq('Wo kaufe ich Plus?', 'de')?.id).toBe('parents')
  })

  it('understands the suggested questions of every language (each one finds an answer)', () => {
    for (const lang of LANGS) for (const s of SUGGESTIONS[lang]) expect(matchFaq(s, lang), `${lang}: ${s}`).not.toBeNull()
  })

  it('English and Spanish questions work, too', () => {
    expect(matchFaq('Where can I paint?', 'en')?.id).toBe('paint')
    expect(matchFaq('How do I get stars?', 'en')?.id).toBe('stars')
    expect(matchFaq('¿Dónde puedo pintar?', 'es')?.id).toBe('paint')
    expect(matchFaq('Estoy cansado', 'es')?.id).toBe('night')
    expect(matchFaq('¿Quién eres?', 'es')?.id).toBe('who')
  })

  it('a question he does not know gets a friendly sentence, never silence', () => {
    for (const lang of LANGS) {
      expect(matchFaq('qwertz', lang)).toBeNull()
      expect(answerOf(null, lang).length).toBeGreaterThan(20)
    }
    expect(matchFaq('', 'de')).toBeNull()
    expect(matchFaq('?', 'de')).toBeNull()
  })

  it('"hi" is found as a word, not inside another word', () => {
    expect(matchFaq('hi', 'de')?.id).toBe('hello')
    expect(matchFaq('Dein Schiff', 'de')?.id).not.toBe('hello')
  })

  it('every topic has an answer, key words and a way to show in all three languages; every way he shows leads to a screen', () => {
    for (const f of FAQ) {
      for (const lang of LANGS) {
        expect(f.answer[lang].length, `${f.id}/${lang}`).toBeGreaterThan(10)
        expect(f.keys[lang].length, `${f.id}/${lang}`).toBeGreaterThan(0)
      }
      if (f.tour) expect(TOURS[f.tour], f.id).toBeDefined()
    }
    for (const t of Object.values(TOURS)) for (const lang of LANGS) expect(t.label[lang].length).toBeGreaterThan(3)
  })
})

describe('what he says about the languages', () => {
  it('names only the languages the app has: German and English, never Spanish (it is not offered at the moment)', async () => {
    const { SPANISH_ENABLED } = await import('@/utils/languages')
    expect(SPANISH_ENABLED).toBe(false)
    const lang = FAQ.find((f) => f.id === 'language')!
    for (const l of LANGS) expect(lang.answer[l], l).not.toMatch(/spani|spanish|español|espanol/i)
    // and nowhere in his lines: not one claims three languages
    const all = JSON.stringify([INTRO, TIPS, REACT, FAQ.map((f) => f.answer), INVITES.map((i) => i.text)])
    expect(all).not.toMatch(/drei Sprachen|three languages|tres idiomas|Spanisch|Spanish|español/)
  })
})

describe('his texts', () => {
  it('everything he says exists in all three languages, short enough for a bubble', () => {
    for (const lang of LANGS) {
      for (const line of INTRO[lang]) expect(line.length).toBeLessThanOrEqual(120)
      for (const tips of Object.values(TIPS)) for (const t of tips[lang]) expect(t.length, t).toBeLessThanOrEqual(110)
      for (const r of Object.values(REACT)) expect(r[lang].length).toBeGreaterThan(0)
      for (const m of MOODS) expect(m.reply[lang].length).toBeGreaterThan(5)
      expect(Object.keys(UI[lang]).sort()).toEqual(Object.keys(UI.de).sort())
    }
    expect(INTRO.de.length).toBe(INTRO.en.length)
    expect(INTRO.de.length).toBe(INTRO.es.length)
  })

  it('a sad child gets a warm word and an offer of a story, no lecture', () => {
    const sad = MOODS.find((m) => m.id === 'sad')!
    expect(sad.tour).toBe('lesen')
    expect(sad.reply.de).toMatch(/bleibe bei dir/)
  })
})

describe('the name of the child', () => {
  it('stands in the line where the line has a place for it, and the place is left out cleanly without a name', () => {
    expect(withName('Hallo, {name}! Ich bin Lambi.', 'Anna')).toBe('Hallo, Anna! Ich bin Lambi.')
    expect(withName('Hallo, {name}! Ich bin Lambi.', '')).toBe('Hallo! Ich bin Lambi.')
    expect(withName('Hallo, {name}! Ich bin Lambi.', '   ')).toBe('Hallo! Ich bin Lambi.')
    expect(withName('Wie geht es dir heute, {name}?', 'Ben')).toBe('Wie geht es dir heute, Ben?')
    expect(withName('Wie geht es dir heute, {name}?', '')).toBe('Wie geht es dir heute?')
    expect(withName('Kein Platz für einen Namen.', 'Anna')).toBe('Kein Platz für einen Namen.')
  })

  it('every line that has a place for the name reads well with and without a name (in all languages)', () => {
    const all: string[] = []
    for (const lang of LANGS) {
      all.push(...INTRO[lang])
      for (const r of Object.values(REACT)) all.push(...r[lang])
      for (const f of FAQ) all.push(f.answer[lang])
      for (const inv of INVITES) all.push(inv.text[lang])
      for (const t of Object.values(TIPS)) all.push(...t[lang])
    }
    const named = all.filter((l) => l.includes('{name}'))
    expect(named.length).toBeGreaterThanOrEqual(10)
    for (const l of named) {
      // always a comma before the name, so that leaving it out leaves no gap, no double space and no comma before the mark
      expect(l, l).toMatch(/, \{name\}[!?.]/)
      expect(withName(l, ''), l).not.toMatch(/\{|  | [!?.,]|,[!?.]/)
      expect(withName(l, 'Mia'), l).toContain(', Mia')
    }
  })
})

describe('what he suggests and plays', () => {
  it('every suggestion has its words in all three languages and leads somewhere (a place of the app, or a game)', () => {
    expect(INVITES.length).toBeGreaterThanOrEqual(4)
    for (const inv of INVITES) {
      for (const lang of LANGS) expect(inv.text[lang].length, `${inv.id}/${lang}`).toBeGreaterThan(8)
      if ('tour' in inv.act) expect(TOURS[inv.act.tour]).toBeDefined()
      else if ('game' in inv.act) expect(['tag', 'hide', 'treasure']).toContain(inv.act.game)
      else expect(inv.act.paint).toBe(true)
    }
  })

  it('the games and the walking in have their lines (tag, hide and seek, hints, "here I am")', () => {
    for (const k of ['arrive', 'tagStart', 'tagCatch', 'tagDone', 'tagStop', 'hideStart', 'hideFound', 'hideStop', 'hintBelow', 'hintAbove', 'hintNear']) {
      for (const lang of LANGS) expect(REACT[k]![lang].length, `${k}/${lang}`).toBeGreaterThan(0)
    }
    for (const lang of LANGS) {
      for (const k of ['play', 'tag', 'hide', 'stop', 'hint', 'giveUp', 'yes', 'later', 'another', 'caught', 'seek']) expect(UI[lang][k], `${lang}/${k}`).toBeTruthy()
      expect(UI[lang].caught).toContain('{n}')
    }
  })
})

describe('picking up and the games across the app', () => {
  it('he says at the start that he has to be caught three times, and counts down with each catch', () => {
    expect(REACT.tagStart!.de[0]).toContain('Dreimal')
    expect(REACT.tagStart!.en[0]).toContain('three times')
    for (const lang of LANGS) {
      for (const line of REACT.tagLeft![lang]) expect(line, lang).toContain('{n}')
      for (const line of REACT.tagAgain![lang]) expect(line, lang).toContain('{n}')
    }
  })

  it('he has words for being picked up, being put down, and for the screen where he hides', () => {
    for (const k of ['grab', 'drop', 'hideOnPage']) {
      for (const lang of LANGS) expect(REACT[k]![lang].length, `${k}/${lang}`).toBeGreaterThan(0)
    }
    for (const lang of LANGS) {
      for (const line of REACT.hideOnPage![lang]) expect(line, lang).toContain('{page}')
      expect(UI[lang].seekAway, lang).toBeTruthy()
    }
  })

  it('he hides only on screens where he walks, and each has its name in three languages', () => {
    for (const [route, names] of Object.entries(PAGE_NAMES)) {
      expect(lambiMayWalkOn(route, true), route).toBe(true)
      for (const lang of LANGS) expect(names[lang].length, `${route}/${lang}`).toBeGreaterThan(1)
    }
  })
})

describe('hunger and the full tummy', () => {
  it('he is hungry after three hours without food, and half hungry when he has never eaten', () => {
    const now = 100 * 3600 * 1000
    expect(hungerOf(0, now)).toBe(0.6)
    expect(hungerOf(now, now)).toBe(0)
    expect(hungerOf(now - HUNGER_AFTER_MS, now)).toBe(1)
    expect(hungerOf(now - HUNGER_AFTER_MS * 5, now)).toBe(1)
  })

  it('three meals within a quarter of an hour fill him up, and it passes', () => {
    const now = 100 * 60 * 1000
    const meals = [now - 60000, now - 30000, now - 1000]
    expect(meals.length).toBe(FULL_MEALS)
    expect(isFull(meals, now)).toBe(true)
    expect(isFull(meals.slice(1), now)).toBe(false)
    expect(isFull(meals, now + FULL_WINDOW_MS)).toBe(false)
  })
})

describe('tips and lines', () => {
  it('a tip is not told again before all the others', () => {
    const told = new Set<string>()
    const first = new Set<string>()
    const total = [...TIPS['app-main']!.de, ...TIPS.any!.de].length
    for (let i = 0; i < total; i++) first.add(nextTip('app-main', 'de', told))
    expect(first.size).toBe(total)
    // everything has been told: the next round begins afresh
    expect(nextTip('app-main', 'de', told)).toBeTruthy()
  })

  it('a screen without tips of its own gets the general ones', () => {
    expect(TIPS.any!.de).toContain(nextTip('app-unknown', 'de', new Set()))
  })

  it('never the same line twice in a row', () => {
    let last = ''
    for (let i = 0; i < 100; i++) {
      const l = pickLine(['a', 'b', 'c'], last)
      expect(l).not.toBe(last)
      last = l
    }
    expect(pickLine([], 'x')).toBe('')
  })

  it('normalizes umlauts and accents so that key words match', () => {
    expect(normalize('Füttern Äpfel Öl ß')).toBe(' fuettern aepfel oel ss ')
    expect(normalize('¿Cómo estás, niño?')).toBe(' como estas nino ')
  })
})

describe('where he walks', () => {
  it('on the start, the reading, the adventures and the painting menu; not in games, questions, the reader, the painting sheet or the payments', () => {
    for (const n of ['app-main', 'app-read', 'app-adventure', 'app-adventure-map', 'app-profile', 'app-collection', 'app-gameroom']) expect(lambiMayWalkOn(n, false), n).toBe(true)
    for (const n of ['app-adventure-stage', 'app-reader', 'app-big-game', 'app-family-quiz', 'app-welcome', 'app-plus', 'app-parents', 'app-legal', 'app-book-read']) expect(lambiMayWalkOn(n, true), n).toBe(false)
    expect(lambiMayWalkOn('app-coloring', true)).toBe(true)
    expect(lambiMayWalkOn('app-coloring', false)).toBe(false)
    expect(lambiMayWalkOn(undefined, true)).toBe(false)
  })
})

describe('what the app remembers of him', () => {
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('he is on at the start, can be turned off by the parents, and stays off', () => {
    const l = useLambi()
    expect(l.enabled.value).toBe(true)
    l.setEnabled(false)
    expect(l.enabled.value).toBe(false)
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).enabled).toBe(false)
  })

  it('feeding counts, and the fourth meal in a quarter of an hour is refused (he is full)', () => {
    const l = useLambi()
    const t = Date.now()
    expect(l.feed(t)).toBe(true)
    expect(l.feed(t + 1000)).toBe(true)
    expect(l.feed(t + 2000)).toBe(true)
    expect(l.isFull(t + 3000)).toBe(true)
    expect(l.feed(t + 3000)).toBe(false)
    expect(l.hunger(t + 3000)).toBeLessThan(0.01)
    // after the quarter of an hour he eats again
    expect(l.feed(t + FULL_WINDOW_MS + 5000)).toBe(true)
  })

  it('he remembers that he has introduced himself, and the place where he was told to stay', () => {
    const l = useLambi()
    expect(l.introduced.value).toBe(false)
    expect(l.pinned.value).toBeNull()
    l.markIntroduced()
    l.pin(0.7, 0.25)
    expect(l.introduced.value).toBe(true)
    expect(l.pinned.value).toEqual({ fx: 0.7, fy: 0.25 })
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).pinned).toEqual({ fx: 0.7, fy: 0.25 })
    l.unpin()
    expect(l.pinned.value).toBeNull()
  })
})

describe('the lamb of a page makes room for the one Lambi', () => {
  const i18n = createI18n({ legacy: false, locale: 'de', messages: { de: {} } })
  beforeEach(() => {
    localStorage.clear()
    useLambi().reset()
  })

  it('on a screen where he lives, the page keeps an empty place (and tells it to him); elsewhere the picture stays', async () => {
    const l = useLambi()
    const away = mount(LkCompanion, { props: { pose: 'sitzen' }, global: { plugins: [i18n] }, attachTo: document.body })
    expect(away.find('img').exists()).toBe(true)
    expect(l.spots.size).toBe(0)
    away.unmount()

    l.setWalkScreen(true)
    const here = mount(LkCompanion, { props: { pose: 'sitzen' }, global: { plugins: [i18n] }, attachTo: document.body })
    await here.vm.$nextTick()
    await here.vm.$nextTick()
    expect(here.find('img').exists()).toBe(false)
    expect(here.find('.lambi-spot').exists()).toBe(true)
    expect(l.spots.size).toBe(1)
    here.unmount()
    expect(l.spots.size).toBe(0)
  })

  it('the lamb in the window of the parents (still) always keeps his picture; switched off, every page has its own lamb again', async () => {
    const l = useLambi()
    l.setWalkScreen(true)
    const still = mount(LkCompanion, { props: { pose: 'blick', still: true }, global: { plugins: [i18n] } })
    expect(still.find('img').exists()).toBe(true)
    still.unmount()
    l.setEnabled(false)
    const off = mount(LkCompanion, { props: { pose: 'blick' }, global: { plugins: [i18n] } })
    expect(off.find('img').exists()).toBe(true)
    off.unmount()
  })
})
