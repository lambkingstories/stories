/** The names of the little sounds of the adventures and the file of each (see `useSfx`). */
export type SfxName =
  | 'tap'
  | 'right'
  | 'wrong'
  | 'star'
  | 'fanfare'
  | 'flip'
  | 'basket'
  | 'sack'
  | 'snap'
  | 'bead'
  | 'found'
  | 'caravan'
  | 'coin'
  | 'button'
  | 'result'
  | 'trophy'
  | 'hit'
  | 'clunk'
  | 'cardOpen'
  | 'cardTurn'
  | 'familyRight'
  | 'familyWrong'
  | 'familyResult'

/** The file of each sound below `public/audio/abenteuer/` (a replaced sound gets a new name, so that phones do not keep the old one). */
export const SFX_FILE: Record<SfxName, string> = {
  tap: 'klang-tippen',
  right: 'klang-richtig',
  wrong: 'klang-falsch',
  star: 'klang-stern',
  fanfare: 'klang-fanfare',
  flip: 'klang-wenden',
  basket: 'klang-korb',
  sack: 'klang-sack',
  snap: 'klang-einrasten',
  bead: 'klang-perle',
  found: 'klang-fund',
  caravan: 'klang-karawane',
  coin: 'klang-muenze',
  button: 'klang-knopf-2',
  result: 'klang-ergebnis',
  trophy: 'klang-pokal',
  hit: 'klang-treffer',
  clunk: 'klang-schild',
  cardOpen: 'klang-karte-auf',
  cardTurn: 'klang-karte-dreh',
  familyRight: 'klang-familie-richtig',
  familyWrong: 'klang-familie-falsch',
  familyResult: 'klang-familie-ergebnis'
}
/** Every sound file (`journeyFiles` puts them into the download pack). */
export const SFX_FILES = Object.values(SFX_FILE).map((n) => `audio/abenteuer/${n}.mp3`)

/** The soft music of the map: one piece, one round of `loop` seconds plus a ring-out that runs into the next round (see `useMusic`). */
export const MAP_MUSIC: MusicPiece = { file: 'musik-karte', loop: (64 * 60) / 76, mood: 'ruhig' }

/** The ten pieces for the mini games: three moods (calm, medium, lively), each piece one round of `loop` seconds (16 bars) plus a ring-out. */
export type Mood = 'ruhig' | 'mittel' | 'lebhaft'
export interface MusicPiece {
  file: string
  loop: number
  mood: Mood
}
export const GAME_MUSIC: MusicPiece[] = [
  { file: 'musik-spiel-01', loop: (64 * 60) / 112, mood: 'mittel' },
  { file: 'musik-spiel-02', loop: (64 * 60) / 112, mood: 'mittel' },
  { file: 'musik-spiel-03', loop: (64 * 60) / 112, mood: 'mittel' },
  { file: 'musik-spiel-04', loop: (64 * 60) / 84, mood: 'ruhig' },
  { file: 'musik-spiel-05', loop: (64 * 60) / 72, mood: 'ruhig' },
  { file: 'musik-spiel-06', loop: (64 * 60) / 80, mood: 'ruhig' },
  { file: 'musik-spiel-07', loop: (64 * 60) / 100, mood: 'mittel' },
  { file: 'musik-spiel-08', loop: (64 * 60) / 104, mood: 'mittel' },
  { file: 'musik-spiel-09', loop: (64 * 60) / 124, mood: 'lebhaft' },
  { file: 'musik-spiel-10', loop: (64 * 60) / 118, mood: 'lebhaft' }
]

/** Which mood fits which game: quiet looking and remembering, steady building and sorting, quick flying and dots. */
const GAME_MOOD: Record<string, Mood> = {
  find: 'ruhig', memory: 'ruhig', share: 'ruhig', count: 'ruhig', stones: 'ruhig', order: 'ruhig', water: 'ruhig', lights: 'ruhig', verse: 'ruhig', echo: 'ruhig', channels: 'mittel', mirror: 'ruhig', sow: 'mittel', herd: 'ruhig', missing: 'ruhig', wipe: 'ruhig', chain: 'mittel', stack: 'mittel', trace: 'ruhig', balance: 'mittel', constellation: 'ruhig', slide: 'ruhig', crank: 'mittel', hold: 'ruhig', stew: 'ruhig', cross: 'ruhig', focus: 'ruhig', beat: 'ruhig', glow: 'ruhig', weave: 'ruhig', cloud: 'ruhig', manna: 'ruhig', diff: 'ruhig', words: 'ruhig', sneak: 'ruhig', cave: 'ruhig', cue: 'ruhig', swit: 'ruhig', winnow: 'ruhig', dew: 'ruhig', word: 'ruhig', hush: 'ruhig', hide: 'ruhig', bake: 'ruhig', pack: 'ruhig', lower: 'ruhig', step: 'ruhig', rings: 'ruhig', clues: 'ruhig', birds: 'ruhig', silver: 'ruhig', relay: 'ruhig', catch: 'ruhig', ring: 'ruhig', cairn: 'ruhig', cycle: 'ruhig', guess: 'ruhig',
  overboard: 'mittel', shore: 'ruhig', sacks: 'ruhig', shade: 'ruhig',
  days: 'mittel', statue: 'ruhig', lamp: 'ruhig', hours: 'ruhig',
  ravens: 'ruhig', caves: 'ruhig', rain: 'ruhig', whisper: 'ruhig',
  glean: 'mittel', measure: 'ruhig', elders: 'mittel', cradle: 'ruhig',
  coat: 'ruhig', cows: 'mittel', stone: 'ruhig', search: 'ruhig', baggage: 'mittel', gather: 'mittel',
  harp: 'ruhig', shepherd: 'ruhig', pebbles: 'ruhig', sling: 'mittel', arrow: 'mittel', hem: 'ruhig', quiet: 'ruhig', throne: 'ruhig', jars: 'ruhig', dive: 'ruhig', decor: 'ruhig', honor: 'ruhig', ride: 'ruhig', post: 'ruhig', peace: 'ruhig', forge: 'ruhig', crib: 'ruhig', sign: 'ruhig', road: 'ruhig', net: 'ruhig', boats: 'ruhig', roof: 'ruhig', bail: 'mittel', crowd: 'ruhig', bundle: 'ruhig', bread: 'ruhig', row: 'mittel',arms: 'ruhig', judges: 'ruhig', signal: 'ruhig', grapes: 'mittel',
  puzzle: 'mittel', sort: 'mittel', harvest: 'mittel', build: 'mittel', way: 'mittel',
  errand: 'mittel', wander: 'ruhig', table: 'ruhig', shutters: 'ruhig', flame: 'ruhig',
  decant: 'ruhig', breadTower: 'ruhig',
  vesselMove: 'ruhig', leverLift: 'ruhig', rollShelf: 'ruhig',
  wallwork: 'ruhig', moneyOut: 'ruhig', feastTable: 'ruhig',
  runRoutes: 'ruhig', cityMorning: 'ruhig', sundial: 'ruhig', tunnel: 'ruhig',
  gestures: 'ruhig', giveAway: 'ruhig', pointing: 'ruhig',
  avoid: 'ruhig', riddle: 'ruhig', gateLift: 'ruhig',
  blessed: 'ruhig', lightStand: 'ruhig', nearView: 'ruhig',
  breeze: 'ruhig', herdCall: 'ruhig',
  ground: 'ruhig', invite: 'ruhig',
  lookout: 'ruhig', dance: 'mittel',
  write: 'ruhig', letters: 'ruhig', praise: 'ruhig', palms: 'ruhig', gates: 'ruhig',
  wallShadows: 'ruhig', quietSpot: 'ruhig', planks: 'mittel', brushwood: 'mittel', visitors: 'ruhig',
  straightStreet: 'mittel', refind: 'ruhig', sailTrim: 'mittel', dye: 'ruhig', tentShop: 'ruhig',
  donkeyLoad: 'ruhig', gateTime: 'mittel', festMarch: 'lebhaft',
  witness: 'ruhig', tongues: 'ruhig', fill: 'ruhig', hop: 'mittel', chariot: 'mittel', peek: 'ruhig',
  sheavesBow: 'ruhig', winePress: 'ruhig', nileCows: 'mittel', embrace2: 'ruhig', meeting: 'mittel',
  handMill: 'ruhig', sealTurn: 'ruhig', earthLoad: 'mittel',
  lanterns: 'ruhig', shootGrow: 'ruhig', zionPaths: 'ruhig',
  wishCards: 'mittel', rafts: 'ruhig', carving: 'ruhig', pomegranates: 'ruhig', stairs: 'lebhaft', treasury: 'mittel',
  cupCarry: 'ruhig', pledges: 'ruhig', booths: 'mittel',
  frogFlick: 'ruhig',
  hemTouch: 'mittel', bankPath: 'ruhig',
  scroll: 'ruhig', shadowWalk: 'mittel', sunrise: 'ruhig',
  gateWatch: 'ruhig', sceptre: 'ruhig', riders: 'mittel',
  commandment: 'ruhig',
  stepStones: 'ruhig',
  census: 'ruhig', fire: 'mittel', tell: 'ruhig', star: 'ruhig',
  plumb: 'ruhig', seats: 'mittel', twelve: 'ruhig',
  synagogue: 'ruhig', ten: 'mittel', children: 'ruhig',
  yieldGame: 'ruhig', halt: 'ruhig', inn: 'ruhig', carryHome: 'mittel', homeward: 'mittel',
  fly: 'lebhaft', dots: 'lebhaft',
  jugs: 'ruhig', enough: 'mittel', quails: 'mittel', staffs: 'ruhig', serpent: 'ruhig', donkey: 'ruhig', commission: 'ruhig',  turnBack: 'ruhig', shout: 'mittel', dig: 'ruhig', coin: 'ruhig', meet: 'mittel', climb: 'mittel', halve: 'ruhig', unwrap: 'ruhig', prepare: 'mittel', lamps: 'ruhig', help: 'ruhig', fischzug: 'ruhig', graze: 'ruhig'
}
export const moodOfGame = (kind: string | undefined): Mood => (kind && GAME_MOOD[kind]) || 'mittel'

/** A random piece of the mood, never the one that played last (`rnd` is injectable for tests). */
export function pickGameMusic(mood: Mood, last?: string, rnd: () => number = Math.random): MusicPiece {
  const all = GAME_MUSIC.filter((p) => p.mood === mood)
  const pool = all.length > 1 ? all.filter((p) => p.file !== last) : all
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!
}

/** The music of the big game of David (a fighting, brave piece: frame drum, lyre, a little bell; D Dorian, 108 beats a minute, 16 bars). */
export const DAVID_MUSIC: MusicPiece = { file: 'musik-david', loop: (64 * 60) / 108, mood: 'mittel' }

/**
 * The music of the runner game "Elia läuft": whole pieces made with Google Lyria 3.5 (about 90 seconds, folk with flute, harp and frame
 * drum, about 110 beats a minute), which follow one another at random and are crossfaded (the first self-built piece sounded bad).
 */
export const ELIA_MUSIC = ['musik-elia-lauf-c', 'musik-elia-bach', 'musik-elia-weg']

/** The background music of the family games on the map table (the quiz, activity, ...). */
export const FAMILY_MUSIC = ['musik-familie-lampe', 'musik-familie-karawane', 'musik-familie-schreibstube']

/**
 * Five calm, pleasant pieces for the games outside the adventures (Anton 10.12.2026: "calm songs that play in the background when you
 * switch them on in a game"): whole pieces made with Google Lyria 3.5 (about 90 seconds, instruments only, no voice, no tune of a hymn),
 * crossfaded one after the other in random order. The puzzle has a switch for them; the games of the map table add them to their own three.
 */
export const CALM_MUSIC = ['musik-ruhig-01', 'musik-ruhig-02', 'musik-ruhig-03', 'musik-ruhig-04', 'musik-ruhig-05']

export const MUSIC_FILES = [
  ...[MAP_MUSIC, ...GAME_MUSIC, DAVID_MUSIC].map((m) => `audio/abenteuer/${m.file}.mp3`),
  ...ELIA_MUSIC.map((f) => `audio/abenteuer/${f}.mp3`),
  ...FAMILY_MUSIC.map((f) => `audio/abenteuer/${f}.mp3`)
]
