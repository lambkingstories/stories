/**
 * The picture books of LambKing Stories. They stand in "Lambys Bibliothek" (`useLibrary`): the child looks inside (the preview) and listens to a sample, the parents
 * buy the digital book on their own page (`AppBuyBooksView`) or go on to the printed one at https://lambking.store. A book that is not in the store yet is marked
 * "coming soon": it shows only the preview, and the last page of the preview says that it comes soon. Books of the backend series
 * "Einzelne Bücher" (printed only) stand in the library as well. (The coming-soon preview of "Völker der Bibel" was taken out again on 22.11.2026.)
 */
import { printedBookUrl } from '@/data/bookPages'

export const STORE_URL = 'https://lambking.store'
/** The printed books on our website (straight to the books, not to the start of the page). */
export const STORE_BOOKS_URL = 'https://lambking.store/#buecher'

/** One picture of a preview; `ratio` is its width divided by its height (a double page is 1.5, a single page 0.75). */
export interface PreviewPage {
  src: string
  ratio: number
}

export interface StoreBook {
  id: string
  /** The series the printed book belongs to; shown above the title. */
  series: string
  /** The name of the series in English (shown in the English app instead of `series`). */
  seriesEn?: string
  title: { de: string; en: string }
  text: { de: string; en: string }
  /** The cover, relative to the base of the app, and its width divided by its height (a square one is 1). */
  cover: string
  coverRatio?: number
  /**
   * The English edition (Anton 22.11.2026: in English everything must be English, the cover too, and a book that is not English is not shown): the cover of the English
   * edition and its shape. A book without it is not an English book yet and does not appear in the English shelf.
   */
  coverEn?: string
  coverRatioEn?: number
  /** A look inside and the whole book for the English edition (the pictures of the book itself are in the language of the book). Until they are there, the English card has only the store button. */
  previewEn?: { pages: PreviewPage[] }
  digitalEn?: { price: string; pages: PreviewPage[]; pdf: string }
  /** `false`: the English edition has no printed book in the store (it is sold in the app only). Without it `printed` counts. */
  printedEn?: boolean
  url: string
  /** `false`: there is no printed book to be had in the store (yet), the book is sold in the app only. */
  printed?: boolean
  /** The book is announced but not for sale yet: "coming soon" instead of the store button. */
  comingSoon?: boolean
  /** A look inside: the cover, then these pictures; the last page says that the book can be bought (or that it comes soon). */
  preview?: { pages: PreviewPage[] }
  /** Which pages of the whole book the look inside shows (in the same order): their recordings are the sample to listen to. */
  sample?: number[]
  /**
   * The book can also be bought as a digital book in the app (one purchase of the store, product `bookProductId(id)`): all pages are read in the app,
   * and the whole book can be downloaded as a PDF. `price` is shown until the store has answered with its own price. The pages and the file lie
   * in folders with a code in their name (they are not listed anywhere; the purchase decides who is shown the way there).
   */
  digital?: { price: string; pages: PreviewPage[]; pdf: string }
}

/** A digital book of the store whose pages are numbered `seite-01.webp` … in a folder. */
const digitalPages = (folder: string, count: number): PreviewPage[] => Array.from({ length: count }, (_, i) => ({ src: `${folder}/seite-${String(i + 1).padStart(2, '0')}.webp`, ratio: 1 }))

/** True when the book exists in this language (a book is German always; it is English when it has an English cover and an English title). */
export const storeBookIn = (b: StoreBook, lang: 'de' | 'en'): boolean => lang === 'de' || (!!b.coverEn && !!b.title.en)

/** What the reader shows of a book in one language: the German edition, or the English one where the book has it. */
export const storeBookEdition = (b: StoreBook, lang: 'de' | 'en') => {
  const en = lang === 'en' && storeBookIn(b, 'en')
  return {
    title: en ? b.title.en : b.title.de,
    cover: en ? b.coverEn! : b.cover,
    ratio: (en ? b.coverRatioEn : b.coverRatio) ?? 1,
    preview: (en ? b.previewEn : b.preview)?.pages ?? [],
    sample: b.sample ?? [],
    digital: en ? b.digitalEn : b.digital,
    printed: (en ? (b.printedEn ?? b.printed) : b.printed) !== false
  }
}

/** The books that can be bought digitally in the app. */
export const digitalBooks = (): StoreBook[] => storeBooks.filter((b) => !!b.digital)

export const storeBooks: StoreBook[] = [
  {
    id: 'der-mann-im-baum-zachaeus',
    series: 'Der Mann im Baum',
    seriesEn: 'The Man in the Tree',
    title: { de: 'Zachäus begegnet Jesus', en: 'Zacchaeus meets Jesus' },
    text: {
      de: 'Ein Bilderbuch über Zachäus in Jericho. Jesus sieht jeden einzelnen Menschen, und seine Liebe kann jedes Herz verändern. Mit einem QR-Code zum Geschichts-Song.',
      en: 'A picture book about Zacchaeus in Jericho. Jesus sees every single person, and his love can change every heart. With a QR code for the story song.'
    },
    cover: 'images/buecher/zachaeus-cover.webp',
    // the English edition "The Man in the Tree – Zacchaeus meets Jesus!" (Anton 5.12.2026: in the app, too; no printed English book in the store)
    coverEn: 'images/buecher/zachaeus-cover-en.webp',
    printedEn: false,
    previewEn: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/zachaeus-vorschau-en/seite-${n}.webp`, ratio: 1 })) },
    digitalEn: { price: '2,99 €', pages: digitalPages('images/buecher/zachaeus-voll-k7q2/en', 30), pdf: 'images/buecher/zachaeus-voll-k7q2/en/The-Man-in-the-Tree-k7q2.pdf' },
    url: printedBookUrl('der-mann-im-baum-zachaeus', STORE_URL),
    // five sample pages (the sixth of the landing page is left out, so that the end of the story stays a surprise); with the cover and
    // the page about buying the preview has seven pages
    preview: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/zachaeus-vorschau/seite-${n}.webp`, ratio: 1 })) },
    sample: [3, 5, 10, 16, 21],
    // the whole book: 30 pages (the cover first, the imprint last); the price of the store replaces this one on the phone
    digital: { price: '2,99 €', pages: digitalPages('images/buecher/zachaeus-voll-k7q2', 30), pdf: 'downloads/Der-Mann-im-Baum-Zachaeus-begegnet-Jesus-k7q2.pdf' }
  },
  {
    id: 'eine-nacht-voller-freude',
    series: 'LambKing Bilderbücher',
    seriesEn: 'LambKing Picture Books',
    title: { de: 'Eine Nacht voller Freude', en: 'A Night Full of Joy' },
    text: {
      de: 'Die Weihnachtsgeschichte nach dem Lukasevangelium: von der Botschaft an Maria bis zu den Hirten an der Krippe.',
      en: 'The Christmas story from the Gospel of Luke: from the message to Mary to the shepherds at the manger.'
    },
    cover: 'images/buecher/nacht-cover.webp',
    // the English edition (Anton 5.12.2026): sold in the app only; its pages lie below the folder of the German book, so that they come in the same Play pack
    coverEn: 'images/buecher/nacht-cover-en.webp',
    printedEn: false,
    previewEn: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/nacht-vorschau-en/seite-${n}.webp`, ratio: 1 })) },
    digitalEn: { price: '2,99 €', pages: digitalPages('images/buecher/nacht-voll-r8m4/en', 40), pdf: 'images/buecher/nacht-voll-r8m4/en/A-Night-Full-of-Joy-r8m4.pdf' },
    url: printedBookUrl('eine-nacht-voller-freude', STORE_URL),
    preview: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/nacht-vorschau/seite-${n}.webp`, ratio: 1 })) },
    sample: [3, 4, 5, 11, 14],
    // the whole book: the cover, the 38 pages and the imprint; the price of the store replaces this one on the phone
    digital: { price: '2,99 €', pages: digitalPages('images/buecher/nacht-voll-r8m4', 40), pdf: 'downloads/Eine-Nacht-voller-Freude-r8m4.pdf' }
  },
  {
    // Band 2 (Anton 5.12.2026: sold in the app; the printed book is not in the store yet, so there is no button to it)
    id: 'der-gast-in-simons-boot',
    series: 'LambKing Bilderbücher',
    seriesEn: 'LambKing Picture Books',
    title: { de: 'Der Gast in Simons Boot', en: 'The Guest in Simon’s Boat' },
    text: {
      de: 'Die ganze Nacht hat Simon keinen einzigen Fisch gefangen. Dann steigt Jesus in sein Boot. Eine Geschichte nach Lukas 5: Petrus begegnet Jesus.',
      en: 'All night long Simon has not caught a single fish. Then Jesus steps into his boat. A story from Luke 5: Peter meets Jesus.'
    },
    cover: 'images/buecher/boot-cover.webp',
    coverEn: 'images/buecher/boot-cover-en.webp',
    previewEn: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/boot-vorschau-en/seite-${n}.webp`, ratio: 1 })) },
    digitalEn: { price: '2,99 €', pages: digitalPages('images/buecher/boot-voll-x7q9/en', 37), pdf: 'images/buecher/boot-voll-x7q9/en/The-Guest-in-Simons-Boat-x7q9.pdf' },
    url: STORE_URL,
    printed: false,
    preview: { pages: [1, 2, 3, 4, 5].map((n) => ({ src: `images/buecher/boot-vorschau/seite-${n}.webp`, ratio: 1 })) },
    sample: [3, 4, 5, 6, 7],
    // the whole book: the 36 pages (the title first) and the back with the imprint
    digital: { price: '2,99 €', pages: digitalPages('images/buecher/boot-voll-x7q9', 37), pdf: 'downloads/Der-Gast-in-Simons-Boot-x7q9.pdf' }
  }
]
