/**
 * The pictures of Lambi. The old ones (`images/maskottchen/<pose>.webp`) show the Bible next to him; Anton wants him without it (2.12.2026), so the new set
 * (`images/maskottchen/neu/<pose>.webp`, made by Codex and cut out by Claude, see `D:\Claude\Lamby-Austausch`) takes over pose by pose as soon as a file exists.
 * Until a new picture is there the old one is shown, so nothing breaks while the set grows.
 */
import { prependBaseUrl } from '@/utils/function'

/** The poses of the new set (one file each, 512 x 512, transparent, the feet at the bottom). */
const BASE_POSES = [
  'sitzen', 'winken', 'blick', 'leer', 'stift', 'kompass', 'schild', 'offline', 'zeigen', 'denken', 'freuen', 'traurig', 'staunen',
  'schlafen', 'gaehnen', 'augen-zu', 'streicheln', 'lauf-1', 'lauf-2', 'lauf-3', 'lauf-4', 'huepf-1', 'huepf-2', 'huepf-3', 'essen-1', 'essen-2'
] as const

// While he talks his mouth moves in every pose he stands, sits or lies in (Anton 4.12.2026): each of them has a half-open and an open mouth. (Walking and hopping
// take a moment only and have none; eating moves the mouth by itself.)
const STILL_TALKERS = ['sitzen', 'winken', 'freuen', 'zeigen', 'stift', 'denken', 'traurig', 'staunen', 'gaehnen', 'streicheln', 'schlafen', 'blick'] as const
type StillTalker = (typeof STILL_TALKERS)[number]
export type NewPose = (typeof BASE_POSES)[number] | `${StillTalker}-halb` | `${StillTalker}-offen`
export const NEW_POSES: readonly NewPose[] = [
  ...BASE_POSES,
  ...STILL_TALKERS.flatMap((p) => [`${p}-halb`, `${p}-offen`] as const)
]

/** The old poses (with the Bible) and the new pose that replaces each one. */
export type OldPose = 'blick' | 'winken' | 'sitzen' | 'lesen' | 'stift' | 'buch' | 'kompass' | 'leer' | 'offline'
const OLD_TO_NEW: Record<OldPose, NewPose> = {
  blick: 'blick',
  winken: 'winken',
  sitzen: 'sitzen',
  lesen: 'denken',
  stift: 'stift',
  buch: 'sitzen',
  kompass: 'kompass',
  leer: 'leer',
  offline: 'offline'
}
export const newPoseOf = (old: OldPose): NewPose => OLD_TO_NEW[old]

/** What is shown when a new picture is missing: the old pose that fits best. */
const NEW_TO_OLD: Partial<Record<NewPose, OldPose>> = {
  sitzen: 'sitzen', winken: 'winken', blick: 'blick', leer: 'leer', stift: 'stift', kompass: 'kompass', offline: 'offline',
  zeigen: 'winken', denken: 'lesen', freuen: 'winken', traurig: 'leer', staunen: 'blick', schlafen: 'sitzen', gaehnen: 'sitzen', 'augen-zu': 'sitzen',
  streicheln: 'sitzen', 'lauf-1': 'leer', 'lauf-2': 'sitzen', 'lauf-3': 'leer', 'lauf-4': 'sitzen', 'huepf-1': 'sitzen', 'huepf-2': 'winken',
  'huepf-3': 'sitzen', 'essen-1': 'sitzen', 'essen-2': 'sitzen', schild: 'sitzen'
}
export const oldPoseOf = (p: NewPose): OldPose => NEW_TO_OLD[p] ?? 'sitzen'

/**
 * The picture that fits the sound while he is heard (0 mouth closed, 1 half, 2 open), in the pose he is in; `null` for a pose without mouth pictures.
 */
export function speakingPose(pose: NewPose, mouth: number): NewPose | null {
  if ((STILL_TALKERS as readonly string[]).includes(pose)) return mouth >= 2 ? (`${pose}-offen` as NewPose) : mouth === 1 ? (`${pose}-halb` as NewPose) : pose
  return null
}

const NEW_FOLDER = ['images', 'maskottchen', 'neu'].join('/')
export const newPoseUrl = (p: NewPose) => prependBaseUrl(`${NEW_FOLDER}/${p}.webp`)
export const oldPoseUrl = (p: OldPose) => prependBaseUrl(`images/maskottchen/${p}.webp`)

/**
 * Which new pictures exist: tried once by loading them (a missing file is remembered). The answer is not known at the first moment, so the caller asks again
 * when it changes (`version` goes up).
 */
const known = new Map<NewPose, boolean>()
export function hasNewPose(p: NewPose): boolean | undefined {
  return known.get(p)
}
export function probeNewPose(p: NewPose, done?: (ok: boolean) => void) {
  if (known.has(p)) {
    done?.(known.get(p)!)
    return
  }
  if (typeof Image === 'undefined') return
  const img = new Image()
  img.onload = () => {
    known.set(p, true)
    done?.(true)
  }
  img.onerror = () => {
    known.set(p, false)
    done?.(false)
  }
  img.src = newPoseUrl(p)
}
/** Only for the tests. */
export const forgetPoses = () => known.clear()
