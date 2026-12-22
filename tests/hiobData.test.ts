/**
 * The data of "Hiob: Mein Auge hat dich gesehen" (`hiob.ts`, `en/hiob.en.ts`, `hiobPath.ts`), adventure id `hiob` (Job 1, 2, 19, 23, 38 to 42, a selection told for children):
 * the stories and questions follow the rules of the adventures (texts of the draft `D:/Claude/Abenteuer-Hiob/ENTWURF_Hiob.md`, Luther 1912 told for children; Anton decided on 20.12.2026, "erstell erst Hiob",
 * with the recommended answers: version a (the scene in heaven with the Satan is told in stage 2, never painted), the death of the children stays as one calm sentence, Job 42,6 and 23,10b are left out),
 * two new and one known game with playable data (every `*Problems` check is empty), the question rule (two after a game, three in the five stages without one, six in the exam), the map has eight stations and
 * the exam, and the English file has the same shape. What is left out on purpose is checked too: no blood, no corpse, no weapon, no angel, no devil in the texts.
 * NOTE: the word "Satan" is NOT forbidden here (Luther 1912 says "der Satan" in Job 1,6; names are not changed); "Teufel" is.
 *
 * The pictures: while they are still being painted the test does not ask for the picture files (and the data write the folders in the PLACEHOLDER way, see `bauen_hiob.py`); it asks for them as soon as
 * the pictures are built in (all game pictures of the list lie in `public/`). The map pieces are asked for as soon as the panorama is in. Recordings and music only when they exist.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { hiob } from '@/data/adventures/hiob'
import { HIOB_PATH } from '@/data/adventures/hiobPath'
import { englishTextsOf } from '@/data/adventures/localize'
import { setAdventureLanguage } from '@/use/adventureLanguage'
import { journeyFiles, notPaintedYet } from '@/utils/journeyFiles'
import { breadSolve, breadTowerProblems, decantProblems, decantSolve } from '@/utils/hiobNeu'
import type { BreadTowerGame, DecantGame } from '@/utils/hiobNeu'
import type { VerseGame } from '@/types/adventure'
import { HIOB_WORDS } from './hiobNeuI18n'

afterEach(() => setAdventureLanguage('de'))
const stage = (n: number) => hiob.stages[n - 1]!
type NewTask = { decant?: DecantGame; breadTower?: BreadTowerGame; verse?: VerseGame }
const task = (n: number) => stage(n).task as unknown as NewTask
/** Words that no German text, question or answer may use: nothing gruesome. NOT "Satan" (Luther 1912 Job 1,6 says "der Satan", the name stays); "Teufel" is forbidden. */
const FORBIDDEN = /\b(Teufel|Hölle|Leiche|Leichen|Blut|blutig|Kreuz|Schwert|Schwerter|Messer|Waffen|Speer|Pfeil|Pfeile|Heiligenschein|Tote|Toten|erschlagen|erschlug|schlug)\b/i
const GAME_PICTURES = [
  ...['hof', 'krug-klein', 'krug-gross', 'becher-leer', 'becher-voll', 'marke', 'brunnen', 'trog'].map((f) => `umfuellen/${f}`),
  ...['tafel', 'fladen-1', 'fladen-2', 'fladen-3', 'fladen-4', 'fladen-5', 'brett', 'schaufel'].map((f) => `brotturm/${f}`),
  'lueckenvers/tafel',
  'lueckenvers/blatt'
]
const PICTURES_IN = GAME_PICTURES.every((f) => existsSync(`public/images/abenteuer/spiele/hiob/${f}.webp`))
const PANORAMA_IN = existsSync('public/images/abenteuer/hiob/karte-pano-v1-1.webp')
const LUTHER_HIOB_38_41 = 'Wer bereitet den Raben die Speise, wenn seine Jungen zu Gott rufen und fliegen irre, weil sie nicht zu essen haben?'
const words = (prefix: string) => Object.entries(HIOB_WORDS.de).filter(([k]) => k.startsWith(prefix) && !k.endsWith('Done'))

describe('Hiob: stories and questions', () => {
  it('eight stages with 3 to 4 paragraphs (at most 62 words each) of 70 to 150 words in all and the Bible passage under every one', () => {
    expect(hiob.id).toBe('hiob')
    expect(hiob.title).toBe('Hiob')
    expect(hiob.subtitle).toBe('Mein Auge hat dich gesehen')
    expect(hiob.stages.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const s of hiob.stages) {
      expect(s.text.length, `paragraphs ${s.id}`).toBeGreaterThanOrEqual(3)
      expect(s.text.length, `paragraphs ${s.id}`).toBeLessThanOrEqual(4)
      for (const p of s.text) expect(p.split(/\s+/).length, `a paragraph of stage ${s.id}`).toBeLessThanOrEqual(62)
      const text = s.text.join(' ')
      const n = text.split(/\s+/).length
      expect(n, `words ${s.id}`).toBeGreaterThanOrEqual(70)
      expect(n, `words ${s.id}`).toBeLessThanOrEqual(150)
      expect(text, `stage ${s.id}`).not.toMatch(FORBIDDEN)
      expect(s.image, `stage ${s.id}`).toMatch(new RegExp(`^images/abenteuer/hiob/etappe-bild-${String(s.id).padStart(2, '0')}(-b|-n|-m|-v\\d)?\\.webp$`))
    }
    expect(hiob.stages.map((s) => s.title)).toEqual([
      'Ein Mann im Land Uz',
      'Alles auf einmal',
      'Hiob in der Asche',
      'Die drei Freunde',
      'Ich weiß, dass mein Erlöser lebt',
      'Der HERR antwortet aus dem Sturm',
      'Mein Auge hat dich gesehen',
      'Der HERR wendet Hiobs Not'
    ])
    expect(hiob.stages.map((s) => s.ref)).toEqual([
      'Hiob 1,1–5',
      'Hiob 1,6.8–9.11–21',
      'Hiob 2,7–10',
      'Hiob 2,11–13',
      'Hiob 19,2.21.25–27; 23,3.8–10',
      'Hiob 38,1.4–5.8–9.11.26–27.41; 39,5–6',
      'Hiob 40,3–5; 42,1–3.5',
      'Hiob 42,7–14.16–17'
    ])
  })

  it('what the plan keeps and leaves out (20.12.2026): version a with the Satan as text, the death of the children as one calm sentence, no explanation of the suffering, Job 42,6 and 23,10b left out, no angel', () => {
    const t = (n: number) => stage(n).text.join(' ')
    expect(t(1)).toContain('Im Land Uz lebt ein Mann, der heißt Hiob.')
    expect(t(2)).toContain('Eines Tages tritt der Satan vor den HERRN.') // version a: the scene in heaven is told, never painted
    expect(t(2)).toContain('Keiner ist wie er.')
    expect(t(2)).toContain('recke deine Hand aus und taste an alles, was er hat')
    expect(t(2)).toContain('Sie starben.') // the death of the children: one calm sentence
    expect(t(2)).toContain('Der HERR hat’s gegeben, der HERR hat’s genommen; der Name des HERRN sei gelobt.')
    expect(t(3)).toContain('Haben wir Gutes empfangen von Gott, und sollten das Böse nicht auch annehmen?')
    expect(t(5)).toContain('Aber ich weiß, dass mein Erlöser lebt')
    expect(t(7)).toContain('Ich hatte von dir mit den Ohren gehört; aber nun hat dich mein Auge gesehen.')
    expect(t(7)).not.toMatch(/Staub und Asche|Buße|bereue/) // Job 42,6 is left out
    expect(t(5)).not.toMatch(/wie das Gold|Gold/) // Job 23,10b is left out
    expect(t(8)).toContain('doppelt so viele Schafe, Kamele, Rinder und Eselinnen')
    expect(t(8)).toContain('Hiob bekommt sieben Söhne und drei Töchter.')
    expect(hiob.stages.filter((s) => /Engel|Lamm|Kreuz|Teufel/.test(s.text.join(' '))).map((s) => s.id)).toEqual([])
    // no sentence of the narrator explains the suffering
    for (const s of hiob.stages) expect(s.text.join(' '), `stage ${s.id}`).not.toMatch(/Warum lässt|weil Gott|zur Strafe|Prüfung/)
  })

  it('no question or answer uses a forbidden word; two questions after a game (stages 1, 6, 8), three in the five stages without one, three answers each, the right one first; the exam has six', () => {
    for (const s of hiob.stages) for (const q of s.questions) expect(`${q.q} ${q.options.join(' ')}`, `stage ${s.id}`).not.toMatch(FORBIDDEN)
    for (const q of hiob.exam) expect(`${q.q} ${q.options.join(' ')}`).not.toMatch(FORBIDDEN)
    for (const s of hiob.stages) expect(s.questions, `stage ${s.id}`).toHaveLength(s.task?.kind === 'quiz' ? 3 : 2)
    for (const n of [2, 3, 4, 5, 7]) expect(stage(n).task.kind).toBe('quiz')
    for (const q of [...hiob.stages.flatMap((s) => s.questions), ...hiob.exam]) {
      expect(q.options, q.q).toHaveLength(3)
      expect(q.answer, q.q).toBe(0)
      expect(new Set(q.options).size, q.q).toBe(3)
      expect(q.q.trim().endsWith('?'), q.q).toBe(true)
      expect(q.q.split(/\s+/).length, q.q).toBeLessThanOrEqual(16)
    }
    expect(hiob.stages.flatMap((s) => s.questions)).toHaveLength(21)
    expect(hiob.exam).toHaveLength(6)
    const asked = hiob.stages.flatMap((s) => s.questions.map((q) => `${q.q} ${q.options[0]}`))
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('the right answer of a stage question is in the text of the stage (questions only about what is told)', () => {
    const STOP = new Set(['der', 'die', 'das', 'und', 'ist', 'sind', 'ein', 'eine', 'einen', 'nicht', 'in', 'im', 'am', 'zu', 'auf', 'mit', 'von', 'vor', 'sie', 'seinem', 'seinen', 'seiner', 'ihm', 'ihr', 'dem', 'den', 'sich', 'für', 'dass', 'aus', 'wie', 'nach', 'bei', 'ihn', 'er', 'es', 'wer', 'wo', 'was', 'wann', 'seine', 'noch', 'soll', 'hat', 'unser', 'einmal', 'um', 'sollen', 'wenn', 'sagt', 'viele', 'viel'])
    for (const s of hiob.stages) {
      const text = s.text.join(' ').toLowerCase()
      for (const q of s.questions) {
        const ws = q.options[0]!.toLowerCase().replace(/[.,!?„“]/g, '').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w))
        const hit = ws.length === 0 || ws.some((w) => text.includes(w.slice(0, 5)))
        expect(hit, `stage ${s.id}: "${q.q}" -> "${q.options[0]}"`).toBe(true)
      }
    }
  })

  it('the exam asks about the stages 1, 2, 4, 5, 7 and 8 (one question each, as in the draft); the memory verse (Job 42,5) is the answer of the exam question 5 and is not shown before the exam', () => {
    expect(hiob.exam.map((q) => q.options[0])).toEqual([
      'sieben Söhne und drei Töchter',
      'Der HERR hat’s gegeben, der HERR hat’s genommen.',
      'sieben Tage und sieben Nächte',
      'dass sein Erlöser lebt',
      'den HERRN',
      'doppelt so viele, wie er gehabt hat'
    ])
  })
})

describe('Hiob: the games', () => {
  it('the order of the games: one known (lueckenvers, stage 6), two new (umfuellen 1, brotturm 8), the stages 2, 3, 4, 5, 7 only questions; no game twice; the known game has no game next to it', () => {
    const kinds = hiob.stages.map((s) => s.task.kind as string)
    expect(kinds).toEqual(['umfuellen', 'quiz', 'quiz', 'quiz', 'quiz', 'lueckenvers', 'quiz', 'brotturm'])
    for (let i = 1; i < kinds.length; i++) if (kinds[i] !== 'quiz') expect(kinds[i], `same game in a row at ${i + 1}`).not.toBe(kinds[i - 1])
    expect(new Set(kinds.filter((k) => k !== 'quiz')).size).toBe(3)
    expect(kinds.filter((k) => k === 'lueckenvers')).toHaveLength(1)
    expect(stage(5).task.kind).toBe('quiz')
    expect(stage(7).task.kind).toBe('quiz')
    for (const n of [2, 3, 4, 5]) expect(stage(n).task.hint).toBe('Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.')
    expect(stage(7).task.hint).toBe('Höre gut zu und beantworte die Fragen.')
    expect(stage(1).task.hint).toBe('Für das Mahl braucht der Hof Wasser. Fülle am Brunnen, gieße um, leere in den Trog. Im großen Krug soll das Wasser genau bis zum goldenen Ring reichen.')
    expect(stage(6).task.hint).toBe('Setze das fehlende Wort in den Vers.')
    expect(stage(8).task.hint).toBe('Für die Gäste liegt ein Stapel Fladenbrote auf dem Brett. Oben soll das kleinste liegen, unten das größte. Tippe ein Brot: Die Schaufel dreht es um, mit allen Broten darüber.')
  })

  it('the new games can be played: the checks of their logic find nothing', () => {
    expect(decantProblems(task(1).decant!)).toEqual([])
    expect(breadTowerProblems(task(8).breadTower!)).toEqual([])
  })

  it('1 jugs for the meal: two jugs of 3 and 5 cups, the ring at 2 and at 4, the shortest ways of 2 and 6 moves; the words of the game name no number, no son, no daughter, no sister, no servant, no neighbor; the questions do not ask for the jugs', () => {
    const g = task(1).decant!
    expect(g.rounds.map((r) => r.caps)).toEqual([[3, 5], [3, 5]])
    expect(g.rounds.map((r) => r.target)).toEqual([2, 4])
    expect(g.rounds.map((r) => decantSolve([0, 0], r.caps, r.target)!.length)).toEqual([2, 6])
    expect(g.rounds.map((r) => r.best)).toEqual([2, 6])
    expect(g.background).toMatch(/images\/abenteuer\/spiele\/hiob\/umfuellen\/hof\.webp$/)
    const FORBID = /sieben|\bdrei\b|zwölf|Söhne|Töchter|Schwestern|Knechte|Nachbarn|Besitz|Herde|Schaf|Kamel/
    for (const [k, v] of words('decant')) expect(v, k).not.toMatch(FORBID)
    expect(JSON.stringify(g)).not.toMatch(FORBID)
    expect(stage(1).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Krug|Krüge|Becher|Brunnen|Trog|Ring/)
    expect(g.layout.cols.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 5)
  })

  it('8 the stack of bread: four and five loaves, the shortest ways of 3 and 5 turns; the words name no friends, no servants, no king, no animals, no "twice", no "half", no "as many", no "much"; the questions do not ask for the bread', () => {
    const g = task(8).breadTower!
    expect(g.rounds.map((r) => r.stack.length)).toEqual([4, 5])
    expect(g.rounds.map((r) => r.stack)).toEqual([[4, 2, 1, 3], [3, 5, 1, 4, 2]])
    expect(g.rounds.map((r) => breadSolve(r.stack)!.length)).toEqual([3, 5])
    expect(g.rounds.map((r) => r.best)).toEqual([3, 5])
    expect(g.background).toMatch(/images\/abenteuer\/spiele\/hiob\/brotturm\/tafel\.webp$/)
    const FORBID = /Freunde|Knechte|König|Tiere|doppelt|\bhalb\b|ebenso|\bviele?\b|wenden|wendet|Lohn|Gabe|Geschenk/
    for (const [k, v] of words('breadTower')) expect(v, k).not.toMatch(FORBID)
    expect(JSON.stringify(g)).not.toMatch(FORBID)
    expect(stage(8).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Brot|Brett|Schaufel|Fladen/)
  })

  it('6 missing word (Job 38,41): the verse is word for word Luther 1912; its words stand in the story; the questions do not ask for the words; the picture behind the board is the painted backdrop of its own', () => {
    const v = task(6).verse!
    const text = stage(6).text.join(' ')
    expect(text).toContain(LUTHER_HIOB_38_41)
    expect(v.rounds.map((r) => r.answers.length)).toEqual([1, 2])
    for (const r of v.rounds) {
      let s = r.parts[0]!
      r.answers.forEach((a, k) => (s += r.words[a]! + r.parts[k + 1]!))
      expect(s).toBe(LUTHER_HIOB_38_41)
      for (const a of r.answers) expect(text.toLowerCase()).toContain(r.words[a]!.slice(0, 5).toLowerCase())
    }
    expect(v.background).toBe('images/abenteuer/spiele/hiob/hintergrund/vers-hintergrund.webp') // a painted backdrop of its own (folder hintergrund/): shown sharp, not the soft stage picture
    expect(v.board).toMatch(/spiele\/hiob\/lueckenvers\/tafel\.webp$/)
    expect(stage(6).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Rabe|Wölfe|Fische|bereit|Jungen|zählt|Alten/)
  })

  it('the verses at the end of the two new games are the ones of SPIELE.md: Job 1,4 and Job 42,11 (Luther 1912, KJV, Reina-Valera 1909)', () => {
    expect(HIOB_WORDS.de.decantDone).toBe('Und seine Söhne gingen und machten ein Mahl, ein jeglicher in seinem Hause auf seinen Tag.')
    expect(HIOB_WORDS.en.decantDone).toBe('And his sons went and feasted in their houses, every one his day.')
    expect(HIOB_WORDS.es.decantDone).toBe('E iban sus hijos y hacían banquetes en sus casas, cada uno en su día.')
    expect(HIOB_WORDS.de.breadTowerDone).toBe('Und es kamen zu ihm alle seine Brüder und alle seine Schwestern und alle, die ihn vormals kannten, und aßen mit ihm in seinem Hause.')
    expect(HIOB_WORDS.es.breadTowerDone).toContain('y comieron con él pan en su casa.')
    // no verse is the answer of a question of its stage
    expect(stage(1).questions.map((q) => q.options[0]).join(' ')).not.toContain('Mahl')
    expect(stage(8).questions.map((q) => q.options[0]).join(' ')).not.toContain('Brüder')
  })

  it('the stage pictures: variant a (newer versions carry an ending, a new name for the cache of the phones); the medal, the gift and the map pieces lie in the folder of the adventure', () => {
    expect(hiob.stages.every((s) => /^images\/abenteuer\/hiob\/etappe-bild-\d\d(-v\d+|-n|-m|-b)?\.webp$/.test(s.image!))).toBe(true)
    expect(hiob.gift.title).toBe('Das Haus voller Gäste')
    expect(hiob.gift.image).toMatch(/^images\/abenteuer\/hiob\/geschenk(-[a-z0-9]+)*\.webp$/)
    expect(hiob.map.images.map((f) => f.replace(/-v\d-/, '-vN-'))).toEqual([1, 2, 3].map((n) => `images/abenteuer/hiob/karte-pano-vN-${n}.webp`))
    expect(hiob.medal).toMatch(/^images\/abenteuer\/(hiob\/medaille-v\d+|ui\/medaille-josef)\.webp$/)
  })
})

describe('Hiob: map, files, English', () => {
  it('eight stations from left to right, not too low, at least 450 pixels apart, and the exam at the end; the way has a stretch to every medal', () => {
    const m = hiob.map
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
    expect(HIOB_PATH).toHaveLength(8)
    for (const seg of HIOB_PATH) expect(seg.length).toBeGreaterThanOrEqual(10)
    for (const seg of HIOB_PATH) for (const [, y] of seg) expect(y * H, 'no bead in the lowest fifth').toBeLessThanOrEqual(H * 0.8)
    expect(m.path).toBe(HIOB_PATH)
    if (PANORAMA_IN) for (const f of m.images) expect(existsSync(`public/${f}`), f).toBe(true)
  })

  it('the way and the medal are placeholders only as long as their pictures are missing (the files say so)', () => {
    const path = readFileSync('src/data/adventures/hiobPath.ts', 'utf8')
    if (PANORAMA_IN) expect(path, 'the real way of the panorama must replace the transition way').not.toMatch(/PLATZHALTER|UEBERGANG/)
    const data = readFileSync('src/data/adventures/hiob.ts', 'utf8')
    if (existsSync(`public/${hiob.medal}`) && hiob.medal.includes('/hiob/')) expect(data).not.toMatch(/PLATZHALTER: die Josef-Medaille/)
    else expect(data).toMatch(/medal: 'images\/abenteuer\/ui\/medaille-josef\.webp', \/\/ PLATZHALTER/)
    if (PICTURES_IN) expect(data).toMatch(/const G = 'images\/abenteuer\/spiele\/hiob\/'/)
  })

  it('the download size is entered; music of its own only when its files are in; recordings only when their files are in', () => {
    expect(hiob.downloadMb).toBeGreaterThan(0)
    for (const f of hiob.music ?? []) expect(existsSync(`public/${f}`), f).toBe(true)
    for (const s of hiob.stages) if (s.music) expect(hiob.music).toContain(s.music)
    for (const s of hiob.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/hiob/geschichte-${String(s.id).padStart(2, '0')}-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
    setAdventureLanguage('en')
    for (const s of hiob.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/hiob/geschichte-${String(s.id).padStart(2, '0')}-en-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
  })

  it('every picture of the adventure exists in `public/` (asked for as soon as the pictures are built in)', () => {
    const files = journeyFiles(hiob).filter((f) => !notPaintedYet(f) && (PANORAMA_IN || !f.includes('karte-pano')))
    const wanted = files.filter((f) => PICTURES_IN || /^audio\//.test(f))
    expect(wanted.filter((f) => !existsSync(`public/${f}`))).toEqual([])
    if (PICTURES_IN) {
      expect(files.some((f) => f.startsWith('images/abenteuer/hiob/etappe-bild-01'))).toBe(true)
      for (const d of ['umfuellen', 'brotturm', 'lueckenvers']) expect(files.some((f) => f.startsWith(`images/abenteuer/spiele/hiob/${d}/`)), d).toBe(true)
    }
  })

  it('no file is too big (the map pieces up to 2.4 MB, everything else under 620 KB)', () => {
    for (const f of journeyFiles(hiob)) {
      if (!existsSync(`public/${f}`)) continue
      expect(statSync(`public/${f}`).size, f).toBeLessThan(f.includes('karte-pano') ? 2_400_000 : 620_000)
    }
  })

  it('the English file has the same shape: the same number of stages, paragraphs, questions and answers; the game words are English', () => {
    const en = englishTextsOf(hiob) as { stages: { text: string[]; questions: { options: string[] }[] }[]; exam: { options: string[] }[]; title: string; subtitle: string }
    expect(en.title).toBe('Job')
    expect(en.subtitle).toBe('My eye has seen you')
    expect(en.stages).toHaveLength(8)
    en.stages.forEach((e, i) => {
      expect(e.text.length, `paragraphs ${i + 1}`).toBe(stage(i + 1).text.length)
      expect(e.questions.length, `questions ${i + 1}`).toBe(stage(i + 1).questions.length)
      e.questions.forEach((q, k) => expect(q.options.length).toBe(stage(i + 1).questions[k]!.options.length))
    })
    expect(en.exam).toHaveLength(6)
    setAdventureLanguage('en')
    expect(stage(1).title).toBe('A Man in the Land of Uz')
    expect(hiob.gift.title).toBe('The House Full of Guests')
    expect(task(1).decant!.rounds[1]!.hint).toBe('The same jugs, the ring sits higher.')
    expect(task(8).breadTower!.rounds[0]!.hint).toBe('Four loaves.')
    expect(task(6).verse!.rounds[0]!.words[0]).toBe('raven')
    expect(task(6).verse!.rounds[1]!.parts[0]).toBe('Who ')
    expect(stage(1).task.hint).toBe('The yard needs water for the meal. Fill at the well, pour from one jug into the other, empty into the trough. In the big jug the water should reach exactly to the golden ring.')
    expect(stage(3).task.hint).toBe('This stage is serious. Listen well and answer the questions.')
    expect(stage(7).task.hint).toBe('Listen well and answer the questions.')
    setAdventureLanguage('de')
    expect(task(6).verse!.rounds[0]!.words[0]).toBe('Raben')
  })

  it('the English texts stay quiet: no blood, no sword, no corpse, no weapon, no angel, no devil', () => {
    const en = englishTextsOf(hiob) as { stages: { text: string[] }[] }
    en.stages.forEach((e, i) => {
      expect(e.text.join(' '), `stage ${i + 1}`).not.toMatch(/\b(blood|bloody|hell|devil|sword|swords|corpse|corpses|knife|murder\w*|slew|smote|weapons?|arrows?|spears?|angel|angels|lamb)\b/i)
    })
  })
})
