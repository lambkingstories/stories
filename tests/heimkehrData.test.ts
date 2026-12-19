/**
 * The data of "Die Heimkehr: Ein neues Haus für den HERRN" (`heimkehr.ts`, `en/heimkehr.en.ts`, `heimkehrPath.ts`), adventure id `heimkehr` (Jeremiah 29, Ezra 1 to 6, Haggai 1, a selection told for children):
 * the stories and questions follow the rules of the adventures (texts of the draft `D:/Claude/Abenteuer-Heimkehr/ENTWURF_Heimkehr.md`, Luther 1912 told for children; Anton decided on 19.12.2026: stage 4 says in one
 * calm sentence that the burnt offerings begin, stage 6 names "the adversaries of Judah and Benjamin"), three new and one known game with playable data (every `*Problems` check is empty), the question rule
 * (two after a game, three in the five stages without one, six in the exam), the map has nine stations and the exam, and the English file has the same shape. What is left out on purpose is checked too:
 * no blood, no dead, no weapon, no angel (Haggai 1,13 is not told), no sacrifice scene.
 *
 * The pictures: while they are still being painted the test does not ask for the picture files (and the data write the folders in the PLACEHOLDER way, see `bauen_heimkehr.py`); it asks for them as soon as
 * the pictures are built in (all game pictures of the list lie in `public/`). The map pieces are asked for as soon as the panorama is in. Recordings and music only when they exist.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { heimkehr } from '@/data/adventures/heimkehr'
import { HEIMKEHR_PATH } from '@/data/adventures/heimkehrPath'
import { englishTextsOf } from '@/data/adventures/localize'
import { setAdventureLanguage } from '@/use/adventureLanguage'
import { journeyFiles, notPaintedYet } from '@/utils/journeyFiles'
import { leverLiftProblems, leverWindow, rollShelfProblems, shelfCandidates, vesselMoveProblems, vesselSolve } from '@/utils/heimkehrNeu'
import type { LeverLiftGame, RollShelfGame, VesselMoveGame } from '@/utils/heimkehrNeu'
import type { VerseGame } from '@/types/adventure'
import { HEIMKEHR_WORDS } from './heimkehrNeuI18n'

afterEach(() => setAdventureLanguage('de'))
const stage = (n: number) => heimkehr.stages[n - 1]!
type NewTask = { vesselMove?: VesselMoveGame; leverLift?: LeverLiftGame; rollShelf?: RollShelfGame; verse?: VerseGame }
const task = (n: number) => stage(n).task as unknown as NewTask
/** Words that no German text, question or answer may use: nothing gruesome; what the plan leaves out of the story (the angel of Haggai 1,13, weapons, the dead). */
const FORBIDDEN = /\b(Teufel|Hölle|Leiche|Leichen|Blut|blutig|Kreuz|Schwert|Schwerter|Messer|Waffen|Speer|Pfeil|Pfeile|Heiligenschein|Tote|Toten|erschlagen|erschlug|schlug|Totenzahl|Engel)\b/i
const GAME_PICTURES = [
  ...['hof', 'tisch', 'kiste', 'karren', 'becken-1', 'becken-2', 'becken-3', 'becken-4'].map((f) => `umladen/${f}`),
  ...['grube', 'quader-mittel', 'quader-gross', 'quader-flach', 'balken', 'stuetzstein', 'marke', 'maenner-bereit', 'maenner-druecken', 'rundholz'].map((f) => `hebebaum/${f}`),
  ...['wand-1', 'wand-2', 'rolle-neu-duenn', 'rolle-neu-dick', 'rolle-alt-duenn', 'rolle-alt-dick', 'siegel', 'hinweiskarte', 'pult'].map((f) => `rollenregal/${f}`),
  'hintergrund/vers-hintergrund', 'lueckenvers/tafel', 'lueckenvers/blatt'
]
const PICTURES_IN = GAME_PICTURES.every((f) => existsSync(`public/images/abenteuer/spiele/heimkehr/${f}.webp`))
const PANORAMA_IN = existsSync('public/images/abenteuer/heimkehr/karte-pano-v1-1.webp')
const LUTHER_ESRA_6_22 = 'Und hielten das Fest der ungesäuerten Brote sieben Tage mit Freuden.'
const words = (prefix: string) => Object.entries(HEIMKEHR_WORDS.de).filter(([k]) => k.startsWith(prefix) && !k.endsWith('Done'))

describe('Heimkehr: stories and questions', () => {
  it('nine stages with 3 to 4 paragraphs (at most 62 words each) of 70 to 150 words in all and the Bible passage under every one', () => {
    expect(heimkehr.id).toBe('heimkehr')
    expect(heimkehr.title).toBe('Die Heimkehr: Ein neues Haus für den HERRN')
    expect(heimkehr.stages.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const s of heimkehr.stages) {
      expect(s.text.length, `paragraphs ${s.id}`).toBeGreaterThanOrEqual(3)
      expect(s.text.length, `paragraphs ${s.id}`).toBeLessThanOrEqual(4)
      for (const p of s.text) expect(p.split(/\s+/).length, `a paragraph of stage ${s.id}`).toBeLessThanOrEqual(62)
      const text = s.text.join(' ')
      const n = text.split(/\s+/).length
      expect(n, `words ${s.id}`).toBeGreaterThanOrEqual(70)
      expect(n, `words ${s.id}`).toBeLessThanOrEqual(150)
      expect(text, `stage ${s.id}`).not.toMatch(FORBIDDEN)
      expect(s.image, `stage ${s.id}`).toMatch(new RegExp(`^images/abenteuer/heimkehr/etappe-bild-${String(s.id).padStart(2, '0')}(-b|-n|-m|-v\\d)?\\.webp$`))
    }
    expect(heimkehr.stages.map((s) => s.title)).toEqual([
      'Ein Brief nach Babel', 'Kores ruft aus', 'Sie machen sich auf', 'Der Altar', 'Der Grundstein', 'Die Arbeit ruht', 'Haggai und Sacharja', 'Der Brief an den König Darius', 'Das Haus wird fertig'
    ])
    expect(heimkehr.stages.map((s) => s.ref)).toEqual([
      'Jeremia 29,1.4–5.7.10–11.13–14', 'Esra 1,1–4', 'Esra 1,5–8.11; 2,1–2.64', 'Esra 3,1–2.4.6', 'Esra 3,7–8.10–13', 'Esra 4,1–4.24', 'Esra 5,1–2; Haggai 1,1–2.4.8.12–14', 'Esra 5,3.6.11.13; 6,1–3.6–8',
      'Esra 6,13–16.18–19.22'
    ])
  })

  it('what the plan keeps and leaves out (19.12.2026): the burnt offerings in one calm sentence, the adversaries of Judah and Benjamin, the weeping and the shouting not told apart, no angel, the lists of Ezra 2 left out', () => {
    const t = (n: number) => stage(n).text.join(' ')
    expect(t(1)).toContain('Wenn in Babel siebzig Jahre um sind, will ich euch wieder an diesen Ort bringen.')
    expect(t(2)).toContain('Er hat mir befohlen, ihm ein Haus zu bauen zu Jerusalem in Juda.')
    expect(t(3)).toContain('Sie werden Sesbazar, dem Fürsten von Juda, zugezählt.')
    expect(t(4)).toContain('fangen sie an, dem HERRN Brandopfer zu bringen')
    expect(t(4)).toContain('Aber der Grund des Tempels ist noch nicht gelegt.')
    expect(t(5)).toContain('Das Volk kann das Jauchzen und das laute Weinen nicht unterscheiden')
    expect(t(6)).toContain('Als die Gegner von Juda und Benjamin hören')
    expect(t(6)).not.toContain('Leute im Land')
    expect(t(7)).toContain('Ich bin mit euch, spricht der HERR.')
    expect(t(8)).toContain('Thathnai, der Landpfleger des Königs')
    expect(t(9)).toContain('Am dritten Tag des Monats Adar, im sechsten Jahr des Königs Darius, ist das Haus fertig.')
    expect(t(9)).toContain('Sieben Tage lang feiern sie das Fest der ungesäuerten Brote mit Freuden')
    expect(heimkehr.stages.filter((s) => /Engel|Lamm|geschlachtet|Blut|Rauch|Asche/.test(s.text.join(' '))).map((s) => s.id)).toEqual([])
  })

  it('no question or answer uses a forbidden word; two questions after a game (stages 3, 5, 8, 9), three in the five stages without one, three answers each, the right one first; the exam has six', () => {
    for (const s of heimkehr.stages) for (const q of s.questions) expect(`${q.q} ${q.options.join(' ')}`, `stage ${s.id}`).not.toMatch(FORBIDDEN)
    for (const q of heimkehr.exam) expect(`${q.q} ${q.options.join(' ')}`).not.toMatch(FORBIDDEN)
    for (const s of heimkehr.stages) expect(s.questions, `stage ${s.id}`).toHaveLength(s.task?.kind === 'quiz' ? 3 : 2)
    for (const n of [1, 2, 4, 6, 7]) expect(stage(n).task.kind).toBe('quiz')
    for (const q of [...heimkehr.stages.flatMap((s) => s.questions), ...heimkehr.exam]) {
      expect(q.options, q.q).toHaveLength(3)
      expect(q.answer, q.q).toBe(0)
      expect(new Set(q.options).size, q.q).toBe(3)
      expect(q.q.trim().endsWith('?'), q.q).toBe(true)
      expect(q.q.split(/\s+/).length, q.q).toBeLessThanOrEqual(16)
    }
    expect(heimkehr.stages.flatMap((s) => s.questions)).toHaveLength(23)
    expect(heimkehr.exam).toHaveLength(6)
    const asked = heimkehr.stages.flatMap((s) => s.questions.map((q) => `${q.q} ${q.options[0]}`))
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('the right answer of a stage question is in the text of the stage (questions only about what is told)', () => {
    const STOP = new Set(['der', 'die', 'das', 'und', 'ist', 'sind', 'ein', 'eine', 'einen', 'nicht', 'in', 'im', 'am', 'zu', 'auf', 'mit', 'von', 'vor', 'sie', 'seinem', 'seinen', 'seiner', 'ihm', 'ihr', 'dem', 'den', 'sich', 'für', 'dass', 'aus', 'wie', 'nach', 'bei', 'ihn', 'er', 'es', 'wer', 'wo', 'was', 'wann', 'seine', 'noch', 'soll', 'hat', 'unser', 'einmal', 'um', 'sollen', 'wenn', 'sagt', 'viele', 'viel'])
    for (const s of heimkehr.stages) {
      const text = s.text.join(' ').toLowerCase()
      for (const q of s.questions) {
        const ws = q.options[0]!.toLowerCase().replace(/[.,!?„“]/g, '').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w))
        const hit = ws.length === 0 || ws.some((w) => text.includes(w.slice(0, 5)))
        expect(hit, `stage ${s.id}: "${q.q}" -> "${q.options[0]}"`).toBe(true)
      }
    }
  })

  it('the exam asks about the stages 1, 2, 4, 5, 7 and 9 (one question each, as in the draft)', () => {
    expect(heimkehr.exam.map((q) => q.options[0])).toEqual([
      'siebzig Jahre', 'ihm ein Haus zu bauen zu Jerusalem', 'den Altar des Gottes Israels', 'das Jauchzen und das laute Weinen', 'Ich bin mit euch.', 'im sechsten Jahr'
    ])
  })
})

describe('Heimkehr: the games', () => {
  it('the order of the games: one known (lueckenvers, stage 9), three new (umladen 3, hebebaum 5, rollenregal 8), the stages 1, 2, 4, 6, 7 only questions; no game twice; the known game has no known game next to it', () => {
    const kinds = heimkehr.stages.map((s) => s.task.kind as string)
    expect(kinds).toEqual(['quiz', 'quiz', 'umladen', 'quiz', 'hebebaum', 'quiz', 'quiz', 'rollenregal', 'lueckenvers'])
    for (let i = 1; i < kinds.length; i++) if (kinds[i] !== 'quiz') expect(kinds[i], `same game in a row at ${i + 1}`).not.toBe(kinds[i - 1])
    expect(new Set(kinds.filter((k) => k !== 'quiz')).size).toBe(4)
    expect(kinds.filter((k) => k === 'lueckenvers')).toHaveLength(1)
    for (const n of [1, 2, 4, 6, 7]) expect(stage(n).task.hint).toBe('Höre gut zu und beantworte die Fragen.')
    expect(stage(3).task.hint).toBe('Die Becken sollen auf den Karren. Trage immer das oberste Becken an einen anderen Platz. Ein großes Becken darf nie auf einem kleinen liegen.')
    expect(stage(5).task.hint).toBe('Der große Quader soll in die Grube. Schiebe den Stützstein unter den Balken und drücke. Der Quader muss bis zur goldenen Linie steigen.')
    expect(stage(8).task.hint).toBe('Die Schreiber suchen eine bestimmte Rolle im Regal. Die Hinweise sagen, wie sie aussieht. Tippe die Rolle an, auf die alle Hinweise passen.')
    expect(stage(9).task.hint).toBe('Setze das fehlende Wort in den Vers.')
  })

  it('the new games can be played: the checks of their logic find nothing', () => {
    expect(vesselMoveProblems(task(3).vesselMove!)).toEqual([])
    expect(leverLiftProblems(task(5).leverLift!)).toEqual([])
    expect(rollShelfProblems(task(8).rollShelf!)).toEqual([])
  })

  it('3 carry the bowls over: three and four bowls, seven and ten moves, the cart is the goal; the words of the game name no house, no Jerusalem, no Sesbazar, no prince, no Judah and no number of the Bible; the questions do not ask for the bowls', () => {
    const g = task(3).vesselMove!
    expect(g.rounds.map((r) => r.size)).toEqual([3, 4])
    expect(g.rounds.map((r) => vesselSolve(r.stacks, r.goal, r.size)!.length)).toEqual([7, 10])
    expect(g.rounds.map((r) => r.goal)).toEqual([2, 2])
    expect(g.background).toBe('images/abenteuer/spiele/heimkehr/umladen/hof.webp')
    for (const [k, v] of words('vesselMove')) expect(v, k).not.toMatch(/Haus|Jerusalem|Sesbazar|Fürst|Juda|zugezählt|5400|42\.? ?360/)
    expect(JSON.stringify(g)).not.toMatch(/Haus|Jerusalem|Sesbazar|Fürst|Juda|zugezählt|5400|42360/)
    expect(stage(3).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Becken|Karren|Tisch|Kiste/)
  })

  it('5 the lever: one block in round 1 (places 4 to 6), two in round 2 (the flat one 4 to 8, the big one only 5); the words name no weeping, no shouting, no priest, no Levite, no trumpet, no cymbal, no stonemason, no carpenter; the questions do not ask for the lever', () => {
    const g = task(5).leverLift!
    expect(g.rounds.map((r) => r.stones.length)).toEqual([1, 2])
    expect(g.rounds.flatMap((r) => r.stones.map((s) => leverWindow(g, s)))).toEqual([[4, 5, 6], [4, 5, 6, 7, 8], [5]])
    expect(g.rounds.flatMap((r) => r.stones.map((s) => s.id))).toEqual(['mittel', 'flach', 'gross'])
    expect(g.background).toBe('images/abenteuer/spiele/heimkehr/hebebaum/grube.webp')
    for (const [k, v] of words('leverLift')) expect(v, k).not.toMatch(/wein|jauchz|Priester|Leviten|Trompete|Zimbel|Steinmetz|Zimmerleute|\balt\b/i)
    expect(JSON.stringify(g)).not.toMatch(/wein|jauchz|Priester|Leviten|Trompete|Zimbel|Steinmetz|Zimmerleute|\balt\b/i)
    expect(stage(5).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Stützstein|Balken|Platte|Hebel|Quader/)
  })

  it('8 the roll on the shelf: six and twelve rolls, two and three clues, exactly one roll fits, the tool only in round 1; the words name no Tatnai, no governor, no book, no command, no Cyrus, no letter; the questions do not ask for the shelf', () => {
    const g = task(8).rollShelf!
    expect(g.rounds.map((r) => r.rolls.length)).toEqual([6, 12])
    expect(g.rounds.map((r) => r.clues.length)).toEqual([2, 3])
    expect(g.rounds.map((r) => r.tool)).toEqual([true, false])
    expect(g.rounds.map((r) => shelfCandidates(r, r.clues))).toEqual([[1], [5]])
    expect(g.rounds.map((r) => r.background)).toEqual(['images/abenteuer/spiele/heimkehr/rollenregal/wand-1.webp', 'images/abenteuer/spiele/heimkehr/rollenregal/wand-2.webp'])
    for (const [k, v] of words('rollShelf')) expect(v, k).not.toMatch(/Thathnai|Landpfleger|Buch|Befehl|Kores|Brief|Kiste|Gold|Nebukadnezar|Ahmetha/)
    expect(JSON.stringify(g)).not.toMatch(/Thathnai|Landpfleger|Buch|Befehl|Kores|Brief|Kiste|Gold|Nebukadnezar|Ahmetha/)
    expect(stage(8).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Rolle|Regal|Nische|Siegel|Hinweis/)
  })

  it('9 missing word (Ezra 6,22, first part): the verse is word for word Luther 1912; its words stand in the story; the second part (the answer of question 2) is not in the game; the questions do not ask for the words', () => {
    const v = task(9).verse!
    const text = stage(9).text.join(' ').toLowerCase()
    expect(v.rounds.map((r) => r.answers.length)).toEqual([1, 2])
    for (const r of v.rounds) {
      let s = r.parts[0]!
      r.answers.forEach((a, k) => (s += r.words[a]! + r.parts[k + 1]!))
      expect(s).toBe(LUTHER_ESRA_6_22)
      for (const a of r.answers) expect(text).toContain(r.words[a]!.slice(0, 5).toLowerCase())
    }
    expect(JSON.stringify(v)).not.toMatch(/fröhlich/)
    expect(v.background).toBe('images/abenteuer/spiele/heimkehr/hintergrund/vers-hintergrund.webp')
    expect(stage(9).questions.map((q) => `${q.q} ${q.options.join(' ')}`).join(' ')).not.toMatch(/Brote|Krüge|Lieder|Fest\b|sieben\b|vierzehn/)
  })

  it('the verses at the end of the three new games are the ones of SPIELE.md: Ezra 1,6, Ezra 3,11 (the memory verse) and Ezra 5,11 (Luther 1912, KJV, Reina-Valera 1909)', () => {
    expect(HEIMKEHR_WORDS.de.vesselMoveDone).toBe('Und alle, die um sie her waren, stärkten ihre Hände mit silbernem und goldenem Geräte, mit Gut und Vieh und Kleinoden.')
    expect(HEIMKEHR_WORDS.de.leverLiftDone).toBe('Und sangen umeinander und lobten und dankten dem HERRN, dass er gütig ist und seine Barmherzigkeit ewiglich währet über Israel.')
    expect(HEIMKEHR_WORDS.de.rollShelfDone).toBe('Wir sind Knechte des Gottes im Himmel und der Erde.')
    expect(HEIMKEHR_WORDS.en.rollShelfDone).toBe('We are the servants of the God of heaven and earth.')
    expect(HEIMKEHR_WORDS.es.leverLiftDone).toBe('Y cantaban, alabando y confesando á Jehová, y decían: Porque es bueno, porque para siempre es su misericordia sobre Israel.')
    // no verse is the answer of a question of its stage
    expect(stage(3).questions.map((q) => q.options[0]).join(' ')).not.toContain('Gut und Vieh')
    expect(stage(5).questions.map((q) => q.options[0]).join(' ')).not.toContain('gütig')
    expect(stage(8).questions.map((q) => q.options[0]).join(' ')).not.toContain('Knechte')
  })

  it('the stage pictures: variant a (newer versions carry an ending, a new name for the cache of the phones); the medal, the gift and the map pieces lie in the folder of the adventure', () => {
    expect(heimkehr.stages.every((s) => /^images\/abenteuer\/heimkehr\/etappe-bild-\d\d(-v\d+|-n|-m|-b)?\.webp$/.test(s.image!))).toBe(true)
    expect(heimkehr.gift.title).toBe('Der Grundstein')
    expect(heimkehr.gift.image).toMatch(/^images\/abenteuer\/heimkehr\/geschenk(-[a-z0-9]+)*\.webp$/)
    expect(heimkehr.map.images.map((f) => f.replace(/-v\d-/, '-vN-'))).toEqual([1, 2, 3].map((n) => `images/abenteuer/heimkehr/karte-pano-vN-${n}.webp`))
    expect(heimkehr.medal).toMatch(/^images\/abenteuer\/(heimkehr\/medaille-v\d+|ui\/medaille-josef)\.webp$/)
  })
})

describe('Heimkehr: map, files, English', () => {
  it('nine stations from left to right, not too low, at least 450 pixels apart, and the exam at the end; the way has a stretch to every medal', () => {
    const m = heimkehr.map
    const W = m.widthPx
    const H = Math.round(W / m.aspect)
    expect(m.stages).toHaveLength(9)
    const all = [...m.stages, m.exam]
    const xs = all.map((s) => s.x)
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    for (const s of all) {
      expect(s.y * H, 'station not lower than 80 %').toBeLessThanOrEqual(H * 0.8)
      expect(s.d).toBeCloseTo(336 / W, 3)
    }
    for (let i = 1; i < all.length; i++) expect(Math.hypot((all[i]!.x - all[i - 1]!.x) * W, (all[i]!.y - all[i - 1]!.y) * H), `station ${i} to ${i + 1}`).toBeGreaterThanOrEqual(450)
    expect(HEIMKEHR_PATH).toHaveLength(9)
    for (const seg of HEIMKEHR_PATH) expect(seg.length).toBeGreaterThanOrEqual(10)
    for (const seg of HEIMKEHR_PATH) for (const [, y] of seg) expect(y * H, 'no bead in the lowest fifth').toBeLessThanOrEqual(H * 0.8)
    expect(m.path).toBe(HEIMKEHR_PATH)
    if (PANORAMA_IN) for (const f of m.images) expect(existsSync(`public/${f}`), f).toBe(true)
  })

  it('the way and the medal are placeholders only as long as their pictures are missing (the files say so)', () => {
    const path = readFileSync('src/data/adventures/heimkehrPath.ts', 'utf8')
    if (PANORAMA_IN) expect(path, 'the real way of the panorama must replace the transition way').not.toMatch(/PLATZHALTER|UEBERGANG/)
    const data = readFileSync('src/data/adventures/heimkehr.ts', 'utf8')
    if (existsSync(`public/${heimkehr.medal}`) && heimkehr.medal.includes('/heimkehr/')) expect(data).not.toMatch(/PLATZHALTER: die Josef-Medaille/)
    else expect(data).toMatch(/medal: 'images\/abenteuer\/ui\/medaille-josef\.webp', \/\/ PLATZHALTER/)
    if (PICTURES_IN) expect(data).toMatch(/const G = 'images\/abenteuer\/spiele\/heimkehr\/'/)
  })

  it('the download size is entered; music of its own only when its files are in; recordings only when their files are in', () => {
    expect(heimkehr.downloadMb).toBeGreaterThan(0)
    for (const f of heimkehr.music ?? []) expect(existsSync(`public/${f}`), f).toBe(true)
    for (const s of heimkehr.stages) if (s.music) expect(heimkehr.music).toContain(s.music)
    for (const s of heimkehr.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/heimkehr/geschichte-${String(s.id).padStart(2, '0')}-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
    setAdventureLanguage('en')
    for (const s of heimkehr.stages) {
      if (s.audio) expect(s.audio).toMatch(new RegExp(`^audio/abenteuer/heimkehr/geschichte-${String(s.id).padStart(2, '0')}-en-v\\d+\\.mp3$`))
      if (s.audio) expect(existsSync(`public/${s.audio}`), s.audio).toBe(true)
    }
  })

  it('every picture of the adventure exists in `public/` (asked for as soon as the pictures are built in)', () => {
    const files = journeyFiles(heimkehr).filter((f) => !notPaintedYet(f) && (PANORAMA_IN || !f.includes('karte-pano')))
    const wanted = files.filter((f) => PICTURES_IN || /^audio\//.test(f))
    expect(wanted.filter((f) => !existsSync(`public/${f}`))).toEqual([])
    if (PICTURES_IN) {
      expect(files.some((f) => f.startsWith('images/abenteuer/heimkehr/etappe-bild-01'))).toBe(true)
      for (const d of ['umladen', 'hebebaum', 'rollenregal', 'hintergrund', 'lueckenvers']) expect(files.some((f) => f.startsWith(`images/abenteuer/spiele/heimkehr/${d}/`)), d).toBe(true)
    }
  })

  it('no file is too big (the map pieces up to 2.4 MB, everything else under 620 KB)', () => {
    for (const f of journeyFiles(heimkehr)) {
      if (!existsSync(`public/${f}`)) continue
      expect(statSync(`public/${f}`).size, f).toBeLessThan(f.includes('karte-pano') ? 2_400_000 : 620_000)
    }
  })

  it('the English file has the same shape: the same number of stages, paragraphs, questions and answers; the game words are English', () => {
    const en = englishTextsOf(heimkehr) as { stages: { text: string[]; questions: { options: string[] }[] }[]; exam: { options: string[] }[]; title: string }
    expect(en.title).toBe('The Homecoming: A New House for the LORD')
    expect(en.stages).toHaveLength(9)
    en.stages.forEach((e, i) => {
      expect(e.text.length, `paragraphs ${i + 1}`).toBe(stage(i + 1).text.length)
      expect(e.questions.length, `questions ${i + 1}`).toBe(stage(i + 1).questions.length)
      e.questions.forEach((q, k) => expect(q.options.length).toBe(stage(i + 1).questions[k]!.options.length))
    })
    expect(en.exam).toHaveLength(6)
    setAdventureLanguage('en')
    expect(stage(1).title).toBe('A Letter to Babylon')
    expect(heimkehr.gift.title).toBe('The Foundation Stone')
    expect(task(3).vesselMove!.rounds[1]!.hint).toBe('Four bowls, spread over three places.')
    expect(task(5).leverLift!.rounds[0]!.hint).toBe('One block, one beam, one prop stone.')
    expect(task(8).rollShelf!.rounds[0]!.hint).toBe('Six rolls, two clues. Tap a clue: whatever does not fit goes dark.')
    expect(task(9).verse!.rounds[0]!.words[0]).toBe('bread')
    expect(task(9).verse!.rounds[1]!.parts[0]).toBe('And kept the ')
    expect(stage(3).task.hint).toBe('The bowls are to go onto the cart. Always carry the top bowl to another place. A big bowl must never lie on a small one.')
    expect(stage(1).task.hint).toBe('Listen well and answer the questions.')
    setAdventureLanguage('de')
    expect(task(9).verse!.rounds[0]!.words[0]).toBe('Brote')
  })

  it('the English texts stay quiet: no blood, no sword, no corpse, no weapon, no angel', () => {
    const en = englishTextsOf(heimkehr) as { stages: { text: string[] }[] }
    en.stages.forEach((e, i) => {
      expect(e.text.join(' '), `stage ${i + 1}`).not.toMatch(/\b(blood|bloody|hell|devil|sword|swords|corpse|corpses|knife|murder\w*|slew|smote|dead|weapons?|arrows?|spears?|angel|angels|lamb)\b/i)
    })
  })
})
