import type { Journey } from '@/types/adventure'
import { josef } from '@/data/adventures/josef'
import { localize } from '@/data/adventures/localize'
import { fitMapToScreen } from '@/utils/mapFit'

/**
 * Every journey that enters the app passes here: its map is brought into the rule of `mapFit` (no name plate or button under the tab bar). The new map
 * is put on the journey itself: a copy of the journey would freeze its titles in the language of that moment (the English texts are getters, see
 * `localize`), and they stayed German after switching the app to English (22.12.2026).
 */
const fitted = (j: Journey): Journey => {
  const map = fitMapToScreen(j.map)
  if (map !== j.map) j.map = map
  return j
}

/** All journeys of this build. More follow, one after the other, through the whole Bible. */
export const journeys: Journey[] = [fitted(josef)]

export const journeyById = (id: string): Journey | undefined => journeys.find((j) => j.id === id)

/** Journeys that are announced (shown closed on the adventure page); they get their own entry once they are written. */
export const comingSoon: { id: string; title: string }[] = [
  { id: 'adam-eva', title: 'Adam und Eva' },
  { id: 'noah', title: 'Noah' },
  { id: 'babel', title: 'Der Turm von Babel' },
  { id: 'abraham', title: 'Abraham' },
  { id: 'jakob', title: 'Jakob' }
]
// the names of the announced adventures in English (shown when the app is English)
localize(comingSoon, [{ title: 'Adam and Eve' }, { title: 'Noah' }, { title: 'The Tower of Babel' }, { title: 'Abraham' }, { title: 'Jacob' }])

/**
 * Noah, Adam and Eve, the Tower of Babel, Abraham and Jacob are not public yet (texts and pictures are not released). A build that contains one of them
 * (`VITE_INCLUDE_NOAH=true`, `VITE_INCLUDE_ADAM=true`, `VITE_INCLUDE_BABEL=true`, `VITE_INCLUDE_ABRAHAM=true`, `VITE_INCLUDE_JAKOB=true`, `VITE_INCLUDE_JOSUA=true`, `VITE_INCLUDE_GIDEON=true`, `VITE_INCLUDE_MOSE=true`, `VITE_INCLUDE_JONA=true`, `VITE_INCLUDE_DANIEL=true`, `VITE_INCLUDE_ELIA=true`, `VITE_INCLUDE_RUT=true`, `VITE_INCLUDE_SAMUEL=true`, `VITE_INCLUDE_DAVID=true`, `VITE_INCLUDE_SALOMO=true`, `VITE_INCLUDE_ELISA=true`, the hidden test build) does not show it to everybody: it shows only
 * on a device that has been unlocked once by opening the app with the unlock link (`/?noah=<code>`, `/?adam=<code>`, `/?babel=<code>`, `/?abraham=<code>`, `/?jakob=<code>`, `/?josua=<code>`, `/?gideon=<code>`, `/?mose=<code>`, `/?jona=<code>`, `/?daniel=<code>`, `/?elia=<code>`, `/?rut=<code>`, `/?samuel=<code>`, `/?david=<code>`, `/?salomo=<code>`, `/?elisa=<code>`); the unlock is
 * kept on the device (`localStorage`), `?noah=off` / `?adam=off` / `?babel=off` / `?abraham=off` / `?jakob=off` / `?josua=off` / `?gideon=off` / `?mose=off` / `?jona=off` / `?daniel=off` / `?elia=off` / `?rut=off` / `?samuel=off` / `?david=off` / `?salomo=off` / `?elisa=off` takes it away again. `VITE_SHOW_NOAH=true` / `VITE_SHOW_ADAM=true` /
 * `VITE_SHOW_BABEL=true` / `VITE_SHOW_ABRAHAM=true` / `VITE_SHOW_JAKOB=true` / `VITE_SHOW_JOSUA=true` / `VITE_SHOW_GIDEON=true` / `VITE_SHOW_MOSE=true` (local `vite --mode noah` / `--mode adam` / `--mode babel` / `--mode abraham` / `--mode jakob`) shows it always.
 * A normal build contains none of it: the conditions below are constants there, so the chunk with the data of the journey is left out (and the
 * folders of its pictures and recordings are taken out of the build, see `vite.config.noah.ts`). Only data of our own server is loaded, never
 * code from outside. This is a hiding place, not a lock.
 */
export const PREVIEW_KEY = 'lk-preview-noah'
export const NOAH_UNLOCK_CODE = 'noah-vorschau-7k3q'
export const ADAM_PREVIEW_KEY = 'lk-preview-adam'
export const ADAM_UNLOCK_CODE = 'adam-vorschau-m4k7'
export const BABEL_PREVIEW_KEY = 'lk-preview-babel'
export const BABEL_UNLOCK_CODE = 'babel-vorschau-r7t3'
export const ABRAHAM_PREVIEW_KEY = 'lk-preview-abraham'
export const ABRAHAM_UNLOCK_CODE = 'abraham-vorschau-p6w2'
export const JAKOB_PREVIEW_KEY = 'lk-preview-jakob'
export const JAKOB_UNLOCK_CODE = 'jakob-vorschau-c8n5'
export const JOSUA_PREVIEW_KEY = 'lk-preview-josua'
export const JOSUA_UNLOCK_CODE = 'josua-vorschau-m4t9'
export const GIDEON_PREVIEW_KEY = 'lk-preview-gideon'
export const GIDEON_UNLOCK_CODE = 'gideon-vorschau-x7r2'
export const MOSE_PREVIEW_KEY = 'lk-preview-mose'
export const MOSE_UNLOCK_CODE = 'mose-vorschau-q4t8'
export const JONA_PREVIEW_KEY = 'lk-preview-jona'
export const JONA_UNLOCK_CODE = 'jona-vorschau-h5v9'
export const DANIEL_PREVIEW_KEY = 'lk-preview-daniel'
export const DANIEL_UNLOCK_CODE = 'daniel-vorschau-m3k6'
export const ELIA_PREVIEW_KEY = 'lk-preview-elia'
export const ELIA_UNLOCK_CODE = 'elia-vorschau-w7n2'
export const RUT_PREVIEW_KEY = 'lk-preview-rut'
export const RUT_UNLOCK_CODE = 'rut-vorschau-k6p3'
export const SAMUEL_PREVIEW_KEY = 'lk-preview-samuel'
export const SAMUEL_UNLOCK_CODE = 'samuel-vorschau-x4h7'
export const DAVID_PREVIEW_KEY = 'lk-preview-david'
export const DAVID_UNLOCK_CODE = 'david-vorschau-b8m3'
export const SALOMO_PREVIEW_KEY = 'lk-preview-salomo'
export const SALOMO_UNLOCK_CODE = 'salomo-vorschau-c5q8'
export const ELISA_PREVIEW_KEY = 'lk-preview-elisa'
export const ELISA_UNLOCK_CODE = 'elisa-vorschau-n6v4'
export const ESTER_PREVIEW_KEY = 'lk-preview-ester'
export const ESTER_UNLOCK_CODE = 'ester-vorschau-k5w9'
export const NEHEMIA_PREVIEW_KEY = 'lk-preview-nehemia'
export const NEHEMIA_UNLOCK_CODE = 'nehemia-vorschau-d3p7'
export const PROPHETEN_PREVIEW_KEY = 'lk-preview-propheten'
export const PROPHETEN_UNLOCK_CODE = 'propheten-vorschau-t8m5'
export const WEIHNACHTEN_PREVIEW_KEY = 'lk-preview-weihnachten'
export const WEIHNACHTEN_UNLOCK_CODE = 'weihnachten-vorschau-b2q7'
export const TAUFE_PREVIEW_KEY = 'lk-preview-taufe'
export const TAUFE_UNLOCK_CODE = 'taufe-vorschau-b2q7'
export const FREUNDE_PREVIEW_KEY = 'lk-preview-freunde'
export const FREUNDE_UNLOCK_CODE = 'freunde-vorschau-k4w9'
export const WUESTE_PREVIEW_KEY = 'lk-preview-wueste'
export const WUESTE_UNLOCK_CODE = 'wueste-vorschau-r6d2'
export const WUNDER_PREVIEW_KEY = 'lk-preview-wunder'
export const WUNDER_UNLOCK_CODE = 'wunder-vorschau-p7c5'
export const HEILUNG_PREVIEW_KEY = 'lk-preview-heilung'
export const HEILUNG_UNLOCK_CODE = 'heilung-vorschau-t3m8'
export const GLEICHNISSE_PREVIEW_KEY = 'lk-preview-gleichnisse'
export const GLEICHNISSE_UNLOCK_CODE = 'gleichnisse-vorschau-k8w4'
export const ZACHAEUS_PREVIEW_KEY = 'lk-preview-zachaeus'
export const ZACHAEUS_UNLOCK_CODE = 'zachaeus-vorschau-q3m7'
export const LETZTEWOCHE_PREVIEW_KEY = 'lk-preview-letztewoche'
export const LETZTEWOCHE_UNLOCK_CODE = 'letztewoche-vorschau-k8w2'
export const OSTERN_PREVIEW_KEY = 'lk-preview-ostern'
export const OSTERN_UNLOCK_CODE = 'ostern-vorschau-w5n3'
export const PFINGSTEN_PREVIEW_KEY = 'lk-preview-pfingsten'
export const PFINGSTEN_UNLOCK_CODE = 'pfingsten-vorschau-z7r4'
export const PAULUS_PREVIEW_KEY = 'lk-preview-paulus'
export const PAULUS_UNLOCK_CODE = 'paulus-vorschau-r6t9'
export const PAULUSROM_PREVIEW_KEY = 'lk-preview-paulusrom'
export const PAULUSROM_UNLOCK_CODE = 'paulusrom-vorschau-k4w8'
export const OFFENBARUNG_PREVIEW_KEY = 'lk-preview-offenbarung'
export const OFFENBARUNG_UNLOCK_CODE = 'offenbarung-vorschau-q4m8'
export const SOHN_PREVIEW_KEY = 'lk-preview-sohn'
export const SOHN_UNLOCK_CODE = 'sohn-vorschau-m3x7'
export const ICHBIN_PREVIEW_KEY = 'lk-preview-ichbin'
export const ICHBIN_UNLOCK_CODE = 'ichbin-vorschau-t6n4'
export const BERGPREDIGT_PREVIEW_KEY = 'lk-preview-bergpredigt'
export const BERGPREDIGT_UNLOCK_CODE = 'bergpredigt-vorschau-v7r3'
export const SIMSON_PREVIEW_KEY = 'lk-preview-simson'
export const SIMSON_UNLOCK_CODE = 'simson-vorschau-mikv'
export const JOHANNES_PREVIEW_KEY = 'lk-preview-johannes'
export const JOHANNES_UNLOCK_CODE = 'johannes-vorschau-w4k7'
export const HISKIA_PREVIEW_KEY = 'lk-preview-hiskia'
export const HISKIA_UNLOCK_CODE = 'hiskia-vorschau-n5q8'
export const JOSIA_PREVIEW_KEY = 'lk-preview-josia'
export const JOSIA_UNLOCK_CODE = 'josia-vorschau-d6m3'
export const HEIMKEHR_PREVIEW_KEY = 'lk-preview-heimkehr'
export const HEIMKEHR_UNLOCK_CODE = 'heimkehr-vorschau-s8c4'
export const HIOB_PREVIEW_KEY = 'lk-preview-hiob'
export const HIOB_UNLOCK_CODE = 'hiob-vorschau-k9p2'

/** A journey that is shown only on unlocked devices: the name of its link (`?<param>=<code>`), where the unlock is kept, and how it is loaded. */
interface PreviewJourney {
  id: string
  param: string
  code: string
  key: string
  /** Shown on every device (the local test mode), without the link. */
  always: boolean
  load: () => Promise<Journey>
}

/**
 * The hidden journeys of THIS build. Every entry sits behind a condition on the build flags, which is a constant in a built app: without the
 * flag the whole entry, and with it the dynamic `import` of the data, is removed (the data is not even left as a chunk).
 */
function previewJourneys(): PreviewJourney[] {
  const list: PreviewJourney[] = []
  if (import.meta.env.VITE_INCLUDE_ADAM === 'true' || import.meta.env.VITE_SHOW_ADAM === 'true') {
    list.push({
      id: 'adam-eva',
      param: 'adam',
      code: ADAM_UNLOCK_CODE,
      key: ADAM_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ADAM === 'true',
      load: async () => (await import('@/data/adventures/adamEva')).adamEva
    })
  }
  if (import.meta.env.VITE_INCLUDE_BABEL === 'true' || import.meta.env.VITE_SHOW_BABEL === 'true') {
    list.push({
      id: 'babel',
      param: 'babel',
      code: BABEL_UNLOCK_CODE,
      key: BABEL_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_BABEL === 'true',
      load: async () => (await import('@/data/adventures/babel')).babel
    })
  }
  if (import.meta.env.VITE_INCLUDE_ABRAHAM === 'true' || import.meta.env.VITE_SHOW_ABRAHAM === 'true') {
    list.push({
      id: 'abraham',
      param: 'abraham',
      code: ABRAHAM_UNLOCK_CODE,
      key: ABRAHAM_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ABRAHAM === 'true',
      load: async () => (await import('@/data/adventures/abraham')).abraham
    })
  }
  if (import.meta.env.VITE_INCLUDE_JAKOB === 'true' || import.meta.env.VITE_SHOW_JAKOB === 'true') {
    list.push({
      id: 'jakob',
      param: 'jakob',
      code: JAKOB_UNLOCK_CODE,
      key: JAKOB_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_JAKOB === 'true',
      load: async () => (await import('@/data/adventures/jakob')).jakob
    })
  }
  if (import.meta.env.VITE_INCLUDE_JOSUA === 'true' || import.meta.env.VITE_SHOW_JOSUA === 'true') {
    list.push({
      id: 'josua',
      param: 'josua',
      code: JOSUA_UNLOCK_CODE,
      key: JOSUA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_JOSUA === 'true',
      load: async () => (await import('@/data/adventures/josua')).josua
    })
  }
  if (import.meta.env.VITE_INCLUDE_GIDEON === 'true' || import.meta.env.VITE_SHOW_GIDEON === 'true') {
    list.push({
      id: 'gideon',
      param: 'gideon',
      code: GIDEON_UNLOCK_CODE,
      key: GIDEON_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_GIDEON === 'true',
      load: async () => (await import('@/data/adventures/gideon')).gideon
    })
  }
  if (import.meta.env.VITE_INCLUDE_MOSE === 'true' || import.meta.env.VITE_SHOW_MOSE === 'true') {
    list.push({
      id: 'mose',
      param: 'mose',
      code: MOSE_UNLOCK_CODE,
      key: MOSE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_MOSE === 'true',
      load: async () => (await import('@/data/adventures/mose')).mose
    })
  }
  if (import.meta.env.VITE_INCLUDE_JONA === 'true' || import.meta.env.VITE_SHOW_JONA === 'true') {
    list.push({
      id: 'jona',
      param: 'jona',
      code: JONA_UNLOCK_CODE,
      key: JONA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_JONA === 'true',
      load: async () => (await import('@/data/adventures/jona')).jona
    })
  }
  if (import.meta.env.VITE_INCLUDE_DANIEL === 'true' || import.meta.env.VITE_SHOW_DANIEL === 'true') {
    list.push({
      id: 'daniel',
      param: 'daniel',
      code: DANIEL_UNLOCK_CODE,
      key: DANIEL_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_DANIEL === 'true',
      load: async () => (await import('@/data/adventures/daniel')).daniel
    })
  }
  if (import.meta.env.VITE_INCLUDE_ELIA === 'true' || import.meta.env.VITE_SHOW_ELIA === 'true') {
    list.push({
      id: 'elia',
      param: 'elia',
      code: ELIA_UNLOCK_CODE,
      key: ELIA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ELIA === 'true',
      load: async () => (await import('@/data/adventures/elia')).elia
    })
  }
  if (import.meta.env.VITE_INCLUDE_RUT === 'true' || import.meta.env.VITE_SHOW_RUT === 'true') {
    list.push({
      id: 'rut',
      param: 'rut',
      code: RUT_UNLOCK_CODE,
      key: RUT_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_RUT === 'true',
      load: async () => (await import('@/data/adventures/rut')).rut
    })
  }
  if (import.meta.env.VITE_INCLUDE_SAMUEL === 'true' || import.meta.env.VITE_SHOW_SAMUEL === 'true') {
    list.push({
      id: 'samuel',
      param: 'samuel',
      code: SAMUEL_UNLOCK_CODE,
      key: SAMUEL_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_SAMUEL === 'true',
      load: async () => (await import('@/data/adventures/samuel')).samuel
    })
  }
  if (import.meta.env.VITE_INCLUDE_DAVID === 'true' || import.meta.env.VITE_SHOW_DAVID === 'true') {
    list.push({
      id: 'david',
      param: 'david',
      code: DAVID_UNLOCK_CODE,
      key: DAVID_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_DAVID === 'true',
      load: async () => (await import('@/data/adventures/david')).david
    })
  }
  if (import.meta.env.VITE_INCLUDE_SALOMO === 'true' || import.meta.env.VITE_SHOW_SALOMO === 'true') {
    list.push({
      id: 'salomo',
      param: 'salomo',
      code: SALOMO_UNLOCK_CODE,
      key: SALOMO_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_SALOMO === 'true',
      load: async () => (await import('@/data/adventures/salomo')).salomo
    })
  }
  if (import.meta.env.VITE_INCLUDE_ELISA === 'true' || import.meta.env.VITE_SHOW_ELISA === 'true') {
    list.push({
      id: 'elisa',
      param: 'elisa',
      code: ELISA_UNLOCK_CODE,
      key: ELISA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ELISA === 'true',
      load: async () => (await import('@/data/adventures/elisa')).elisa
    })
  }
  if (import.meta.env.VITE_INCLUDE_ESTER === 'true' || import.meta.env.VITE_SHOW_ESTER === 'true') {
    list.push({
      id: 'ester',
      param: 'ester',
      code: ESTER_UNLOCK_CODE,
      key: ESTER_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ESTER === 'true',
      load: async () => (await import('@/data/adventures/ester')).ester
    })
  }
  if (import.meta.env.VITE_INCLUDE_NEHEMIA === 'true' || import.meta.env.VITE_SHOW_NEHEMIA === 'true') {
    list.push({
      id: 'nehemia',
      param: 'nehemia',
      code: NEHEMIA_UNLOCK_CODE,
      key: NEHEMIA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_NEHEMIA === 'true',
      load: async () => (await import('@/data/adventures/nehemia')).nehemia
    })
  }
  if (import.meta.env.VITE_INCLUDE_PROPHETEN === 'true' || import.meta.env.VITE_SHOW_PROPHETEN === 'true') {
    list.push({
      id: 'propheten',
      param: 'propheten',
      code: PROPHETEN_UNLOCK_CODE,
      key: PROPHETEN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_PROPHETEN === 'true',
      load: async () => (await import('@/data/adventures/propheten')).propheten
    })
  }
  if (import.meta.env.VITE_INCLUDE_WEIHNACHTEN === 'true' || import.meta.env.VITE_SHOW_WEIHNACHTEN === 'true') {
    list.push({
      id: 'weihnachten',
      param: 'weihnachten',
      code: WEIHNACHTEN_UNLOCK_CODE,
      key: WEIHNACHTEN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_WEIHNACHTEN === 'true',
      load: async () => (await import('@/data/adventures/weihnachten')).weihnachten
    })
  }
  if (import.meta.env.VITE_INCLUDE_TAUFE === 'true' || import.meta.env.VITE_SHOW_TAUFE === 'true') {
    list.push({
      id: 'taufe',
      param: 'taufe',
      code: TAUFE_UNLOCK_CODE,
      key: TAUFE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_TAUFE === 'true',
      load: async () => (await import('@/data/adventures/taufe')).taufe
    })
  }
  if (import.meta.env.VITE_INCLUDE_FREUNDE === 'true' || import.meta.env.VITE_SHOW_FREUNDE === 'true') {
    list.push({
      id: 'freunde',
      param: 'freunde',
      code: FREUNDE_UNLOCK_CODE,
      key: FREUNDE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_FREUNDE === 'true',
      load: async () => (await import('@/data/adventures/freunde')).freunde
    })
  }
  if (import.meta.env.VITE_INCLUDE_WUESTE === 'true' || import.meta.env.VITE_SHOW_WUESTE === 'true') {
    list.push({
      id: 'wueste',
      param: 'wueste',
      code: WUESTE_UNLOCK_CODE,
      key: WUESTE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_WUESTE === 'true',
      load: async () => (await import('@/data/adventures/wueste')).wueste
    })
  }
  if (import.meta.env.VITE_INCLUDE_WUNDER === 'true' || import.meta.env.VITE_SHOW_WUNDER === 'true') {
    list.push({
      id: 'wunder',
      param: 'wunder',
      code: WUNDER_UNLOCK_CODE,
      key: WUNDER_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_WUNDER === 'true',
      load: async () => (await import('@/data/adventures/wunder')).wunder
    })
  }
  if (import.meta.env.VITE_INCLUDE_HEILUNG === 'true' || import.meta.env.VITE_SHOW_HEILUNG === 'true') {
    list.push({
      id: 'heilung',
      param: 'heilung',
      code: HEILUNG_UNLOCK_CODE,
      key: HEILUNG_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_HEILUNG === 'true',
      load: async () => (await import('@/data/adventures/heilung')).heilung
    })
  }
  if (import.meta.env.VITE_INCLUDE_GLEICHNISSE === 'true' || import.meta.env.VITE_SHOW_GLEICHNISSE === 'true') {
    list.push({
      id: 'gleichnisse',
      param: 'gleichnisse',
      code: GLEICHNISSE_UNLOCK_CODE,
      key: GLEICHNISSE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_GLEICHNISSE === 'true',
      load: async () => (await import('@/data/adventures/gleichnisse')).gleichnisse
    })
  }
  if (import.meta.env.VITE_INCLUDE_ZACHAEUS === 'true' || import.meta.env.VITE_SHOW_ZACHAEUS === 'true') {
    list.push({
      id: 'zachaeus',
      param: 'zachaeus',
      code: ZACHAEUS_UNLOCK_CODE,
      key: ZACHAEUS_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ZACHAEUS === 'true',
      load: async () => (await import('@/data/adventures/zachaeus')).zachaeus
    })
  }
  if (import.meta.env.VITE_INCLUDE_LETZTEWOCHE === 'true' || import.meta.env.VITE_SHOW_LETZTEWOCHE === 'true') {
    list.push({
      id: 'letztewoche',
      param: 'letztewoche',
      code: LETZTEWOCHE_UNLOCK_CODE,
      key: LETZTEWOCHE_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_LETZTEWOCHE === 'true',
      load: async () => (await import('@/data/adventures/letztewoche')).letztewoche
    })
  }
  if (import.meta.env.VITE_INCLUDE_OSTERN === 'true' || import.meta.env.VITE_SHOW_OSTERN === 'true') {
    list.push({
      id: 'ostern',
      param: 'ostern',
      code: OSTERN_UNLOCK_CODE,
      key: OSTERN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_OSTERN === 'true',
      load: async () => (await import('@/data/adventures/ostern')).ostern
    })
  }
  if (import.meta.env.VITE_INCLUDE_PFINGSTEN === 'true' || import.meta.env.VITE_SHOW_PFINGSTEN === 'true') {
    list.push({
      id: 'pfingsten',
      param: 'pfingsten',
      code: PFINGSTEN_UNLOCK_CODE,
      key: PFINGSTEN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_PFINGSTEN === 'true',
      load: async () => (await import('@/data/adventures/pfingsten')).pfingsten
    })
  }
  if (import.meta.env.VITE_INCLUDE_PAULUS === 'true' || import.meta.env.VITE_SHOW_PAULUS === 'true') {
    list.push({
      id: 'paulus',
      param: 'paulus',
      code: PAULUS_UNLOCK_CODE,
      key: PAULUS_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_PAULUS === 'true',
      load: async () => (await import('@/data/adventures/paulus')).paulus
    })
  }
  if (import.meta.env.VITE_INCLUDE_PAULUSROM === 'true' || import.meta.env.VITE_SHOW_PAULUSROM === 'true') {
    list.push({
      id: 'paulusrom',
      param: 'paulusrom',
      code: PAULUSROM_UNLOCK_CODE,
      key: PAULUSROM_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_PAULUSROM === 'true',
      load: async () => (await import('@/data/adventures/paulusrom')).paulusrom
    })
  }
  if (import.meta.env.VITE_INCLUDE_OFFENBARUNG === 'true' || import.meta.env.VITE_SHOW_OFFENBARUNG === 'true') {
    list.push({
      id: 'offenbarung',
      param: 'offenbarung',
      code: OFFENBARUNG_UNLOCK_CODE,
      key: OFFENBARUNG_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_OFFENBARUNG === 'true',
      load: async () => (await import('@/data/adventures/offenbarung')).offenbarung
    })
  }
  if (import.meta.env.VITE_INCLUDE_SOHN === 'true' || import.meta.env.VITE_SHOW_SOHN === 'true') {
    list.push({
      id: 'sohn',
      param: 'sohn',
      code: SOHN_UNLOCK_CODE,
      key: SOHN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_SOHN === 'true',
      load: async () => (await import('@/data/adventures/sohn')).sohn
    })
  }
  if (import.meta.env.VITE_INCLUDE_ICHBIN === 'true' || import.meta.env.VITE_SHOW_ICHBIN === 'true') {
    list.push({
      id: 'ichbin',
      param: 'ichbin',
      code: ICHBIN_UNLOCK_CODE,
      key: ICHBIN_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_ICHBIN === 'true',
      load: async () => (await import('@/data/adventures/ichbin')).ichbin
    })
  }
  if (import.meta.env.VITE_INCLUDE_BERGPREDIGT === 'true' || import.meta.env.VITE_SHOW_BERGPREDIGT === 'true') {
    list.push({
      id: 'bergpredigt',
      param: 'bergpredigt',
      code: BERGPREDIGT_UNLOCK_CODE,
      key: BERGPREDIGT_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_BERGPREDIGT === 'true',
      load: async () => (await import('@/data/adventures/bergpredigt')).bergpredigt
    })
  }
  if (import.meta.env.VITE_INCLUDE_SIMSON === 'true' || import.meta.env.VITE_SHOW_SIMSON === 'true') {
    list.push({
      id: 'simson',
      param: 'simson',
      code: SIMSON_UNLOCK_CODE,
      key: SIMSON_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_SIMSON === 'true',
      load: async () => (await import('@/data/adventures/simson')).simson
    })
  }
  if (import.meta.env.VITE_INCLUDE_JOHANNES === 'true' || import.meta.env.VITE_SHOW_JOHANNES === 'true') {
    list.push({
      id: 'johannes',
      param: 'johannes',
      code: JOHANNES_UNLOCK_CODE,
      key: JOHANNES_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_JOHANNES === 'true',
      load: async () => (await import('@/data/adventures/johannes')).johannes
    })
  }
  if (import.meta.env.VITE_INCLUDE_HISKIA === 'true' || import.meta.env.VITE_SHOW_HISKIA === 'true') {
    list.push({
      id: 'hiskia',
      param: 'hiskia',
      code: HISKIA_UNLOCK_CODE,
      key: HISKIA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_HISKIA === 'true',
      load: async () => (await import('@/data/adventures/hiskia')).hiskia
    })
  }
  if (import.meta.env.VITE_INCLUDE_JOSIA === 'true' || import.meta.env.VITE_SHOW_JOSIA === 'true') {
    list.push({
      id: 'josia',
      param: 'josia',
      code: JOSIA_UNLOCK_CODE,
      key: JOSIA_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_JOSIA === 'true',
      load: async () => (await import('@/data/adventures/josia')).josia
    })
  }
  if (import.meta.env.VITE_INCLUDE_HEIMKEHR === 'true' || import.meta.env.VITE_SHOW_HEIMKEHR === 'true') {
    list.push({
      id: 'heimkehr',
      param: 'heimkehr',
      code: HEIMKEHR_UNLOCK_CODE,
      key: HEIMKEHR_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_HEIMKEHR === 'true',
      load: async () => (await import('@/data/adventures/heimkehr')).heimkehr
    })
  }
  if (import.meta.env.VITE_INCLUDE_HIOB === 'true' || import.meta.env.VITE_SHOW_HIOB === 'true') {
    list.push({
      id: 'hiob',
      param: 'hiob',
      code: HIOB_UNLOCK_CODE,
      key: HIOB_PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_HIOB === 'true',
      load: async () => (await import('@/data/adventures/hiob')).hiob
    })
  }
  if (import.meta.env.VITE_INCLUDE_NOAH === 'true' || import.meta.env.VITE_SHOW_NOAH === 'true') {
    list.push({
      id: 'noah',
      param: 'noah',
      code: NOAH_UNLOCK_CODE,
      key: PREVIEW_KEY,
      always: import.meta.env.VITE_SHOW_NOAH === 'true',
      load: async () => (await import('@/data/adventures/noah')).noah
    })
  }
  return list
}

/** Reads the unlock link of one journey (`?<param>=code` / `?<param>=off`), remembers it, and removes it from the address bar. */
function readUnlockLink(p: PreviewJourney): boolean {
  try {
    const url = new URL(window.location.href)
    const given = url.searchParams.get(p.param)
    if (given !== null) {
      if (given === p.code) localStorage.setItem(p.key, '1')
      else if (given === 'off') localStorage.removeItem(p.key)
      url.searchParams.delete(p.param)
      window.history.replaceState(window.history.state, '', url.toString())
    }
    return localStorage.getItem(p.key) === '1'
  } catch {
    return false
  }
}

/** Adds the journeys that are shown only on unlocked devices. Called once before the app is mounted; the files are fetched all at once, not one after the other. */
export async function loadPreviewJourneys(): Promise<void> {
  const wanted = previewJourneys().filter((p) => p.always || readUnlockLink(p))
  const loaded = await Promise.all(
    wanted.map(async (p) => {
      try {
        return await p.load()
      } catch (error) {
        // the journey could not be loaded (no net): the app simply goes on without it
        console.error(`journey ${p.id} could not be loaded`, error)
        return null
      }
    })
  )
  for (const journey of loaded) {
    if (!journey) continue
    if (!journeys.some((j) => j.id === journey.id)) journeys.push(fitted(journey))
    const at = comingSoon.findIndex((c) => c.id === journey.id)
    if (at >= 0) comingSoon.splice(at, 1)
  }
}
