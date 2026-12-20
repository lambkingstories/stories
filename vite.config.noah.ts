import { rmSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * The folders (below the build folder) that belong to ONE hidden journey alone: its pictures, the pictures of its games, its recordings and its
 * music. A build that does not contain the journey (see `src/data/adventures/index.ts`) takes them out again; the hidden test build keeps them.
 * A new folder that only that journey uses has to be listed here (the tests find the ones that are missing).
 */

/** The folders that belong to the journey "Noah" alone. */
export const NOAH_ONLY_DIRS = [
  'images/abenteuer/noah',
  'images/abenteuer/spiele/noah',
  'images/abenteuer/spiele/wimmel-noah',
  'images/abenteuer/spiele/memory-paare',
  'images/abenteuer/spiele/bauen',
  'images/abenteuer/spiele/teilen',
  'images/abenteuer/spiele/tiere',
  'images/abenteuer/spiele/punkte',
  'images/abenteuer/spiele/steuern',
  'images/abenteuer/spiele/altar',
  'audio/abenteuer/noah'
]

/**
 * The folders that belong to the journey "Adam und Eva" (id `adam-eva`) alone. Rule for everybody who delivers files for it: pictures of the
 * stages, the map, the medal and the gift go into `images/abenteuer/adam-eva/`, the pictures of its games into
 * `images/abenteuer/spiele/adam-eva/<game>/` (never into a folder that Josef or Noah use), the recordings and the music into
 * `audio/abenteuer/adam-eva/`.
 */
export const ADAM_ONLY_DIRS = ['images/abenteuer/adam-eva', 'images/abenteuer/spiele/adam-eva', 'audio/abenteuer/adam-eva']

/** The folders that belong to the journey "Der Turm von Babel" (id `babel`) alone, in the same three places as Adam and Eve. */
export const BABEL_ONLY_DIRS = ['images/abenteuer/babel', 'images/abenteuer/spiele/babel', 'audio/abenteuer/babel']

/** The folders that belong to the journey "Abraham" (id `abraham`) alone, in the same three places as Adam and Eve. */
export const ABRAHAM_ONLY_DIRS = ['images/abenteuer/abraham', 'images/abenteuer/spiele/abraham', 'audio/abenteuer/abraham']

/** The folders that belong to the journey "Jakob" (id `jakob`) alone, in the same three places as Adam and Eve. */
export const JAKOB_ONLY_DIRS = ['images/abenteuer/jakob', 'images/abenteuer/spiele/jakob', 'audio/abenteuer/jakob']

/** The folders that belong to the journey "Josua" (id `josua`) alone, in the same three places as Adam and Eve. */
export const JOSUA_ONLY_DIRS = ['images/abenteuer/josua', 'images/abenteuer/spiele/josua', 'audio/abenteuer/josua']

/** The folders that belong to the journey "Gideon" (id `gideon`) alone, in the same three places as Adam and Eva. */
export const GIDEON_ONLY_DIRS = ['images/abenteuer/gideon', 'images/abenteuer/spiele/gideon', 'audio/abenteuer/gideon']

/** The folders that belong to the journey "Mose" (id `mose`) alone, in the same three places as Adam and Eva. */
export const MOSE_ONLY_DIRS = ['images/abenteuer/mose', 'images/abenteuer/spiele/mose', 'audio/abenteuer/mose']

/** The folders that belong to the journey "Jona" (id `jona`) alone, in the same three places as Adam and Eva. */
export const JONA_ONLY_DIRS = ['images/abenteuer/jona', 'images/abenteuer/spiele/jona', 'audio/abenteuer/jona']

/** The folders that belong to the journey "Daniel" (id `daniel`) alone, in the same three places as Adam and Eva. */
export const DANIEL_ONLY_DIRS = ['images/abenteuer/daniel', 'images/abenteuer/spiele/daniel', 'audio/abenteuer/daniel']

function strip(outDir: string, dirs: string[]) {
  for (const dir of dirs) rmSync(resolve(outDir, dir), { recursive: true, force: true })
}

/** Takes the folders of Noah out of a finished build. */
export function stripNoahFiles(outDir: string) {
  strip(outDir, NOAH_ONLY_DIRS)
}

/** Takes the folders of Adam and Eve out of a finished build. */
export function stripAdamFiles(outDir: string) {
  strip(outDir, ADAM_ONLY_DIRS)
}

/** Takes the folders of the Tower of Babel out of a finished build. */
export function stripBabelFiles(outDir: string) {
  strip(outDir, BABEL_ONLY_DIRS)
}

/** Takes the folders of Abraham out of a finished build. */
export function stripAbrahamFiles(outDir: string) {
  strip(outDir, ABRAHAM_ONLY_DIRS)
}

/** Takes the folders of Jakob out of a finished build. */
export function stripJakobFiles(outDir: string) {
  strip(outDir, JAKOB_ONLY_DIRS)
}

/** Takes the folders of Josua out of a finished build. */
export function stripJosuaFiles(outDir: string) {
  strip(outDir, JOSUA_ONLY_DIRS)
}

/** Takes the folders of Gideon out of a finished build. */
export function stripGideonFiles(outDir: string) {
  strip(outDir, GIDEON_ONLY_DIRS)
}

/** Takes the folders of Mose out of a finished build. */
export function stripMoseFiles(outDir: string) {
  strip(outDir, MOSE_ONLY_DIRS)
}

/** Takes the folders of Jona out of a finished build. */
export function stripJonaFiles(outDir: string) {
  strip(outDir, JONA_ONLY_DIRS)
}

/** Takes the folders of Daniel out of a finished build. */
export function stripDanielFiles(outDir: string) {
  strip(outDir, DANIEL_ONLY_DIRS)
}

/** The folders that belong to the journey "Elia" (id `elia`) alone, in the same three places as Adam and Eva. */
export const ELIA_ONLY_DIRS = ['images/abenteuer/elia', 'images/abenteuer/spiele/elia', 'audio/abenteuer/elia']

/** Takes the folders of Elia out of a finished build. */
export function stripEliaFiles(outDir: string) {
  strip(outDir, ELIA_ONLY_DIRS)
}

/** The folders that belong to the journey "Rut" (id `rut`) alone, in the same three places as Adam and Eva. */
export const RUT_ONLY_DIRS = ['images/abenteuer/rut', 'images/abenteuer/spiele/rut', 'audio/abenteuer/rut']

/** Takes the folders of Rut out of a finished build. */
export function stripRutFiles(outDir: string) {
  strip(outDir, RUT_ONLY_DIRS)
}

/** The folders that belong to the journey "Samuel und Saul" (id `samuel`) alone, in the same three places as Adam and Eva. */
export const SAMUEL_ONLY_DIRS = ['images/abenteuer/samuel', 'images/abenteuer/spiele/samuel', 'audio/abenteuer/samuel']

/** Takes the folders of Samuel und Saul out of a finished build. */
export function stripSamuelFiles(outDir: string) {
  strip(outDir, SAMUEL_ONLY_DIRS)
}

/** The folders that belong to the journey "David" (id `david`) alone, in the same three places as Adam and Eva. */
export const DAVID_ONLY_DIRS = ['images/abenteuer/david', 'images/abenteuer/spiele/david', 'audio/abenteuer/david']

/** Takes the folders of David out of a finished build. */
export function stripDavidFiles(outDir: string) {
  strip(outDir, DAVID_ONLY_DIRS)
}

/** The folders that belong to the journey "Solomon" (id `salomo`) alone, in the same three places as Adam and Eva. */
export const SALOMO_ONLY_DIRS = ['images/abenteuer/salomo', 'images/abenteuer/spiele/salomo', 'audio/abenteuer/salomo']

/** Takes the folders of Solomon out of a finished build. */
export function stripSalomoFiles(outDir: string) {
  strip(outDir, SALOMO_ONLY_DIRS)
}

/** The folders that belong to the journey "Elisha" (id `elisa`) alone, in the same three places as Adam and Eva. */
export const ELISA_ONLY_DIRS = ['images/abenteuer/elisa', 'images/abenteuer/spiele/elisa', 'audio/abenteuer/elisa']

/** Takes the folders of Elisha out of a finished build. */
export function stripElisaFiles(outDir: string) {
  strip(outDir, ELISA_ONLY_DIRS)
}

/** The folders that belong to the journey "Esther" (id `ester`) alone, in the same three places as Adam and Eve. */
export const ESTER_ONLY_DIRS = ['images/abenteuer/ester', 'images/abenteuer/spiele/ester', 'audio/abenteuer/ester']

/** Takes the folders of Esther out of a finished build. */
export function stripEsterFiles(outDir: string) {
  strip(outDir, ESTER_ONLY_DIRS)
}

/** The folders that belong to the journey "Nehemiah" (id `nehemia`) alone, in the same three places as Adam and Eve. */
export const NEHEMIA_ONLY_DIRS = ['images/abenteuer/nehemia', 'images/abenteuer/spiele/nehemia', 'audio/abenteuer/nehemia']

/** Takes the folders of Nehemiah out of a finished build. */
export function stripNehemiaFiles(outDir: string) {
  strip(outDir, NEHEMIA_ONLY_DIRS)
}

/** The folders that belong to the journey "Propheten" (id `propheten`) alone, in the same three places as Adam and Eve. */
export const PROPHETEN_ONLY_DIRS = ['images/abenteuer/propheten', 'images/abenteuer/spiele/propheten', 'audio/abenteuer/propheten']

/** Takes the folders of Propheten out of a finished build. */
export function stripProphetenFiles(outDir: string) {
  strip(outDir, PROPHETEN_ONLY_DIRS)
}

/** The folders that belong to the journey "Weihnachten" (id `weihnachten`) alone, in the same three places as Adam and Eve. */
export const WEIHNACHTEN_ONLY_DIRS = ['images/abenteuer/weihnachten', 'images/abenteuer/spiele/weihnachten', 'audio/abenteuer/weihnachten']

/** Takes the folders of Weihnachten out of a finished build. */
export function stripWeihnachtenFiles(outDir: string) {
  strip(outDir, WEIHNACHTEN_ONLY_DIRS)
}

/** The folders that belong to the journey "Taufe" (id `taufe`) alone, in the same three places as Adam and Eve. */
export const TAUFE_ONLY_DIRS = ['images/abenteuer/taufe', 'images/abenteuer/spiele/taufe', 'audio/abenteuer/taufe']

/** Takes the folders of Taufe out of a finished build. */
export function stripTaufeFiles(outDir: string) {
  strip(outDir, TAUFE_ONLY_DIRS)
}

/** The folders that belong to the journey "Freunde" (id `freunde`) alone, in the same three places as Adam and Eve. */
export const FREUNDE_ONLY_DIRS = ['images/abenteuer/freunde', 'images/abenteuer/spiele/freunde', 'audio/abenteuer/freunde']

/** Takes the folders of Freunde out of a finished build. */
export function stripFreundeFiles(outDir: string) {
  strip(outDir, FREUNDE_ONLY_DIRS)
}

/** The folders that belong to the journey "Das Volk in der Wüste" (id `wueste`) alone, in the same three places as Adam and Eve. */
export const WUESTE_ONLY_DIRS = ['images/abenteuer/wueste', 'images/abenteuer/spiele/wueste', 'audio/abenteuer/wueste']

/** Takes the folders of Wüste out of a finished build. */
export function stripWuesteFiles(outDir: string) {
  strip(outDir, WUESTE_ONLY_DIRS)
}

/** The folders that belong to the journey "Jesu Wunder am See" (id `wunder`) alone, in the same three places as Adam and Eve. */
export const WUNDER_ONLY_DIRS = ['images/abenteuer/wunder', 'images/abenteuer/spiele/wunder', 'audio/abenteuer/wunder']

/** Takes the folders of Wunder out of a finished build. */
export function stripWunderFiles(outDir: string) {
  strip(outDir, WUNDER_ONLY_DIRS)
}

/** The folders that belong to the journey "Jesus heilt" (id `heilung`) alone, in the same three places as Adam and Eve. */
export const HEILUNG_ONLY_DIRS = ['images/abenteuer/heilung', 'images/abenteuer/spiele/heilung', 'audio/abenteuer/heilung']

/** Takes the folders of Heilung out of a finished build. */
export function stripHeilungFiles(outDir: string) {
  strip(outDir, HEILUNG_ONLY_DIRS)
}

/** The folders that belong to the journey "Geschichten von Jesus" (id `gleichnisse`) alone, in the same three places as Adam and Eve. */
export const GLEICHNISSE_ONLY_DIRS = ['images/abenteuer/gleichnisse', 'images/abenteuer/spiele/gleichnisse', 'audio/abenteuer/gleichnisse']

/** Takes the folders of Gleichnisse out of a finished build. */
export function stripGleichnisseFiles(outDir: string) {
  strip(outDir, GLEICHNISSE_ONLY_DIRS)
}

/** The folders that belong to the journey "Zachäus und Lazarus" (id `zachaeus`) alone, in the same three places as Adam and Eve. */
export const ZACHAEUS_ONLY_DIRS = ['images/abenteuer/zachaeus', 'images/abenteuer/spiele/zachaeus', 'audio/abenteuer/zachaeus']

/** Takes the folders of Zachäus out of a finished build. */
export function stripZachaeusFiles(outDir: string) {
  strip(outDir, ZACHAEUS_ONLY_DIRS)
}

/** The folders that belong to the journey "Die letzte Woche" (id `letztewoche`) alone, in the same three places as Adam and Eve. */
export const LETZTEWOCHE_ONLY_DIRS = ['images/abenteuer/letztewoche', 'images/abenteuer/spiele/letztewoche', 'audio/abenteuer/letztewoche']

/** Takes the folders of Die letzte Woche out of a finished build. */
export function stripLetztewocheFiles(outDir: string) {
  strip(outDir, LETZTEWOCHE_ONLY_DIRS)
}

/** The folders that belong to the journey "Ostern" (id `ostern`) alone, in the same three places as Adam and Eve. */
export const OSTERN_ONLY_DIRS = ['images/abenteuer/ostern', 'images/abenteuer/spiele/ostern', 'audio/abenteuer/ostern']

/** Takes the folders of Ostern out of a finished build. */
export function stripOsternFiles(outDir: string) {
  strip(outDir, OSTERN_ONLY_DIRS)
}

/** The folders that belong to the journey "Pfingsten" (id `pfingsten`) alone, in the same three places as Adam and Eve. */
export const PFINGSTEN_ONLY_DIRS = ['images/abenteuer/pfingsten', 'images/abenteuer/spiele/pfingsten', 'audio/abenteuer/pfingsten']

/** Takes the folders of Pfingsten out of a finished build. */
export function stripPfingstenFiles(outDir: string) {
  strip(outDir, PFINGSTEN_ONLY_DIRS)
}

/** The folders that belong to the journey "Paulus" (id `paulus`, part 1) alone, in the same three places as Adam and Eve. */
export const PAULUS_ONLY_DIRS = ['images/abenteuer/paulus', 'images/abenteuer/spiele/paulus', 'audio/abenteuer/paulus']

/** Takes the folders of Paulus out of a finished build. */
export function stripPaulusFiles(outDir: string) {
  strip(outDir, PAULUS_ONLY_DIRS)
}

/** The folders that belong to the journey "Bis nach Rom" (id `paulusrom`) alone, in the same three places as Adam and Eve. */
export const PAULUSROM_ONLY_DIRS = ['images/abenteuer/paulusrom', 'images/abenteuer/spiele/paulusrom', 'audio/abenteuer/paulusrom']

/** Takes the folders of "Bis nach Rom" out of a finished build. */
export function stripPaulusromFiles(outDir: string) {
  strip(outDir, PAULUSROM_ONLY_DIRS)
}

/** The folders that belong to the journey "Alles wird neu" (id `offenbarung`) alone, in the same three places as Adam and Eve. */
export const OFFENBARUNG_ONLY_DIRS = ['images/abenteuer/offenbarung', 'images/abenteuer/spiele/offenbarung', 'audio/abenteuer/offenbarung']

/** Takes the folders of "Alles wird neu" out of a finished build. */
export function stripOffenbarungFiles(outDir: string) {
  strip(outDir, OFFENBARUNG_ONLY_DIRS)
}

/** The folders that belong to the journey "Der verlorene Sohn" (id `sohn`) alone, in the same three places as Adam and Eve. */
export const SOHN_ONLY_DIRS = ['images/abenteuer/sohn', 'images/abenteuer/spiele/sohn', 'audio/abenteuer/sohn']

/** Takes the folders of "Der verlorene Sohn" out of a finished build. */
export function stripSohnFiles(outDir: string) {
  strip(outDir, SOHN_ONLY_DIRS)
}

/** The folders that belong to the journey "Jesus erzählt von sich" (id `ichbin`) alone, in the same three places as Adam and Eve. */
export const ICHBIN_ONLY_DIRS = ['images/abenteuer/ichbin', 'images/abenteuer/spiele/ichbin', 'audio/abenteuer/ichbin']

/** Takes the folders of "Jesus erzählt von sich" out of a finished build. */
export function stripIchbinFiles(outDir: string) {
  strip(outDir, ICHBIN_ONLY_DIRS)
}

/** The folders that belong to the journey "Die Bergpredigt" (id `bergpredigt`) alone, in the same three places as Adam and Eve. */
export const BERGPREDIGT_ONLY_DIRS = ['images/abenteuer/bergpredigt', 'images/abenteuer/spiele/bergpredigt', 'audio/abenteuer/bergpredigt']

/** Takes the folders of "Die Bergpredigt" out of a finished build. */
export function stripBergpredigtFiles(outDir: string) {
  strip(outDir, BERGPREDIGT_ONLY_DIRS)
}

/** The folders that belong to the journey "Simson" (id `simson`) alone, in the same three places as Adam and Eve. */
export const SIMSON_ONLY_DIRS = ['images/abenteuer/simson', 'images/abenteuer/spiele/simson', 'audio/abenteuer/simson']

/** Takes the folders of "Simson" out of a finished build. */
export function stripSimsonFiles(outDir: string) {
  strip(outDir, SIMSON_ONLY_DIRS)
}

/** The folders that belong to the journey "Johannes der Täufer" (id `johannes`) alone, in the same three places as Adam and Eve. */
export const JOHANNES_ONLY_DIRS = ['images/abenteuer/johannes', 'images/abenteuer/spiele/johannes', 'audio/abenteuer/johannes']

/** Takes the folders of "Johannes der Täufer" out of a finished build. */
export function stripJohannesFiles(outDir: string) {
  strip(outDir, JOHANNES_ONLY_DIRS)
}

/** The folders that belong to the journey "Hiskia: Ein Brief vor Gott" (id `hiskia`) alone, in the same three places as Adam and Eve. */
export const HISKIA_ONLY_DIRS = ['images/abenteuer/hiskia', 'images/abenteuer/spiele/hiskia', 'audio/abenteuer/hiskia']

/** Takes the folders of "Hiskia: Ein Brief vor Gott" out of a finished build. */
export function stripHiskiaFiles(outDir: string) {
  strip(outDir, HISKIA_ONLY_DIRS)
}

/** The folders that belong to the journey "Josia: Das Buch im Haus des HERRN" (id `josia`) alone, in the same three places as Adam and Eve. */
export const JOSIA_ONLY_DIRS = ['images/abenteuer/josia', 'images/abenteuer/spiele/josia', 'audio/abenteuer/josia']

/** Takes the folders of "Josia: Das Buch im Haus des HERRN" out of a finished build. */
export function stripJosiaFiles(outDir: string) {
  strip(outDir, JOSIA_ONLY_DIRS)
}

/** The folders that belong to the journey "Die Heimkehr: Ein neues Haus für den HERRN" (id `heimkehr`) alone, in the same three places as Adam and Eve. */
export const HEIMKEHR_ONLY_DIRS = ['images/abenteuer/heimkehr', 'images/abenteuer/spiele/heimkehr', 'audio/abenteuer/heimkehr']

/** Takes the folders of "Die Heimkehr: Ein neues Haus für den HERRN" out of a finished build. */
export function stripHeimkehrFiles(outDir: string) {
  strip(outDir, HEIMKEHR_ONLY_DIRS)
}

/** The folders that belong to the journey "Hiob: Mein Auge hat dich gesehen" (id `hiob`) alone, in the same three places as Adam and Eve. */
export const HIOB_ONLY_DIRS = ['images/abenteuer/hiob', 'images/abenteuer/spiele/hiob', 'audio/abenteuer/hiob']

/** Takes the folders of "Hiob: Mein Auge hat dich gesehen" out of a finished build. */
export function stripHiobFiles(outDir: string) {
  strip(outDir, HIOB_ONLY_DIRS)
}
