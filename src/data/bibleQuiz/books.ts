/**
 * Which part of the Bible a passage is from, read from the name of the book in the reference ("1. Mose 6,14", "Genesis 6:14", "Génesis 6,14").
 * The books of the New Testament are listed (in German, English and Spanish); every other book belongs to the Old Testament.
 */
export type Testament = 'ot' | 'nt'

const NT = new Set([
  // German (Luther)
  'matthäus', 'markus', 'lukas', 'johannes', 'apostelgeschichte', 'römer', 'korinther', 'galater', 'epheser', 'philipper', 'kolosser', 'thessalonicher', 'timotheus', 'titus', 'philemon', 'hebräer', 'jakobus', 'petrus', 'judas', 'offenbarung',
  // English
  'matthew', 'mark', 'luke', 'john', 'acts', 'romans', 'corinthians', 'galatians', 'ephesians', 'philippians', 'colossians', 'thessalonians', 'timothy', 'hebrews', 'james', 'peter', 'jude', 'revelation',
  // Spanish
  'mateo', 'marcos', 'lucas', 'juan', 'hechos', 'romanos', 'corintios', 'gálatas', 'efesios', 'filipenses', 'colosenses', 'tesalonicenses', 'timoteo', 'tito', 'filemón', 'hebreos', 'santiago', 'pedro', 'apocalipsis'
])

/** The book of a reference without the number before it and without chapter and verse ("1. Johannes 4,8" gives "johannes"). */
export function bookOfRef(ref: string): string {
  const m = ref.trim().match(/^(?:[1-3]\.?\s*)?([^\d]+?)\s*\d/u)
  return (m?.[1] ?? ref).trim().toLowerCase()
}

export function testamentOfRef(ref: string): Testament {
  return NT.has(bookOfRef(ref)) ? 'nt' : 'ot'
}
