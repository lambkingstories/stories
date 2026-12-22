/**
 * The recordings of the books (Mum's voice, made with `Buch-Vorlesen/werkzeug`): which page of which book can be read aloud. A picture book page is named after its
 * number; a coloring page after a fingerprint of its title and words, so that a text that was changed in the backend is not read with the old recording (the
 * same sum as in `seiten.py`). `src/data/bookAudio.json` lists what is there; the files lie in `public/audio/buecher/<book>/<language>/<name>.mp3`.
 */
import bookAudio from '@/data/bookAudio.json'

/** A recording for a page. `extra`: only for "read this page" (the picture that belongs to the words of the page before it). */
export interface BookVoice {
  src: string
  extra?: boolean
}

type Lang = 'de' | 'en'
const list = bookAudio as Record<string, Partial<Record<Lang, string[]>>>

const plain = (s: string): string =>
  (s || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\*\*|__/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** FNV-1a over the words, as hex. */
export function voiceKey(title: string, text: string): string {
  let h = 0x811c9dc5
  for (const b of new TextEncoder().encode(`${plain(title)}|${plain(text)}`)) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return h.toString(16).padStart(8, '0')
}

const file = (bookId: string, lang: Lang, name: string): string => `audio/buecher/${bookId}/${lang}/${name}.mp3`

/** There is at least one recording for this book. */
export const hasBookVoice = (bookId: string): boolean => !!list[bookId]

/** A page of a picture book: only in the language of the pages that are shown. */
export function pictureVoice(bookId: string, lang: Lang, page: number): string | null {
  const name = String(page)
  return list[bookId]?.[lang]?.includes(name) ? file(bookId, lang, name) : null
}

/** A page of a coloring book: the recording of exactly these words (a language without words of its own shows the German ones, and they are read). */
export function coloringVoice(bookId: string, lang: string, title: string, text: string): string | null {
  const name = voiceKey(title, text)
  const order: Lang[] = lang === 'en' ? ['en', 'de'] : ['de', 'en']
  const hit = order.find((l) => list[bookId]?.[l]?.includes(name))
  return hit ? file(bookId, hit, name) : null
}
