/**
 * The pictures of Lambi. The old ones (`images/maskottchen/<pose>.webp`) show the Bible next to him; Anton wants him without it (2.12.2026), so the new set
 * (`images/maskottchen/neu/<pose>.webp`, made by Codex and cut out by Claude, see `D:\Claude\Lamby-Austausch`) takes over pose by pose as soon as a file exists.
 * Until a new picture is there the old one is shown, so nothing breaks while the set grows.
 */
import { prependBaseUrl } from '@/utils/function'

/** The poses of the new set (one file each, 512 x 512, transparent, the feet at the bottom). */
export const NEW_POSES = [
  'sitzen', 'winken', 'blick', 'leer', 'stift', 'kompass', 'schild', 'offline', 'zeigen', 'denken', 'freuen', 'traurig', 'staunen',
  'schlafen', 'gaehnen', 'augen-zu', 'streicheln', 'mund-halb', 'mund-offen', 'lauf-1', 'lauf-2', 'lauf-3', 'lauf-4', 'huepf-1', 'huepf-2', 'huepf-3', 'essen-1', 'essen-2'
] as const
export type NewPose = (typeof NEW_POSES)[number]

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
  streicheln: 'sitzen', 'mund-halb': 'sitzen', 'mund-offen': 'sitzen', 'lauf-1': 'leer', 'lauf-2': 'sitzen', 'lauf-3': 'leer', 'lauf-4': 'sitzen', 'huepf-1': 'sitzen', 'huepf-2': 'winken',
  'huepf-3': 'sitzen', 'essen-1': 'sitzen', 'essen-2': 'sitzen', schild: 'sitzen'
}
export const oldPoseOf = (p: NewPose): OldPose => NEW_TO_OLD[p] ?? 'sitzen'

/** After a short wave (or thinking, or showing his pencil) he sits down to go on talking. */
export const WAVE_MS = 900
/**
 * While he is heard, a lamb that sits (or has made his little gesture long enough) shows the mouth that fits the sound (0 closed, 1 half, 2 open; Anton
 * 4.12.2026). Every other pose keeps its picture (`null`): pointing, being glad or being sad says more than the mouth.
 */
export function speakingPose(pose: NewPose, mouth: number, talkedMs: number): NewPose | null {
  if (pose !== 'sitzen' && !((pose === 'winken' || pose === 'denken' || pose === 'stift') && talkedMs >= WAVE_MS)) return null
  return mouth >= 2 ? 'mund-offen' : mouth === 1 ? 'mund-halb' : 'sitzen'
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
