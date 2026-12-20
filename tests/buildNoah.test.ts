import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { journeys } from '@/data/adventures'
import { noah } from '@/data/adventures/noah'
import { journeyFiles } from '@/utils/journeyFiles'
import { adamEva } from '@/data/adventures/adamEva'
import { babel } from '@/data/adventures/babel'
import { abraham } from '@/data/adventures/abraham'
import { jakob } from '@/data/adventures/jakob'
import { josua } from '@/data/adventures/josua'
import { gideon } from '@/data/adventures/gideon'
import { mose } from '@/data/adventures/mose'
import { jona } from '@/data/adventures/jona'
import { daniel } from '@/data/adventures/daniel'
import { elia } from '@/data/adventures/elia'
import { rut } from '@/data/adventures/rut'
import { samuel } from '@/data/adventures/samuel'
import { david } from '@/data/adventures/david'
import { salomo } from '@/data/adventures/salomo'
import { elisa } from '@/data/adventures/elisa'
import { ester } from '@/data/adventures/ester'
import { nehemia } from '@/data/adventures/nehemia'
import { propheten } from '@/data/adventures/propheten'
import { weihnachten } from '@/data/adventures/weihnachten'
import { taufe } from '@/data/adventures/taufe'
import { freunde } from '@/data/adventures/freunde'
import { wueste } from '@/data/adventures/wueste'
import { wunder } from '@/data/adventures/wunder'
import { heilung } from '@/data/adventures/heilung'
import { gleichnisse } from '@/data/adventures/gleichnisse'
import { zachaeus } from '@/data/adventures/zachaeus'
import { letztewoche } from '@/data/adventures/letztewoche'
import { ostern } from '@/data/adventures/ostern'
import { pfingsten } from '@/data/adventures/pfingsten'
import { paulus } from '@/data/adventures/paulus'
import { paulusrom } from '@/data/adventures/paulusrom'
import { offenbarung } from '@/data/adventures/offenbarung'
import { sohn } from '@/data/adventures/sohn'
import { ichbin } from '@/data/adventures/ichbin'
import { bergpredigt } from '@/data/adventures/bergpredigt'
import { simson } from '@/data/adventures/simson'
import { johannes } from '@/data/adventures/johannes'
import { hiskia } from '@/data/adventures/hiskia'
import { josia } from '@/data/adventures/josia'
import { heimkehr } from '@/data/adventures/heimkehr'
import { hiob } from '@/data/adventures/hiob'
import { ABRAHAM_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, GIDEON_ONLY_DIRS, JAKOB_ONLY_DIRS, JONA_ONLY_DIRS, JOSUA_ONLY_DIRS, MOSE_ONLY_DIRS, NOAH_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS, WUNDER_ONLY_DIRS, HEILUNG_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, OSTERN_ONLY_DIRS, stripOsternFiles, PFINGSTEN_ONLY_DIRS, stripPfingstenFiles, PAULUS_ONLY_DIRS, PAULUSROM_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, SOHN_ONLY_DIRS, stripSohnFiles, BERGPREDIGT_ONLY_DIRS, SIMSON_ONLY_DIRS, JOHANNES_ONLY_DIRS, HISKIA_ONLY_DIRS, JOSIA_ONLY_DIRS, HEIMKEHR_ONLY_DIRS, HIOB_ONLY_DIRS, ICHBIN_ONLY_DIRS, stripIchbinFiles, stripBergpredigtFiles, stripSimsonFiles, stripJohannesFiles, stripHiskiaFiles, stripJosiaFiles, stripHeimkehrFiles, stripHiobFiles, stripPaulusFiles, stripPaulusromFiles, stripOffenbarungFiles, stripLetztewocheFiles, stripAbrahamFiles, stripAdamFiles, stripBabelFiles, stripDanielFiles, stripEliaFiles, stripGideonFiles, stripJakobFiles, stripJonaFiles, stripJosuaFiles, stripMoseFiles, stripNoahFiles, stripRutFiles, stripSamuelFiles, stripSalomoFiles, stripElisaFiles, stripEsterFiles, stripNehemiaFiles, stripProphetenFiles, stripWeihnachtenFiles, stripTaufeFiles, stripFreundeFiles, stripWuesteFiles, stripWunderFiles, stripHeilungFiles, stripGleichnisseFiles, stripZachaeusFiles, stripDavidFiles } from '../vite.config.noah'

const inNoahDir = (f: string) => NOAH_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Noah ships nothing of Noah', () => {
  it('every file that only Noah uses (pictures, game pictures, recordings, music) lies in a folder that the normal build removes', () => {
    const josef = new Set(journeys.flatMap((j) => journeyFiles(j)))
    const only = journeyFiles(noah).filter((f) => !josef.has(f))
    expect(only.length).toBeGreaterThan(50)
    const leaks = only.filter((f) => !inNoahDir(f))
    expect(leaks, `files of Noah outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('every folder of the pictures and recordings with "noah" in its name is on the list', () => {
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/noah/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    expect(found.length).toBeGreaterThanOrEqual(3)
    for (const d of found) expect(NOAH_ONLY_DIRS, d).toContain(d)
  })

  it('nothing the other journeys use is on the list (the folders of Noah are not used by Josef)', () => {
    for (const j of journeys) for (const f of journeyFiles(j)) expect(inNoahDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('the list of folders exists in the project (a renamed folder has to be changed here, too)', () => {
    for (const d of NOAH_ONLY_DIRS) expect(existsSync(`public/${d}`), d).toBe(true)
  })

  it('removing takes the folders of Noah out of a build and leaves everything else (the recordings and the pictures of Josef, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-'))
    try {
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/josef/geschichte-01.mp3', 'audio/abenteuer/klang-stern.mp3', 'images/abenteuer/spiele/wimmel/a.webp']
      const drop = ['audio/abenteuer/noah/geschichte-01.mp3', 'images/abenteuer/spiele/wimmel-noah/a.webp', 'images/abenteuer/noah/etappe-01.webp', 'images/abenteuer/spiele/altar/altar-v2.webp']
      for (const f of [...keep, ...drop]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripNoahFiles(out)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      for (const f of drop) expect(existsSync(join(out, f)), f).toBe(false)
      // a second time (nothing there any more) is no error
      expect(() => stripNoahFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inAdamDir = (f: string) => ADAM_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Adam und Eva ships nothing of it', () => {
  it('every file that only Adam und Eva uses (pictures, game pictures, recordings, music) lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah].flatMap((j) => journeyFiles(j)))
    // (the general music pieces and the sounds belong to the app: they stay in every build)
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(adamEva).filter((f) => !others.has(f) && !app.test(f))
    expect(only.length).toBeGreaterThan(0)
    const leaks = only.filter((f) => !inAdamDir(f))
    expect(leaks, `files of Adam und Eva outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Adam are only below the three places that belong to it, and no folder with "adam" in its name is missing from the list', () => {
    expect([...ADAM_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/adam-eva', 'images/abenteuer/adam-eva', 'images/abenteuer/spiele/adam-eva'])
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/adam/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ADAM_ONLY_DIRS, d).toContain(d)
  })

  it('nothing the other journeys use is on the list of Adam; the folders of Noah and of Adam are different', () => {
    for (const j of [...journeys, noah]) for (const f of journeyFiles(j)) expect(inAdamDir(f), `${j.id}: ${f}`).toBe(false)
    for (const d of ADAM_ONLY_DIRS) expect(NOAH_ONLY_DIRS).not.toContain(d)
  })

  it('removing takes the folders of Adam out of a build and leaves everything else (Josef, Noah, the sounds); removing Noah leaves Adam alone', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-adam-'))
    try {
      const adam = ['audio/abenteuer/adam-eva/geschichte-01-v1.mp3', 'images/abenteuer/adam-eva/etappe-bild-01.webp', 'images/abenteuer/spiele/adam-eva/reihenfolge/a.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'images/abenteuer/noah/etappe-01.webp', 'audio/abenteuer/klang-stern.mp3', 'images/abenteuer/spiele/wimmel/a.webp']
      const write = (files: string[]) => {
        for (const f of files) {
          mkdirSync(join(out, f, '..'), { recursive: true })
          writeFileSync(join(out, f), 'x')
        }
      }
      write([...adam, ...keep])
      stripAdamFiles(out)
      for (const f of adam) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      // the other way: Noah removed, Adam stays
      write(adam)
      stripNoahFiles(out)
      for (const f of adam) expect(existsSync(join(out, f)), f).toBe(true)
      stripAdamFiles(out)
      expect(() => stripAdamFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inBabelDir = (f: string) => BABEL_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Der Turm von Babel ships nothing of it', () => {
  it('every file that only Babel uses lies in a folder that the normal build removes (the general music pieces and sounds belong to the app)', () => {
    const others = new Set([...journeys, noah, adamEva].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(babel).filter((f) => !others.has(f) && !app.test(f))
    expect(only.length).toBeGreaterThan(0)
    const leaks = only.filter((f) => !inBabelDir(f))
    expect(leaks, `files of Babel outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Babel are only the three places that belong to it, none is on the lists of the others, and no folder with "babel" in its name is missing', () => {
    expect([...BABEL_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/babel', 'images/abenteuer/babel', 'images/abenteuer/spiele/babel'])
    for (const d of BABEL_ONLY_DIRS) {
      expect(NOAH_ONLY_DIRS).not.toContain(d)
      expect(ADAM_ONLY_DIRS).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/babel/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(BABEL_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva]) for (const f of journeyFiles(j)) expect(inBabelDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Babel out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-babel-'))
    try {
      const babelFiles = ['audio/abenteuer/babel/geschichte-01-v1.mp3', 'images/abenteuer/babel/etappe-bild-01.webp', 'images/abenteuer/spiele/babel/kette/ziegel.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/adam-eva/geschichte-01-v1.mp3', 'images/abenteuer/spiele/adam-eva/echo/bluete-1.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...babelFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripBabelFiles(out)
      for (const f of babelFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripBabelFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inAbrahamDir = (f: string) => ABRAHAM_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Abraham ships nothing of it', () => {
  it('every file that only Abraham uses lies in a folder that the normal build removes (the general music pieces, sounds and screens belong to the app)', () => {
    const others = new Set([...journeys, noah, adamEva, babel].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(abraham).filter((f) => !others.has(f) && !app.test(f))
    expect(only.length).toBeGreaterThan(0)
    const leaks = only.filter((f) => !inAbrahamDir(f))
    expect(leaks, `files of Abraham outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Abraham are only the three places that belong to it, none is on the lists of the others, and no folder with "abraham" in its name is missing', () => {
    expect([...ABRAHAM_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/abraham', 'images/abenteuer/abraham', 'images/abenteuer/spiele/abraham'])
    for (const d of ABRAHAM_ONLY_DIRS) {
      expect(NOAH_ONLY_DIRS).not.toContain(d)
      expect(ADAM_ONLY_DIRS).not.toContain(d)
      expect(BABEL_ONLY_DIRS).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/abraham/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ABRAHAM_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel]) for (const f of journeyFiles(j)) expect(inAbrahamDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Abraham out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-abraham-'))
    try {
      const abrahamFiles = ['audio/abenteuer/abraham/geschichte-01-v1.mp3', 'images/abenteuer/abraham/etappe-bild-01.webp', 'images/abenteuer/spiele/abraham/waage/korb.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/babel/geschichte-01-v1.mp3', 'images/abenteuer/spiele/adam-eva/echo/bluete-1.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...abrahamFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripAbrahamFiles(out)
      for (const f of abrahamFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripAbrahamFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inJakobDir = (f: string) => JAKOB_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Jakob ships nothing of it', () => {
  it('every file that only Jakob uses lies in a folder that the normal build removes (the general music pieces, sounds and screens belong to the app)', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(jakob).filter((f) => !others.has(f) && !app.test(f))
    expect(only.length).toBeGreaterThan(0)
    const leaks = only.filter((f) => !inJakobDir(f))
    expect(leaks, `files of Jakob outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Jakob are only the three places that belong to it, none is on the lists of the others, and no folder with "jakob" in its name is missing', () => {
    expect([...JAKOB_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/jakob', 'images/abenteuer/jakob', 'images/abenteuer/spiele/jakob'])
    for (const d of JAKOB_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/jakob/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(JAKOB_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham]) for (const f of journeyFiles(j)) expect(inJakobDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Jakob out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-jakob-'))
    try {
      const jakobFiles = ['audio/abenteuer/jakob/geschichte-01-v1.mp3', 'images/abenteuer/jakob/etappe-bild-01.webp', 'images/abenteuer/spiele/jakob/kurbel/eimer.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/abraham/geschichte-01-v1.mp3', 'images/abenteuer/spiele/abraham/waage/korb.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...jakobFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripJakobFiles(out)
      for (const f of jakobFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripJakobFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inJosuaDir = (f: string) => JOSUA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Josua ships nothing of it', () => {
  it('every file that only Josua uses lies in a folder that the normal build removes (until its own pictures exist it uses the ones of Josef, so the list may be empty)', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(josua).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inJosuaDir(f))
    expect(leaks, `files of Josua outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Josua are only the three places that belong to it, none is on the lists of the others, and no folder with "josua" in its name is missing', () => {
    expect([...JOSUA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/josua', 'images/abenteuer/josua', 'images/abenteuer/spiele/josua'])
    for (const d of JOSUA_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/josua/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(JOSUA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob]) for (const f of journeyFiles(j)) expect(inJosuaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Josua out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-josua-'))
    try {
      const josuaFiles = ['audio/abenteuer/josua/geschichte-01-v1.mp3', 'images/abenteuer/josua/etappe-bild-01.webp', 'images/abenteuer/spiele/josua/packen/korb.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/jakob/geschichte-01-v2.mp3', 'images/abenteuer/spiele/jakob/kurbel/eimer.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...josuaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripJosuaFiles(out)
      for (const f of josuaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripJosuaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inGideonDir = (f: string) => GIDEON_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Gideon ships nothing of it', () => {
  it('every file that only Gideon uses lies in a folder that the normal build removes (until its own pictures exist it uses the ones of Josef, so the list may be empty)', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(gideon).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inGideonDir(f))
    expect(leaks, `files of Gideon outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Gideon are only the three places that belong to it, none is on the lists of the others, and no folder with "gideon" in its name is missing', () => {
    expect([...GIDEON_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/gideon', 'images/abenteuer/gideon', 'images/abenteuer/spiele/gideon'])
    for (const d of GIDEON_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/gideon/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(GIDEON_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua]) for (const f of journeyFiles(j)) expect(inGideonDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Gideon out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-gideon-'))
    try {
      const gideonFiles = ['audio/abenteuer/gideon/geschichte-01-v1.mp3', 'images/abenteuer/gideon/etappe-bild-01.webp', 'images/abenteuer/spiele/gideon/hoehle/sack.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/josua/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jakob/kurbel/eimer.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...gideonFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripGideonFiles(out)
      for (const f of gideonFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripGideonFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inMoseDir = (f: string) => MOSE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Mose ships nothing of it', () => {
  it('every file that only Mose uses lies in a folder that the normal build removes (until its own pictures exist it uses the ones of Josef, so the list may be empty)', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(mose).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inMoseDir(f))
    expect(leaks, `files of Mose outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Mose are only the three places that belong to it, none is on the lists of the others, and no folder with "mose" in its name is missing', () => {
    expect([...MOSE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/mose', 'images/abenteuer/mose', 'images/abenteuer/spiele/mose'])
    for (const d of MOSE_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/mose/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(MOSE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon]) for (const f of journeyFiles(j)) expect(inMoseDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Mose out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-mose-'))
    try {
      const moseFiles = ['audio/abenteuer/mose/geschichte-01-v1.mp3', 'images/abenteuer/mose/etappe-bild-01.webp', 'images/abenteuer/spiele/mose/hoehle/sack.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/gideon/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jakob/kurbel/eimer.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...moseFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripMoseFiles(out)
      for (const f of moseFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripMoseFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inJonaDir = (f: string) => JONA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Jona ships nothing of it', () => {
  it('every file that only Jona uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(jona).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inJonaDir(f))
    expect(leaks, `files of Jona outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Jona are only the three places that belong to it, none is on the lists of the others, and no folder with "jona" in its name is missing', () => {
    expect([...JONA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/jona', 'images/abenteuer/jona', 'images/abenteuer/spiele/jona'])
    for (const d of JONA_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/jona/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(JONA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose]) for (const f of journeyFiles(j)) expect(inJonaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Jona out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-jona-'))
    try {
      const jonaFiles = ['audio/abenteuer/jona/geschichte-01-v1.mp3', 'images/abenteuer/jona/etappe-bild-01.webp', 'images/abenteuer/spiele/jona/bord/schiff.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/mose/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jakob/kurbel/eimer.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...jonaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripJonaFiles(out)
      for (const f of jonaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripJonaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inDanielDir = (f: string) => DANIEL_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Daniel ships nothing of it', () => {
  it('every file that only Daniel uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(daniel).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inDanielDir(f))
    expect(leaks, `files of Daniel outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Daniel are only the three places that belong to it, none is on the lists of the others, and no folder with "daniel" in its name is missing', () => {
    expect([...DANIEL_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/daniel', 'images/abenteuer/daniel', 'images/abenteuer/spiele/daniel'])
    for (const d of DANIEL_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/daniel/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(DANIEL_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona]) for (const f of journeyFiles(j)) expect(inDanielDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Daniel out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-daniel-'))
    try {
      const danielFiles = ['audio/abenteuer/daniel/geschichte-01-v1.mp3', 'images/abenteuer/daniel/etappe-bild-01.webp', 'images/abenteuer/spiele/daniel/tage/tisch.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/jona/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jona/bord/schiff.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...danielFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripDanielFiles(out)
      for (const f of danielFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripDanielFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inEliaDir = (f: string) => ELIA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Elia ships nothing of it', () => {
  it('every file that only Elia uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(elia).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inEliaDir(f))
    expect(leaks, `files of Elia outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Elia are only the three places that belong to it, none is on the lists of the others, and no folder with "elia" in its name is missing', () => {
    expect([...ELIA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/elia', 'images/abenteuer/elia', 'images/abenteuer/spiele/elia'])
    for (const d of ELIA_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/elia/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ELIA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel]) for (const f of journeyFiles(j)) expect(inEliaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Elia out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-elia-'))
    try {
      const eliaFiles = ['audio/abenteuer/elia/geschichte-01-v1.mp3', 'images/abenteuer/elia/etappe-bild-01.webp', 'images/abenteuer/spiele/elia/raben/tal.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/jona/geschichte-01-v1.mp3', 'audio/abenteuer/daniel/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jona/bord/schiff.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...eliaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripEliaFiles(out)
      for (const f of eliaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripEliaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inRutDir = (f: string) => RUT_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Rut ships nothing of it', () => {
  it('every file that only Rut uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(rut).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inRutDir(f))
    expect(leaks, `files of Rut outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Rut are only the three places that belong to it, none is on the lists of the others, and no folder with "rut" in its name is missing', () => {
    expect([...RUT_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/rut', 'images/abenteuer/rut', 'images/abenteuer/spiele/rut'])
    for (const d of RUT_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/rut/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(RUT_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia]) for (const f of journeyFiles(j)) expect(inRutDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Rut out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-rut-'))
    try {
      const rutFiles = ['audio/abenteuer/rut/geschichte-01-v1.mp3', 'images/abenteuer/rut/etappe-bild-01.webp', 'images/abenteuer/spiele/rut/nachlese/feld.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/jona/geschichte-01-v1.mp3', 'audio/abenteuer/daniel/geschichte-01-v1.mp3', 'audio/abenteuer/elia/geschichte-01-v1.mp3', 'images/abenteuer/spiele/jona/bord/schiff.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...rutFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripRutFiles(out)
      for (const f of rutFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripRutFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inSamuelDir = (f: string) => SAMUEL_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Samuel und Saul ships nothing of it', () => {
  it('every file that only Samuel und Saul uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(samuel).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inSamuelDir(f))
    expect(leaks, `files of Samuel outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Samuel are only the three places that belong to it, none is on the lists of the others, and no folder with "samuel" in its name is missing', () => {
    expect([...SAMUEL_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/samuel', 'images/abenteuer/samuel', 'images/abenteuer/spiele/samuel'])
    for (const d of SAMUEL_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/samuel/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(SAMUEL_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut]) for (const f of journeyFiles(j)) expect(inSamuelDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Samuel out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-samuel-'))
    try {
      const samuelFiles = ['audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/samuel/etappe-bild-01.webp', 'images/abenteuer/spiele/samuel/kuehe/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/noah/geschichte-01.mp3', 'audio/abenteuer/rut/geschichte-01-v1.mp3', 'images/abenteuer/rut/etappe-bild-01.webp', 'images/abenteuer/spiele/rut/wiege/stube.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...samuelFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripSamuelFiles(out)
      for (const f of samuelFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripSamuelFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inDavidDir = (f: string) => DAVID_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without David ships nothing of it', () => {
  it('every file that only David uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(david).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inDavidDir(f))
    expect(leaks, `files of David outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of David are only the three places that belong to it, none is on the lists of the others, and no folder with "david" in its name is missing', () => {
    expect([...DAVID_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/david', 'images/abenteuer/david', 'images/abenteuer/spiele/david'])
    for (const d of DAVID_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/david/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(DAVID_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel]) for (const f of journeyFiles(j)) expect(inDavidDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of David out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-david-'))
    try {
      const davidFiles = ['audio/abenteuer/david/geschichte-01-v1.mp3', 'images/abenteuer/david/etappe-bild-01.webp', 'images/abenteuer/spiele/david/harfe/halle.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/samuel/etappe-bild-01.webp', 'images/abenteuer/spiele/samuel/kuehe/strasse.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...davidFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripDavidFiles(out)
      for (const f of davidFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripDavidFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inSalomoDir = (f: string) => SALOMO_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Salomo ships nothing of it', () => {
  it('every file that only Salomo uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(salomo).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inSalomoDir(f))
    expect(leaks, `files of Salomo outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Salomo are only the three places that belong to it, none is on the lists of the others, and no folder with "salomo" in its name is missing', () => {
    expect([...SALOMO_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/salomo', 'images/abenteuer/salomo', 'images/abenteuer/spiele/salomo'])
    for (const d of SALOMO_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/salomo/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(SALOMO_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david]) for (const f of journeyFiles(j)) expect(inSalomoDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Salomo out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-salomo-'))
    try {
      const salomoFiles = ['audio/abenteuer/salomo/geschichte-01-v1.mp3', 'images/abenteuer/salomo/etappe-bild-01.webp', 'images/abenteuer/spiele/salomo/thron/saal.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/samuel/etappe-bild-01.webp', 'images/abenteuer/spiele/samuel/kuehe/strasse.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...salomoFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripSalomoFiles(out)
      for (const f of salomoFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripSalomoFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inElisaDir = (f: string) => ELISA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Elisa ships nothing of it', () => {
  it('every file that only Elisa uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(elisa).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inElisaDir(f))
    expect(leaks, `files of Elisa outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Elisa are only the three places that belong to it, none is on the lists of the others, and no folder with "elisa" in its name is missing', () => {
    expect([...ELISA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/elisa', 'images/abenteuer/elisa', 'images/abenteuer/spiele/elisa'])
    for (const d of ELISA_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/elisa/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ELISA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo]) for (const f of journeyFiles(j)) expect(inElisaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Elisa out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-elisa-'))
    try {
      const elisaFiles = ['audio/abenteuer/elisa/geschichte-01-v1.mp3', 'images/abenteuer/elisa/etappe-bild-01.webp', 'images/abenteuer/spiele/elisa/thron/saal.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/samuel/etappe-bild-01.webp', 'images/abenteuer/spiele/samuel/kuehe/strasse.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...elisaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripElisaFiles(out)
      for (const f of elisaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripElisaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inEsterDir = (f: string) => ESTER_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Esther ships nothing of it', () => {
  it('every file that only Esther uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(ester).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inEsterDir(f))
    expect(leaks, `files of Esther outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Esther are only the three places that belong to it, none is on the lists of the others, and no folder with "ester" in its name is missing', () => {
    expect([...ESTER_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/ester', 'images/abenteuer/ester', 'images/abenteuer/spiele/ester'])
    for (const d of ESTER_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/ester/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ESTER_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa]) for (const f of journeyFiles(j)) expect(inEsterDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Esther out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-ester-'))
    try {
      const esterFiles = ['audio/abenteuer/ester/geschichte-01-v1.mp3', 'images/abenteuer/ester/etappe-bild-01.webp', 'images/abenteuer/spiele/ester/ehren/hof.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/elisa/etappe-bild-01.webp', 'images/abenteuer/spiele/elisa/kruege/hof.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...esterFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripEsterFiles(out)
      for (const f of esterFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripEsterFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inNehemiaDir = (f: string) => NEHEMIA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Nehemiah ships nothing of it', () => {
  it('every file that only Nehemiah uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(nehemia).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inNehemiaDir(f))
    expect(leaks, `files of Nehemiah outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Nehemiah are only the three places that belong to it, none is on the lists of the others, and no folder with "nehemia" in its name is missing', () => {
    expect([...NEHEMIA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/nehemia', 'images/abenteuer/nehemia', 'images/abenteuer/spiele/nehemia'])
    for (const d of NEHEMIA_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/nehemia/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(NEHEMIA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester]) for (const f of journeyFiles(j)) expect(inNehemiaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Nehemiah out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-nehemia-'))
    try {
      const esterFiles = ['audio/abenteuer/nehemia/geschichte-01-v1.mp3', 'images/abenteuer/nehemia/etappe-bild-01.webp', 'images/abenteuer/spiele/nehemia/ritt/karte.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/ester/etappe-bild-01.webp', 'images/abenteuer/spiele/ester/ehren/hof.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...esterFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripNehemiaFiles(out)
      for (const f of esterFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripNehemiaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inProphetenDir = (f: string) => PROPHETEN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Propheten ships nothing of it', () => {
  it('every file that only Propheten uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(propheten).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inProphetenDir(f))
    expect(leaks, `files of Propheten outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Propheten are only the three places that belong to it, none is on the lists of the others, and no folder with "propheten" in its name is missing', () => {
    expect([...PROPHETEN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/propheten', 'images/abenteuer/propheten', 'images/abenteuer/spiele/propheten'])
    for (const d of PROPHETEN_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/propheten/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(PROPHETEN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia]) for (const f of journeyFiles(j)) expect(inProphetenDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Propheten out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-propheten-'))
    try {
      const nehemiaFiles = ['audio/abenteuer/propheten/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/nehemia/etappe-bild-01.webp', 'images/abenteuer/spiele/nehemia/ritt/karte.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...nehemiaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripProphetenFiles(out)
      for (const f of nehemiaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripProphetenFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inWeihnachtenDir = (f: string) => WEIHNACHTEN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Weihnachten ships nothing of it', () => {
  it('every file that only Weihnachten uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(weihnachten).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inWeihnachtenDir(f))
    expect(leaks, `files of Weihnachten outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Weihnachten are only the three places that belong to it, none is on the lists of the others, and no folder with "weihnachten" in its name is missing', () => {
    expect([...WEIHNACHTEN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/weihnachten', 'images/abenteuer/spiele/weihnachten', 'images/abenteuer/weihnachten'])
    for (const d of WEIHNACHTEN_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/weihnachten/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(WEIHNACHTEN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten]) for (const f of journeyFiles(j)) expect(inWeihnachtenDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Weihnachten out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-weihnachten-'))
    try {
      const prophetenFiles = ['audio/abenteuer/weihnachten/geschichte-01-v1.mp3', 'images/abenteuer/weihnachten/etappe-bild-01.webp', 'images/abenteuer/spiele/weihnachten/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripWeihnachtenFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripWeihnachtenFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inTaufeDir = (f: string) => TAUFE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Taufe ships nothing of it', () => {
  it('every file that only Taufe uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(taufe).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inTaufeDir(f))
    expect(leaks, `files of Taufe outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Taufe are only the three places that belong to it, none is on the lists of the others, and no folder with "taufe" in its name is missing', () => {
    expect([...TAUFE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/taufe', 'images/abenteuer/spiele/taufe', 'images/abenteuer/taufe'])
    for (const d of TAUFE_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/taufe/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(TAUFE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten]) for (const f of journeyFiles(j)) expect(inTaufeDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Taufe out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-taufe-'))
    try {
      const prophetenFiles = ['audio/abenteuer/taufe/geschichte-01-v1.mp3', 'images/abenteuer/taufe/etappe-bild-01.webp', 'images/abenteuer/spiele/taufe/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripTaufeFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripTaufeFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inFreundeDir = (f: string) => FREUNDE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Freunde ships nothing of it', () => {
  it('every file that only Freunde uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(freunde).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inFreundeDir(f))
    expect(leaks, `files of Freunde outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Freunde are only the three places that belong to it, none is on the lists of the others, and no folder with "freunde" in its name is missing', () => {
    expect([...FREUNDE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/freunde', 'images/abenteuer/freunde', 'images/abenteuer/spiele/freunde'])
    for (const d of FREUNDE_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/freunde/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(FREUNDE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe]) for (const f of journeyFiles(j)) expect(inFreundeDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Freunde out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-freunde-'))
    try {
      const prophetenFiles = ['audio/abenteuer/freunde/geschichte-01-v1.mp3', 'images/abenteuer/freunde/etappe-bild-01.webp', 'images/abenteuer/spiele/freunde/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripFreundeFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripFreundeFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inWuesteDir = (f: string) => WUESTE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Wüste ships nothing of it', () => {
  it('every file that only Wüste uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(wueste).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inWuesteDir(f))
    expect(leaks, `files of Wüste outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Wüste are only the three places that belong to it, none is on the lists of the others, and no folder with "wueste" in its name is missing', () => {
    expect([...WUESTE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/wueste', 'images/abenteuer/spiele/wueste', 'images/abenteuer/wueste'])
    for (const d of WUESTE_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/wueste/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(WUESTE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde]) for (const f of journeyFiles(j)) expect(inWuesteDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Wüste out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-wueste-'))
    try {
      const prophetenFiles = ['audio/abenteuer/wueste/geschichte-01-v1.mp3', 'images/abenteuer/wueste/etappe-bild-01.webp', 'images/abenteuer/spiele/wueste/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripWuesteFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripWuesteFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inWunderDir = (f: string) => WUNDER_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Wunder ships nothing of it', () => {
  it('every file that only Wunder uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(wunder).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inWunderDir(f))
    expect(leaks, `files of Wunder outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Wunder are only the three places that belong to it, none is on the lists of the others, and no folder with "wunder" in its name is missing', () => {
    expect([...WUNDER_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/wunder', 'images/abenteuer/spiele/wunder', 'images/abenteuer/wunder'])
    for (const d of WUNDER_ONLY_DIRS) {
      for (const list of [NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/wunder/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(WUNDER_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste]) for (const f of journeyFiles(j)) expect(inWunderDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Wunder out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-wunder-'))
    try {
      const prophetenFiles = ['audio/abenteuer/wunder/geschichte-01-v1.mp3', 'images/abenteuer/wunder/etappe-bild-01.webp', 'images/abenteuer/spiele/wunder/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripWunderFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripWunderFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inHeilungDir = (f: string) => HEILUNG_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Heilung ships nothing of it', () => {
  it('every file that only Heilung uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(heilung).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inHeilungDir(f))
    expect(leaks, `files of Heilung outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Heilung are only the three places that belong to it, none is on the lists of the others, and no folder with "heilung" in its name is missing', () => {
    expect([...HEILUNG_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/heilung', 'images/abenteuer/heilung', 'images/abenteuer/spiele/heilung'])
    for (const d of HEILUNG_ONLY_DIRS) {
      for (const list of [WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/heilung/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(HEILUNG_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder]) for (const f of journeyFiles(j)) expect(inHeilungDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Heilung out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-heilung-'))
    try {
      const prophetenFiles = ['audio/abenteuer/heilung/geschichte-01-v1.mp3', 'images/abenteuer/heilung/etappe-bild-01.webp', 'images/abenteuer/spiele/heilung/zeichen/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...prophetenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripHeilungFiles(out)
      for (const f of prophetenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripHeilungFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inGleichnisseDir = (f: string) => GLEICHNISSE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Gleichnisse ships nothing of it', () => {
  it('every file that only Gleichnisse uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(gleichnisse).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inGleichnisseDir(f))
    expect(leaks, `files of Gleichnisse outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Gleichnisse are only the three places that belong to it, none is on the lists of the others, and no folder with "gleichnisse" in its name is missing', () => {
    expect([...GLEICHNISSE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/gleichnisse', 'images/abenteuer/gleichnisse', 'images/abenteuer/spiele/gleichnisse'])
    for (const d of GLEICHNISSE_ONLY_DIRS) {
      for (const list of [HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/gleichnisse/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(GLEICHNISSE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung]) for (const f of journeyFiles(j)) expect(inGleichnisseDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Gleichnisse out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-gleichnisse-'))
    try {
      const gleichnisseFiles = ['audio/abenteuer/gleichnisse/geschichte-01-v1.mp3', 'images/abenteuer/gleichnisse/etappe-bild-01.webp', 'images/abenteuer/spiele/gleichnisse/graben/acker.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/propheten/friede/wiese.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...gleichnisseFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripGleichnisseFiles(out)
      for (const f of gleichnisseFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripGleichnisseFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inZachaeusDir = (f: string) => ZACHAEUS_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Zachaeus ships nothing of it', () => {
  it('every file that only Zachaeus uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(zachaeus).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inZachaeusDir(f))
    expect(leaks, `files of Zachaeus outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Zachaeus are only the three places that belong to it, none is on the lists of the others, and no folder with "zachaeus" in its name is missing', () => {
    expect([...ZACHAEUS_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/zachaeus', 'images/abenteuer/spiele/zachaeus', 'images/abenteuer/zachaeus'])
    for (const d of ZACHAEUS_ONLY_DIRS) {
      for (const list of [GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/zachaeus/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ZACHAEUS_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse]) for (const f of journeyFiles(j)) expect(inZachaeusDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Zachaeus out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-zachaeus-'))
    try {
      const zachaeusFiles = ['audio/abenteuer/zachaeus/geschichte-01-v1.mp3', 'images/abenteuer/zachaeus/etappe-bild-01.webp', 'images/abenteuer/spiele/zachaeus/klettern/baum.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/gleichnisse/graben/acker.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...zachaeusFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripZachaeusFiles(out)
      for (const f of zachaeusFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripZachaeusFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inLetztewocheDir = (f: string) => LETZTEWOCHE_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Letztewoche ships nothing of it', () => {
  it('every file that only Letztewoche uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(letztewoche).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inLetztewocheDir(f))
    expect(leaks, `files of Letztewoche outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Letztewoche are only the three places that belong to it, none is on the lists of the others, and no folder with "letztewoche" in its name is missing', () => {
    expect([...LETZTEWOCHE_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/letztewoche', 'images/abenteuer/letztewoche', 'images/abenteuer/spiele/letztewoche'])
    for (const d of LETZTEWOCHE_ONLY_DIRS) {
      for (const list of [ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/letztewoche/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(LETZTEWOCHE_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus]) for (const f of journeyFiles(j)) expect(inLetztewocheDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Letztewoche out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-letztewoche-'))
    try {
      const letztewocheFiles = ['audio/abenteuer/letztewoche/geschichte-01-v1.mp3', 'images/abenteuer/letztewoche/etappe-bild-01.webp', 'images/abenteuer/spiele/letztewoche/bereiten/strasse.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/propheten/etappe-bild-01.webp', 'images/abenteuer/spiele/zachaeus/klettern/baum.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...letztewocheFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripLetztewocheFiles(out)
      for (const f of letztewocheFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripLetztewocheFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inOsternDir = (f: string) => OSTERN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Ostern ships nothing of it', () => {
  it('every file that only Ostern uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(ostern).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inOsternDir(f))
    expect(leaks, `files of Ostern outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Ostern are only the three places that belong to it, none is on the lists of the others, and no folder with "ostern" in its name is missing', () => {
    expect([...OSTERN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/ostern', 'images/abenteuer/ostern', 'images/abenteuer/spiele/ostern'])
    for (const d of OSTERN_ONLY_DIRS) {
      for (const list of [LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/ostern/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(OSTERN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche]) for (const f of journeyFiles(j)) expect(inOsternDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Ostern out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-ostern-'))
    try {
      const osternFiles = ['audio/abenteuer/ostern/geschichte-01-v1.mp3', 'images/abenteuer/ostern/etappe-bild-01.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'audio/abenteuer/samuel/geschichte-01-v1.mp3', 'images/abenteuer/letztewoche/etappe-bild-01.webp', 'images/abenteuer/spiele/letztewoche/bereiten/strasse.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...osternFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripOsternFiles(out)
      for (const f of osternFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripOsternFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inPfingstenDir = (f: string) => PFINGSTEN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Pfingsten ships nothing of it', () => {
  it('every file that only Pfingsten uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(pfingsten).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inPfingstenDir(f))
    expect(leaks, `files of Pfingsten outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Pfingsten are only the three places that belong to it, none is on the lists of the others, and no folder with "pfingsten" in its name is missing', () => {
    expect([...PFINGSTEN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/pfingsten', 'images/abenteuer/pfingsten', 'images/abenteuer/spiele/pfingsten'])
    for (const d of PFINGSTEN_ONLY_DIRS) {
      for (const list of [OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/pfingsten/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(PFINGSTEN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern]) for (const f of journeyFiles(j)) expect(inPfingstenDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Pfingsten out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-pfingsten-'))
    try {
      const pfingstenFiles = ['audio/abenteuer/pfingsten/geschichte-01-v1.mp3', 'images/abenteuer/pfingsten/etappe-bild-01.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...pfingstenFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripPfingstenFiles(out)
      for (const f of pfingstenFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripPfingstenFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inPaulusDir = (f: string) => PAULUS_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Paulus ships nothing of it', () => {
  it('every file that only Paulus uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(paulus).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inPaulusDir(f))
    expect(leaks, `files of Paulus outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Paulus are only the three places that belong to it, none is on the lists of the others, and no folder with "paulus" in its name is missing', () => {
    expect([...PAULUS_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/paulus', 'images/abenteuer/paulus', 'images/abenteuer/spiele/paulus'])
    for (const d of PAULUS_ONLY_DIRS) {
      for (const list of [PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^paulus$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(PAULUS_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten]) for (const f of journeyFiles(j)) expect(inPaulusDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Paulus out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-paulus-'))
    try {
      const paulusFiles = ['audio/abenteuer/paulus/geschichte-01-v1.mp3', 'images/abenteuer/paulus/etappe-bild-01.webp', 'images/abenteuer/spiele/paulus/segel/meer.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...paulusFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripPaulusFiles(out)
      for (const f of paulusFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripPaulusFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inPaulusromDir = (f: string) => PAULUSROM_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Bis nach Rom ships nothing of it', () => {
  it('every file that only Bis nach Rom uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(paulusrom).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inPaulusromDir(f))
    expect(leaks, `files of Bis nach Rom outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Bis nach Rom are only the three places that belong to it, none is on the lists of the others, and no folder with "paulusrom" in its name is missing', () => {
    expect([...PAULUSROM_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/paulusrom', 'images/abenteuer/paulusrom', 'images/abenteuer/spiele/paulusrom'])
    for (const d of PAULUSROM_ONLY_DIRS) {
      for (const list of [PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^paulusrom$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(PAULUSROM_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus]) for (const f of journeyFiles(j)) expect(inPaulusromDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Bis nach Rom out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-paulusrom-'))
    try {
      const paulusromFiles = ['audio/abenteuer/paulusrom/geschichte-01-v1.mp3', 'images/abenteuer/paulusrom/etappe-bild-01-v2.webp', 'images/abenteuer/spiele/paulusrom/bretter/bucht.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...paulusromFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripPaulusromFiles(out)
      for (const f of paulusromFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripPaulusromFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inOffenbarungDir = (f: string) => OFFENBARUNG_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Alles wird neu ships nothing of it', () => {
  it('every file that only Alles wird neu uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(offenbarung).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inOffenbarungDir(f))
    expect(leaks, `files of Alles wird neu outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Alles wird neu are only the three places that belong to it, none is on the lists of the others, and no folder with "offenbarung" in its name is missing', () => {
    expect([...OFFENBARUNG_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/offenbarung', 'images/abenteuer/offenbarung', 'images/abenteuer/spiele/offenbarung'])
    for (const d of OFFENBARUNG_ONLY_DIRS) {
      for (const list of [PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^offenbarung$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(OFFENBARUNG_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom]) for (const f of journeyFiles(j)) expect(inOffenbarungDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Alles wird neu out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-offenbarung-'))
    try {
      const offenbarungFiles = ['audio/abenteuer/offenbarung/geschichte-01-v1.mp3', 'images/abenteuer/offenbarung/etappe-bild-01.webp', 'images/abenteuer/spiele/offenbarung/lob/welt.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...offenbarungFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripOffenbarungFiles(out)
      for (const f of offenbarungFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripOffenbarungFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inSohnDir = (f: string) => SOHN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Der verlorene Sohn ships nothing of it', () => {
  it('every file that only Der verlorene Sohn uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(sohn).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inSohnDir(f))
    expect(leaks, `files of Der verlorene Sohn outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Der verlorene Sohn are only the three places that belong to it, none is on the lists of the others, and no folder with "sohn" in its name is missing', () => {
    expect([...SOHN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/sohn', 'images/abenteuer/sohn', 'images/abenteuer/spiele/sohn'])
    for (const d of SOHN_ONLY_DIRS) {
      for (const list of [OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^sohn$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(SOHN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung]) for (const f of journeyFiles(j)) expect(inSohnDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Der verlorene Sohn out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-sohn-'))
    try {
      const sohnFiles = ['audio/abenteuer/sohn/geschichte-01-v1.mp3', 'images/abenteuer/sohn/etappe-bild-01.webp', 'images/abenteuer/spiele/sohn/lob/welt.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...sohnFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripSohnFiles(out)
      for (const f of sohnFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripSohnFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inIchbinDir = (f: string) => ICHBIN_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Jesus erzählt von sich ships nothing of it', () => {
  it('every file that only Jesus erzählt von sich uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(ichbin).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inIchbinDir(f))
    expect(leaks, `files of Jesus erzählt von sich outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Jesus erzählt von sich are only the three places that belong to it, none is on the lists of the others, and no folder with "ichbin" in its name is missing', () => {
    expect([...ICHBIN_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/ichbin', 'images/abenteuer/ichbin', 'images/abenteuer/spiele/ichbin'])
    for (const d of ICHBIN_ONLY_DIRS) {
      for (const list of [SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^ichbin$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(ICHBIN_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn]) for (const f of journeyFiles(j)) expect(inIchbinDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Jesus erzählt von sich out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-ichbin-'))
    try {
      const ichbinFiles = ['audio/abenteuer/ichbin/geschichte-01-v1.mp3', 'images/abenteuer/ichbin/etappe-bild-01.webp', 'images/abenteuer/spiele/ichbin/wehen/hof.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...ichbinFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripIchbinFiles(out)
      for (const f of ichbinFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripIchbinFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inBergpredigtDir = (f: string) => BERGPREDIGT_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Die Bergpredigt ships nothing of it', () => {
  it('every file that only Die Bergpredigt uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(bergpredigt).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inBergpredigtDir(f))
    expect(leaks, `files of Die Bergpredigt outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Die Bergpredigt are only the three places that belong to it, none is on the lists of the others, and no folder with "bergpredigt" in its name is missing', () => {
    expect([...BERGPREDIGT_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/bergpredigt', 'images/abenteuer/bergpredigt', 'images/abenteuer/spiele/bergpredigt'])
    for (const d of BERGPREDIGT_ONLY_DIRS) {
      for (const list of [ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^bergpredigt$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(BERGPREDIGT_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin]) for (const f of journeyFiles(j)) expect(inBergpredigtDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Die Bergpredigt out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-bergpredigt-'))
    try {
      const bergpredigtFiles = ['audio/abenteuer/bergpredigt/geschichte-01-v1.mp3', 'images/abenteuer/bergpredigt/etappe-bild-01.webp', 'images/abenteuer/spiele/bergpredigt/selig/wiese.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...bergpredigtFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripBergpredigtFiles(out)
      for (const f of bergpredigtFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripBergpredigtFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inSimsonDir = (f: string) => SIMSON_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Simson ships nothing of it', () => {
  it('every file that only Simson uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(simson).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inSimsonDir(f))
    expect(leaks, `files of Simson outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Simson are only the three places that belong to it, none is on the lists of the others, and no folder with "simson" in its name is missing', () => {
    expect([...SIMSON_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/simson', 'images/abenteuer/simson', 'images/abenteuer/spiele/simson'])
    for (const d of SIMSON_ONLY_DIRS) {
      for (const list of [BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^simson$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(SIMSON_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt]) for (const f of journeyFiles(j)) expect(inSimsonDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Simson out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-simson-'))
    try {
      const simsonFiles = ['audio/abenteuer/simson/geschichte-01-v1.mp3', 'images/abenteuer/simson/etappe-bild-01.webp', 'images/abenteuer/spiele/simson/meiden/tisch.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...simsonFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripSimsonFiles(out)
      for (const f of simsonFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripSimsonFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inJohannesDir = (f: string) => JOHANNES_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Johannes ships nothing of it', () => {
  it('every file that only Johannes uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(johannes).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inJohannesDir(f))
    expect(leaks, `files of Johannes outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Johannes are only the three places that belong to it, none is on the lists of the others, and no folder with "johannes" in its name is missing', () => {
    expect([...JOHANNES_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/johannes', 'images/abenteuer/johannes', 'images/abenteuer/spiele/johannes'])
    for (const d of JOHANNES_ONLY_DIRS) {
      for (const list of [SIMSON_ONLY_DIRS, BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^johannes$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(JOHANNES_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson]) for (const f of journeyFiles(j)) expect(inJohannesDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Johannes out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-johannes-'))
    try {
      const johannesFiles = ['audio/abenteuer/johannes/geschichte-01-v1.mp3', 'images/abenteuer/johannes/etappe-bild-01.webp', 'images/abenteuer/spiele/johannes/gebaerde/vorhof.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...johannesFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripJohannesFiles(out)
      for (const f of johannesFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripJohannesFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inHiskiaDir = (f: string) => HISKIA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Hiskia ships nothing of it', () => {
  it('every file that only Hiskia uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(hiskia).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inHiskiaDir(f))
    expect(leaks, `files of Hiskia outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Hiskia are only the three places that belong to it, none is on the lists of the others, and no folder with "hiskia" in its name is missing', () => {
    expect([...HISKIA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/hiskia', 'images/abenteuer/hiskia', 'images/abenteuer/spiele/hiskia'])
    for (const d of HISKIA_ONLY_DIRS) {
      for (const list of [JOHANNES_ONLY_DIRS, SIMSON_ONLY_DIRS, BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^hiskia$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(HISKIA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes]) for (const f of journeyFiles(j)) expect(inHiskiaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Hiskia out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-hiskia-'))
    try {
      const hiskiaFiles = ['audio/abenteuer/hiskia/geschichte-01-v1.mp3', 'images/abenteuer/hiskia/etappe-bild-01.webp', 'images/abenteuer/spiele/hiskia/laufwege/karte.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...hiskiaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripHiskiaFiles(out)
      for (const f of hiskiaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripHiskiaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inJosiaDir = (f: string) => JOSIA_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Josia ships nothing of it', () => {
  it('every file that only Josia uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(josia).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inJosiaDir(f))
    expect(leaks, `files of Josia outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Josia are only the three places that belong to it, none is on the lists of the others, and no folder with "josia" in its name is missing', () => {
    expect([...JOSIA_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/josia', 'images/abenteuer/josia', 'images/abenteuer/spiele/josia'])
    for (const d of JOSIA_ONLY_DIRS) {
      for (const list of [HISKIA_ONLY_DIRS, JOHANNES_ONLY_DIRS, SIMSON_ONLY_DIRS, BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^josia$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(JOSIA_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia]) for (const f of journeyFiles(j)) expect(inJosiaDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Josia out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-josia-'))
    try {
      const josiaFiles = ['audio/abenteuer/josia/geschichte-01-v1.mp3', 'images/abenteuer/josia/etappe-bild-01.webp', 'images/abenteuer/spiele/josia/mauerwerk/wand-1.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...josiaFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripJosiaFiles(out)
      for (const f of josiaFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripJosiaFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inHeimkehrDir = (f: string) => HEIMKEHR_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Heimkehr ships nothing of it', () => {
  it('every file that only Heimkehr uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia, josia].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(heimkehr).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inHeimkehrDir(f))
    expect(leaks, `files of Heimkehr outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Heimkehr are only the three places that belong to it, none is on the lists of the others, and no folder with "heimkehr" in its name is missing', () => {
    expect([...HEIMKEHR_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/heimkehr', 'images/abenteuer/heimkehr', 'images/abenteuer/spiele/heimkehr'])
    for (const d of HEIMKEHR_ONLY_DIRS) {
      for (const list of [JOSIA_ONLY_DIRS, HISKIA_ONLY_DIRS, JOHANNES_ONLY_DIRS, SIMSON_ONLY_DIRS, BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^heimkehr$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(HEIMKEHR_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia, josia]) for (const f of journeyFiles(j)) expect(inHeimkehrDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Heimkehr out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-heimkehr-'))
    try {
      const heimkehrFiles = ['audio/abenteuer/heimkehr/geschichte-01-v1.mp3', 'images/abenteuer/heimkehr/etappe-bild-01.webp', 'images/abenteuer/spiele/heimkehr/umladen/hof.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...heimkehrFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripHeimkehrFiles(out)
      for (const f of heimkehrFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripHeimkehrFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})

const inHiobDir = (f: string) => HIOB_ONLY_DIRS.some((d) => f.startsWith(`${d}/`))

describe('a build without Hiob ships nothing of it', () => {
  it('every file that only Hiob uses lies in a folder that the normal build removes', () => {
    const others = new Set([...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia, josia, heimkehr].flatMap((j) => journeyFiles(j)))
    const app = /^audio\/abenteuer\/(klang|musik)-/
    const only = journeyFiles(hiob).filter((f) => !others.has(f) && !app.test(f))
    const leaks = only.filter((f) => !inHiobDir(f))
    expect(leaks, `files of Hiob outside the folders that are removed: ${leaks.join(', ')}`).toEqual([])
  })

  it('the folders of Hiob are only the three places that belong to it, none is on the lists of the others, and no folder with "hiob" in its name is missing', () => {
    expect([...HIOB_ONLY_DIRS].sort()).toEqual(['audio/abenteuer/hiob', 'images/abenteuer/hiob', 'images/abenteuer/spiele/hiob'])
    for (const d of HIOB_ONLY_DIRS) {
      for (const list of [HEIMKEHR_ONLY_DIRS, JOSIA_ONLY_DIRS, HISKIA_ONLY_DIRS, JOHANNES_ONLY_DIRS, SIMSON_ONLY_DIRS, BERGPREDIGT_ONLY_DIRS, ICHBIN_ONLY_DIRS, SOHN_ONLY_DIRS, OFFENBARUNG_ONLY_DIRS, PAULUSROM_ONLY_DIRS, PAULUS_ONLY_DIRS, PFINGSTEN_ONLY_DIRS, OSTERN_ONLY_DIRS, LETZTEWOCHE_ONLY_DIRS, ZACHAEUS_ONLY_DIRS, GLEICHNISSE_ONLY_DIRS, HEILUNG_ONLY_DIRS, WUNDER_ONLY_DIRS, NOAH_ONLY_DIRS, ADAM_ONLY_DIRS, BABEL_ONLY_DIRS, ABRAHAM_ONLY_DIRS, JAKOB_ONLY_DIRS, JOSUA_ONLY_DIRS, GIDEON_ONLY_DIRS, MOSE_ONLY_DIRS, JONA_ONLY_DIRS, DANIEL_ONLY_DIRS, ELIA_ONLY_DIRS, RUT_ONLY_DIRS, SAMUEL_ONLY_DIRS, DAVID_ONLY_DIRS, SALOMO_ONLY_DIRS, ELISA_ONLY_DIRS, ESTER_ONLY_DIRS, NEHEMIA_ONLY_DIRS, PROPHETEN_ONLY_DIRS, WEIHNACHTEN_ONLY_DIRS, TAUFE_ONLY_DIRS, FREUNDE_ONLY_DIRS, WUESTE_ONLY_DIRS]) expect(list, d).not.toContain(d)
    }
    const found: string[] = []
    for (const base of ['public/images/abenteuer', 'public/audio/abenteuer', 'public/images/abenteuer/spiele']) {
      for (const n of readdirSync(base)) if (/^hiob$/i.test(n) && !n.includes('.')) found.push(`${base.replace('public/', '')}/${n}`)
    }
    for (const d of found) expect(HIOB_ONLY_DIRS, d).toContain(d)
    for (const j of [...journeys, noah, adamEva, babel, abraham, jakob, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, paulus, paulusrom, offenbarung, sohn, ichbin, bergpredigt, simson, johannes, hiskia, josia, heimkehr]) for (const f of journeyFiles(j)) expect(inHiobDir(f), `${j.id}: ${f}`).toBe(false)
  })

  it('removing takes the folders of Hiob out of a build and leaves everything else (the other journeys, the sounds)', () => {
    const out = mkdtempSync(join(tmpdir(), 'lk-build-hiob-'))
    try {
      const hiobFiles = ['audio/abenteuer/hiob/geschichte-01-v1.mp3', 'images/abenteuer/hiob/etappe-bild-01.webp', 'images/abenteuer/spiele/hiob/umfuellen/hof.webp']
      const keep = ['images/abenteuer/josef/etappe-01.webp', 'images/abenteuer/ostern/etappe-bild-02.webp', 'images/abenteuer/spiele/ostern/fischzug/see.webp', 'images/abenteuer/spiele/pfingsten/wagen/fern.webp', 'audio/abenteuer/klang-stern.mp3']
      for (const f of [...hiobFiles, ...keep]) {
        mkdirSync(join(out, f, '..'), { recursive: true })
        writeFileSync(join(out, f), 'x')
      }
      stripHiobFiles(out)
      for (const f of hiobFiles) expect(existsSync(join(out, f)), f).toBe(false)
      for (const f of keep) expect(existsSync(join(out, f)), f).toBe(true)
      expect(() => stripHiobFiles(out)).not.toThrow()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})
