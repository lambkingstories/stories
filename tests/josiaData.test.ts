/**
 * The data of "Josia: Das Buch im Haus des HERRN" (`josia.ts`, `en/josia.en.ts`, `josiaPath.ts`), adventure id `josia` (2 Kings 22 and 23, 2 Chronicles 34 and 35, a selection told for children):
 * the stories and questions follow the rules of the adventures (texts of the draft `D:/Claude/Abenteuer-Josia/ENTWURF_Josia.md`, Luther 1912 told for children; Anton decided on 1.12.2026 that stage 5 names the
 * evil that will come over the city (variant b) and that the end of Josiah at Megiddo is left out), three new and one known game with playable data (every `*Problems` check is empty), the question rule
 * (two after a game, three in the four stages without one, six in the exam), the map has eight stations and the exam, and the English file has the same shape. What is left out on purpose is checked too:
 * no blood, no dead, no weapon, no Megiddo.
 *
 * The pictures: while they are still being painted the test does not ask for the picture files (and the data write the folders in the PLACEHOLDER way, see `bauen_josia.py`); it asks for them as soon as
 * the pictures are built in (the last picture of the list, `spiele/josia/festtafel/lampe-an.webp`, lies in `public/`). The map pieces are asked for as soon as the panorama is in. Recordings and music only when they exist.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { josia } from '@/data/adventures/josia'
import { JOSIA_PATH } from '@/data/adventures/josiaPath'
import { englishTextsOf } from '@/data/adventures/localize'
import { setAdventureLanguage } from '@/use/adventureLanguage'
import { journeyFiles, notPaintedYet } from '@/utils/journeyFiles'
import { feastSolve, feastTableProblems, moneyOutProblems, moneyWaves, wallBlindWays, wallSolutions, wallworkProblems } from '@/utils/josiaNeu'
import type { FeastTableGame, MoneyOutGame, WallworkGame } from '@/utils/josiaNeu'
import type { VerseGame } from '@/types/adventure'
import { JOSIA_WORDS } from './josiaNeuI18n'

afterEach(() => setAdventureLanguage('de'))
const stage = (n: number) => josia.stages[n - 1]!
type NewTask = { wallwork?: WallworkGame; moneyOut?: MoneyOutGame; feastTable?: FeastTableGame; verse?: VerseGame }
const task = (n: number) => stage(n).task as unknown as NewTask
/** Words that no German text, question or answer may use: nothing gruesome; what the plan leaves out of the story (the end at Megiddo, the dead, weapons). */
const FORBIDDEN = /\b(Teufel|Hölle|Leiche|Leichen|Blut|blutig|Kreuz|Schwert|Schwerter|Messer|Waffen|Speer|Pfeil|Pfeile|Heiligenschein|Tote|Toten|erschlagen|erschlug|schlug|Megiddo|Pharao|Totenzahl)\b/i
const PICTURES_IN = existsSync('public/images/abenteuer/spiele/josia/festtafel/lampe-an.webp')
const PANORAMA_IN = existsSync('public/images/abenteuer/josia/karte-pano-v1-1.webp')
const LUTHER_2KOEN_23_2 = 'Und man las vor ihren Ohren alle Worte aus dem Buch des Bundes, das im Hause des HERRN gefunden war.'

describe('Josia: stories and questions', () => {
  it('eight stages with 3 to 4 paragraphs (at most 62 words each) of 70 to 150 words in all and the Bible passage under every one', () => {
    expect(josia.id).toBe('josia')
    expect(josia.title).toBe('Josia: Das Buch im Haus des HERRN')
    expect(josia.stages.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const s of josia.stages) {
      expect(s.text.length, `paragraphs ${s.id}`).toBeGreaterThanOrEqual(3)
      expect(s.text.length, `paragraphs ${s.id}`).toBeLessThanOrEqual(4)
      for (const p of s.text) expect(p.split(/\s+/).length, `a paragraph of stage ${s.id}`).toBeLessThanOrEqual(62)
      const text = s.text.join(' ')
      const words = text.split(/\s+/).length
      expect(words, `words ${s.id}`).toBeGreaterThanOrEqual(70)
      expect(words, `words ${s.id}`).toBeLessThanOrEqual(150)
      expect(text, `stage ${s.id}`).not.toMatch(FORBIDDEN)
      expect(s.image, `stage ${s.id}`).toMatch(new RegExp(`^images/abenteuer/josia/etappe-bild-${String(s.id).padStart(2, '0')}(-b|-n|-m|-v\\d)?\\.webp$`))
    }
    expect(josia.stages.map((s) => s.title)).toEqual([
      'Ein Kind wird König', 'Das Haus des HERRN wird ausgebessert', 'Das Buch im Haus des HERRN', 'Der König zerreißt seine Kleider', 'Hulda, die Prophetin', 'Alle hören das Buch',
      'Das Haus wird aufgeräumt', 'Das große Passahfest'
    ])
    expect(josia.stages.map((s) => s.ref)).toEqual([
      '2. Könige 22,1–2; 2. Chronik 34,3', '2. Könige 22,3–7; 2. Chronik 34,12', '2. Könige 22,8–10; 2. Chronik 34,14', '2. Könige 22,11–13', '2. Könige 22,14–20', '2. Könige 23,1–3',
      '2. Könige 23,4.12; 2. Chronik 34,5', '2. Könige 23,21–23.25; 2. Chronik 35,2.15.17'
    ])
  })

  it('what the plan keeps and leaves out (1.12.2026): the king tears his clothes in stage 4; Hulda names the evil in stage 5 (variant b); the end of Josiah is left out; the book is found in stage 3 by Hilkiah', () => {
    const t = (n: number) => stage(n).text.join(' ')
    expect(t(1)).toContain('Josia ist acht Jahre alt, als er König wird.')
    expect(t(3)).toContain('findet der Hohepriester Hilkia das Buch des Gesetzes des HERRN')
    expect(t(4)).toContain('zerreißt er seine Kleider')
    expect(t(5)).toContain('Ich will Unglück über diese Stätte und ihre Einwohner bringen.')
    expect(t(5)).toContain('anderen Göttern Weihrauch verbrannt')
    expect(t(6)).toContain('Der König liest vor ihren Ohren alle Worte aus dem Buch des Bundes')
    expect(t(6)).toContain('Klein und Groß')
    expect(t(8)).toContain('Haltet dem HERRN, eurem Gott, Passah')
    expect(josia.stages.filter((s) => /Megiddo|Pharao|Necho|gestorben|begraben/.test(s.text.join(' '))).map((s) => s.id)).toEqual([])
    expect(josia.stages.filter((s) => /Engel/.test(s.text.join(' '))).map((s) => s.id)).toEqual([])
  })

  it('no question or answer uses a forbidden word; two questions after a game (stages 2, 3, 6, 8), three in the four stages without one, three answers each, the right one first; the exam has six', () => {
    for (const s of josia.stages) for (const q of s.questions) expect(`${q.q} ${q.options.join(' ')}`, `stage ${s.id}`).not.toMatch(FORBIDDEN)
    for (const q of josia.exam) expect(`${q.q} ${q.options.join(' ')}`).not.toMatch(FORBIDDEN)
    for (const s of josia.stages) expect(s.questions, `stage ${s.id}`).toHaveLength(s.task?.kind === 'quiz' ? 3 : 2)
    for (const n of [1, 4, 5, 7]) expect(stage(n).task.kind).toBe('quiz')
    for (const q of [...josia.stages.flatMap((s) => s.questions), ...josia.exam]) {
      expect(q.options, q.q).toHaveLength(3)
      expect(q.answer, q.q).toBe(0)
      expect(new Set(q.options).size, q.q).toBe(3)
      expect(q.q.trim().endsWith('?'), q.q).toBe(true)
      expect(q.q.split(/\s+/).length, q.q).toBeLessThanOrEqual(16)
    }
    expect(josia.stages.flatMap((s) => s.questions)).toHaveLength(20)
    expect(josia.exam).toHaveLength(6)
    const asked = josia.stages.flatMap((s) => s.questions.map((q) => `${q.q} ${q.options[0]}`))
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('the right answer of a stage question is in the text of the stage (questions only about what is told)', () => {
    const STOP = new Set(['der', 'die', 'das', 'und', 'ist', 'sind', 'ein', 'eine', 'einen', 'nicht', 'in', 'im', 'am', 'zu', 'auf', 'mit', 'von', 'vor', 'sie', 'seinem', 'seinen', 'seiner', 'ihm', 'ihr', 'dem', 'den', 'sich', 'für', 'dass', 'aus', 'wie', 'nach', 'bei', 'ihn', 'er', 'es', 'wer', 'wo', 'was', 'wann', 'seine', 'noch', 'soll', 'hat', 'unser', 'einmal', 'um', 'sollen', 'wenn', 'sagt', 'viele', 'viel'])
    for (const s of josia.stages) {
      const text = s.text.join(' ').toLowerCase()
      for (const q of s.questions) {
        const words = q.options[0]!.toLowerCase().replace(/[.,!?„“]/g, '').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w))
        const hit = words.length === 0 || words.some((w) => text.includes(w.slice(0, 5)))
        expect(hit, `stage ${s.id}: "${q.q}" -> "${q.options[0]}"`).toBe(true)
      }
    }
  })

  it('the exam asks about the stages 1, 3, 4, 5, 6 and 8 (one question each, as in the draft)', () => {
    expect(josia.exam.map((q) => q.options[0])).toEqual([
      'acht Jahre', 'der Hohepriester Hilkia', 'Er zerreißt seine Kleider.', 'zu der Prophetin Hulda', 'das ganze Volk, Klein und Groß', 'Haltet dem HERRN Passah.'
    ])
  })
})

describe('Josia: the games', () => {
  it('the order of the games: one known (lueckenvers, stage 6), three new (mauerwerk, herausnehmen, festtafel), the stages 1, 4, 5, 7 only questions; the known game has no game next to it; the two stages with a game in a row (2, 3) are both new', () => {
    const kinds = josia.stages.map((s) => s.task.kind as string)
    expect(kinds).toEqual(['quiz', 'mauerwerk', 'herausnehmen', 'quiz', 'quiz', 'lueckenvers', 'quiz', 'festtafel'])
    for (let i = 1; i < kinds.length; i++) if (kinds[i] !== 'quiz') expect(kinds[i], `same game in a row at ${i + 1}`).not.toBe(kinds[i - 1])
    expect(kinds[4]).toBe('quiz')
    expect(kinds[6]).toBe('quiz')
    expect(new Set(kinds.filter((k) => k !== 'quiz')).size).toBe(4)
    expect(stage(4).task.hint).toBe('Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.')
    for (const n of [1, 5, 7]) expect(stage(n).task.hint).toBe('Höre gut zu und beantworte die Fragen.')
    expect(stage(2).task.hint).toBe('Die Wand hat eine Lücke. Lege die Mauerstücke hinein. Keine Fuge darf genau über einer anderen Fuge liegen.')
    expect(stage(3).task.hint).toBe('Das Geld wird herausgenommen. Tippe ein Säckchen an. Es geht dorthin hinaus, wohin seine Schlaufe zeigt, wenn nichts im Weg liegt.')
    expect(stage(6).task.hint).toBe('Setze das fehlende Wort in den Vers.')
    expect(stage(8).task.hint).toBe('Das Fest wird gedeckt. Stelle auf jeden Platz eine Sorte. In jeder Zeile und in jeder Spalte darf jede Sorte nur einmal stehen.')
  })

  it('the new games can be played: the checks of their logic find nothing', () => {
    expect(wallworkProblems(task(2).wallwork!)).toEqual([])
    expect(moneyOutProblems(task(3).moneyOut!)).toEqual([])
    expect(feastTableProblems(task(8).feastTable!)).toEqual([])
  })

  it('2 layer by layer: one way in each round (wall 6 and 8 wide), three wrong turns in round 2; the words of the game name no stone, no wood, no Shaphan, no money; the questions do not ask for the pieces', () => {
    const g = task(2).wallwork!
    expect(g.rounds.map((r) => r.width)).toEqual([6, 8])
    expect(g.rounds.map((r) => wallSolutions(r).length)).toEqual([1, 1])
    expect(g.rounds.map((r) => wallBlindWays(r))).toEqual([0, 3])
    expect(g.backgrounds).toEqual(['images/abenteuer/spiele/josia/mauerwerk/wand-1-v2.webp', 'images/abenteuer/spiele/josia/mauerwerk/wand-2.webp'])
    for (const [k, v] of Object.entries(JOSIA_WORDS.de)) if (k.startsWith('wallLay') && !k.endsWith('Done')) expect(v, k).not.toMatch(/Stein|Holz|Saphan|Geld|Rechnung/)
    expect(JSON.stringify(g)).not.toMatch(/Stein|Holz|Saphan|Geld|Rechnung/)
    expect(stage(2).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Mauerstück|Fuge|Lücke|Wand/)
  })

  it('3 take the money out: eleven and sixteen things (two flat baskets), four and five waves, the roll covered at the start; the words name no book, no Hilkiah, no Shaphan, no law; the questions do not ask for the chest', () => {
    const g = task(3).moneyOut!
    expect(g.rounds.map((r) => r.items.length)).toEqual([11, 16])
    expect(g.rounds.map((r) => moneyWaves(r).map((w) => w.length))).toEqual([[3, 3, 3, 2], [3, 3, 5, 4, 1]])
    expect(g.rounds[1]!.items.filter((i) => i.kind === 'basket')).toHaveLength(2)
    expect(g.background).toBe('images/abenteuer/spiele/josia/herausnehmen/kammer.webp')
    for (const [k, v] of Object.entries(JOSIA_WORDS.de)) if (k.startsWith('chestOut') && !k.endsWith('Done')) expect(v, k).not.toMatch(/Buch|Hilkia|Saphan|gefunden|Gesetz/)
    expect(JSON.stringify(g)).not.toMatch(/Buch|Hilkia|Saphan|gefunden|Gesetz|Mose/)
    expect(stage(3).questions.map((q) => q.q).join(' ')).not.toMatch(/Truhe|Säckchen|Schlaufe|herausnehmen/)
  })

  it('6 missing word (the memory verse, 2 Kings 23,2): the verse is word for word Luther 1912; its words stand in the story; the questions of the stage do not ask for them', () => {
    const v = task(6).verse!
    const text = stage(6).text.join(' ')
    expect(v.rounds.map((r) => r.answers.length)).toEqual([1, 2])
    for (const r of v.rounds) {
      let s = r.parts[0]!
      r.answers.forEach((a, k) => (s += r.words[a]! + r.parts[k + 1]!))
      expect(s).toBe(LUTHER_2KOEN_23_2)
      for (const a of r.answers) expect(text).toContain(r.words[a]!.slice(0, 5))
    }
    expect(v.background).toBe('images/abenteuer/spiele/josia/hintergrund/vers-hintergrund.webp')
    expect(stage(6).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Buch|Brief|Lied|Worte|gefunden|Lieder|verloren/)
  })

  it('8 the feast table: a table of 3 x 3 and 4 x 4 places, three and six fixed places, exactly one solution each; the words name no Passover, no year, no wall, no silver, no priest', () => {
    const g = task(8).feastTable!
    expect(g.rounds.map((r) => r.size)).toEqual([3, 4])
    expect(g.rounds.map((r) => r.givens.flat().filter((v) => v > 0).length)).toEqual([3, 6])
    expect(g.rounds.map((r) => feastSolve(r).length)).toEqual([1, 1])
    expect(g.foods.map((f) => f.label)).toEqual(['Fladenbrot', 'Oliven', 'Krug', 'Kräuter'])
    expect(g.background).toBe('images/abenteuer/spiele/josia/festtafel/hof.webp')
    for (const [k, v] of Object.entries(JOSIA_WORDS.de)) if (k.startsWith('feastSet') && !k.endsWith('Done')) expect(v, k).not.toMatch(/Passah|Jahr|Mauer|Silber|Priester|Lamm|Feuer|Altar/)
    expect(JSON.stringify(g)).not.toMatch(/Passah|Jahr|Mauer|Silber|Priester|Lamm|Feuer|Altar|Fleisch|Wein/)
    expect(stage(8).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Platz|Sorte|Fladenbrot|Oliven|Krug|Kräuter|Tisch/)
  })

  it('the verses at the end of the three new games are the ones of SPIELE.md: 2 Chronicles 34,12, 2 Kings 22,8 and 2 Chronicles 35,2 (Luther 1912)', () => {
    expect(JOSIA_WORDS.de.wallLayDone).toBe('Und die Männer arbeiteten am Werk treulich.')
    expect(JOSIA_WORDS.de.chestOutDone).toBe('Ich habe das Gesetzbuch gefunden im Hause des HERRN.')
    expect(JOSIA_WORDS.de.feastSetDone).toBe('Und er bestellte die Priester zu ihrem Dienst und stärkte sie zu ihrem Amt im Hause des HERRN.')
    expect(JOSIA_WORDS.en.wallLayDone).toBe('And the men did the work faithfully.')
    expect(JOSIA_WORDS.es.feastSetDone).toBe('Y puso á los sacerdotes en sus empleos, y confirmólos en el ministerio de la casa de Jehová.')
    // no verse is the answer of a question of its stage
    expect(stage(2).questions.map((q) => q.options[0]).join(' ')).not.toContain('treulich')
    expect(stage(3).questions.map((q) => q.options[0]).join(' ')).not.toContain('Gesetzbuch')
  })

  it('the stage pictures: variant a (newer versions carry an ending, a new name for the cache of the phones); the medal, the gift and the map pieces lie in the folder of the adventure', () => {
    expect(josia.stages.every((s) => /^images\/abenteuer\/josia\/etappe-bild-\d\d(-v\d+|-n|-m|-b)?\.webp$/.test(s.image!))).toBe(true)
    expect(josia.gift.title).toBe('Das Buch im Haus des HERRN')
    expect(josia.gift.image).toMatch(/^images\/abenteuer\/josia\/geschenk(-[a-z0-9]+)*\.webp$/)
    expect(josia.map.images.map((f) => f.replace(/-v\d-/, '-vN-'))).toEqual([1, 2, 3].map((n) => `images/abenteuer/josia/karte-pano-vN-${n}.webp`))
    expect(josia.medal).toMatch(/^images\/abenteuer\/(josia\/medaille-v\d+|ui\/medaille-josef)\.webp$/)
  })
})

describe('Josia: map, files, English', () => {
  it('eight stations from left to right, not too low, at least 450 pixels apart, and the exam at the end; the way has a stretch to every medal', () => {
    const m = josia.map
    const W = m.widthPx
    const H = Math.round(W / m.aspect)
    expect(m.stages).toHaveLength(8)
    const all = [...m.stages, m.exam]
    const xs = all.map((s) => s.x)
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    for (const s of all) {
      expect(s.y * H, 'station not lower than 80 %').toBeLessThanOrEqual(H * 0.8)
      expect(s.d).toBeCloseTo(336 / W, 3)
    }
    for (let i = 1; i < all.length; i++) expect(Math.hypot((all[i]!.x - all[i - 1]!.x) * W, (all[i]!.y - all[i - 1]!.y) * H), `station ${i} to ${i + 1}`).toBeGreaterThanOrEqual(450)
    expect(JOSIA_PATH).toHaveLength(8)
    for (const seg of JOSIA_PATH) expect(seg.length).toBeGreaterThanOrEqual(10)
    for (const seg of JOSIA_PATH) for (const [, y] of seg) expect(y * H, 'no bead in the lowest fifth').toBeLessThanOrEqual(H * 0.8)
    expect(m.path).toBe(JOSIA_PATH)
    if (PANORAMA_IN) for (const f of m.images) expect(existsSync(`public/${f}`), f).toBe(true)
  })

  it('the way and the medal are placeholders only as long as their pictures are missing (the files say so)', () => {
    const path = readFileSync('src/data/adventures/josiaPath.ts', 'utf8')
    if (PANORAMA_IN) expect(path, 'the real way of the panorama must replace the transition way').not.toMatch(/PLATZHALTER|UEBERGANG/)
    const data = readFileSync('src/data/adventures/josia.ts', 'utf8')
    if (existsSync(`public/${josia.medal}`) && josia.medal.includes('/josia/')) expect(data).not.toMatch(/PLATZHALTER: die Josef-Medaille/)
    else expect(data).toMatch(/medal: 'images\/abenteuer\/ui\/medaille-josef\.webp', \/\/ PLATZHALTER/)
    if (PICTURES_IN) expect(data).toMatch(/const G = 'images\/abenteuer\/spiele\/josia\/'/)
  })

  it('the download size is entered; music of its own only when its files are in; recordings only when their files are in', () => {
    expect(josia.downloadMb).toBeGreaterThan(0)
    for (const f of josia.music ?? []) expect(existsSync(`public/${f}`), f).toBe(true)
    for (const s of josia.stages) if (s.music) expect(josia.music).toContain(s.music)
    for (const s of josia.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/josia/geschichte-${String(s.id).padStart(2, '0')}-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
    setAdventureLanguage('en')
    for (const s of josia.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/josia/geschichte-${String(s.id).padStart(2, '0')}-en-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
  })

  it('every picture of the adventure exists in `public/` (asked for as soon as the pictures are built in)', () => {
    const files = journeyFiles(josia).filter((f) => !notPaintedYet(f) && (PANORAMA_IN || !f.includes('karte-pano')))
    const wanted = files.filter((f) => PICTURES_IN || /^audio\//.test(f))
    expect(wanted.filter((f) => !existsSync(`public/${f}`))).toEqual([])
    if (PICTURES_IN) {
      expect(files.some((f) => f.startsWith('images/abenteuer/josia/etappe-bild-01'))).toBe(true)
      for (const d of ['mauerwerk', 'herausnehmen', 'festtafel', 'hintergrund', 'lueckenvers']) expect(files.some((f) => f.startsWith(`images/abenteuer/spiele/josia/${d}/`)), d).toBe(true)
    }
  })

  it('no file is too big (the map pieces up to 2.4 MB, everything else under 620 KB)', () => {
    for (const f of journeyFiles(josia)) {
      if (!existsSync(`public/${f}`)) continue
      expect(statSync(`public/${f}`).size, f).toBeLessThan(f.includes('karte-pano') ? 2_400_000 : 620_000)
    }
  })

  it('the English file has the same shape: the same number of stages, paragraphs, questions and answers; the game words are English', () => {
    const en = englishTextsOf(josia) as { stages: { text: string[]; questions: { options: string[] }[] }[]; exam: { options: string[] }[]; title: string }
    expect(en.title).toBe('Josiah: The Book in the House of the LORD')
    expect(en.stages).toHaveLength(8)
    en.stages.forEach((e, i) => {
      expect(e.text.length, `paragraphs ${i + 1}`).toBe(stage(i + 1).text.length)
      expect(e.questions.length, `questions ${i + 1}`).toBe(stage(i + 1).questions.length)
      e.questions.forEach((q, k) => expect(q.options.length).toBe(stage(i + 1).questions[k]!.options.length))
    })
    expect(en.exam).toHaveLength(6)
    setAdventureLanguage('en')
    expect(stage(1).title).toBe('A Child Becomes King')
    expect(josia.gift.title).toBe('The Book in the House of the LORD')
    expect(task(2).wallwork!.rounds[1]!.hint).toBe('Four pieces. Now there are joints above and below.')
    expect(task(3).moneyOut!.rounds[0]!.hint).toBe('Eleven little bags lie in the chest.')
    expect(task(6).verse!.rounds[0]!.words[0]).toBe('book')
    expect(task(6).verse!.rounds[1]!.parts[0]).toBe('And he read in their ears all the ')
    expect(task(8).feastTable!.foods.map((f) => f.label)).toEqual(['flat bread', 'olives', 'jug', 'herbs'])
    expect(task(8).feastTable!.rounds[1]!.hint).toBe('Four kinds: the herbs as well.')
    expect(stage(4).task.hint).toBe('This stage is serious. Listen well and answer the questions.')
    expect(stage(2).task.hint).toBe('The wall has a gap. Lay the pieces into it. No joint may lie exactly above another joint.')
    setAdventureLanguage('de')
    expect(task(8).feastTable!.foods[0]!.label).toBe('Fladenbrot')
  })

  it('the English texts stay quiet: no blood, no sword, no corpse, no weapon, no Megiddo', () => {
    const en = englishTextsOf(josia) as { stages: { text: string[] }[] }
    en.stages.forEach((e, i) => {
      expect(e.text.join(' '), `stage ${i + 1}`).not.toMatch(/\b(blood|bloody|hell|devil|sword|swords|corpse|corpses|knife|murder\w*|slew|smote|dead|weapons?|arrows?|spears?|Megiddo|Pharaoh)\b/i)
    })
  })
})
