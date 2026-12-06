/**
 * Words of Lamby that were written or corrected after the last recording run (Anton 3.12.2026: what stands in her speech bubble is heard too, never a
 * device voice). Such a line is marked `fresh` in the data and is left out, or stands back behind its old recorded words, until its recording is in
 * `lambiVoice.json`; then it appears by itself. The list for the recording: D:\Claude\Lektorat\Lamby-Stimme\wissen-saetze.json.
 */
import { clipsFor } from '@/use/useLambiVoice'

/** These words have a recording in this language. */
export const heard = (text: string, lang: string): boolean => clipsFor([text], lang).length > 0
/** The new words as soon as they are recorded, until then the old ones. */
export const freshOr = (fresh: string | undefined, old: string, lang: string): string => (fresh && heard(fresh, lang) ? fresh : old)
