import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { journeyById } from '@/data/adventures'
import { abraham } from '@/data/adventures/abraham'
import { adamEva } from '@/data/adventures/adameva'
import { babel } from '@/data/adventures/babel'
import { gideon } from '@/data/adventures/gideon'
import { jakob } from '@/data/adventures/jakob'
import { josef } from '@/data/adventures/josef'
import { josua } from '@/data/adventures/josua'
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
import { pfingsten } from '@/data/adventures/pfingsten'
import { paulusrom } from '@/data/adventures/paulusrom'
import { paulus } from '@/data/adventures/paulus'
import { noah } from '@/data/adventures/noah'
import { journeyFiles } from '@/utils/journeyFiles'
import { MUSIC_FILES } from '@/utils/sfxFiles'

// every adventure has its own music: at least three pieces (Anton, 21.10.2026), so that one hears more than one piece
const ALL = [josef, noah, adamEva, abraham, jakob, babel, josua, gideon, mose, jona, daniel, elia, rut, samuel, david, salomo, elisa, ester, nehemia, propheten, weihnachten, taufe, freunde, wueste, wunder, heilung, gleichnisse, zachaeus, letztewoche, ostern, pfingsten, offenbarung, paulus, paulusrom, sohn, ichbin, bergpredigt, simson, johannes, hiskia, josia, heimkehr, hiob]

describe('the music of the journeys', () => {
  for (const j of ALL) {
    it(`${j.id} has its own pieces: files exist, are in the pack, and the general pieces stay out`, () => {
      expect(j.music!.length).toBeGreaterThanOrEqual(3)
      expect(new Set(j.music).size).toBe(j.music!.length)
      const files = journeyFiles(j)
      for (const m of j.music!) {
        expect(existsSync(`public/${m}`), m).toBe(true)
        expect(statSync(`public/${m}`).size, `${m} is a real piece`).toBeGreaterThan(200 * 1024)
        expect(files).toContain(m)
      }
      for (const g of MUSIC_FILES) expect(files, g).not.toContain(g)
    })
  }

  it('different adventures have different music (no file twice)', () => {
    const all = ALL.flatMap((j) => j.music!)
    expect(new Set(all).size).toBe(all.length)
  })

  it('a journey without its own music gets the general pieces in its pack', () => {
    const plain = { ...josef, music: undefined }
    const files = journeyFiles(plain)
    for (const g of MUSIC_FILES) expect(files, g).toContain(g)
    expect(journeyById('josef')).toBeDefined()
  })
})
