import { describe, expect, it } from 'vitest'
import { bookOfRef, testamentOfRef } from '@/data/bibleQuiz/books'

describe('which part of the Bible', () => {
  it('reads the book out of the reference', () => {
    expect(bookOfRef('1. Mose 6,14')).toBe('mose')
    expect(bookOfRef('Psalm 23,1')).toBe('psalm')
    expect(bookOfRef('1. Johannes 4,8')).toBe('johannes')
    expect(bookOfRef('Philemon 10-16')).toBe('philemon')
    expect(bookOfRef('Genesis 6:14')).toBe('genesis')
    expect(bookOfRef('2 Kings 20:6')).toBe('kings')
  })
  it('puts the books in the right testament', () => {
    for (const r of ['1. Mose 6,14', 'Josua 2,18', 'Rut 1,20', 'Jona 1,17', 'Psalm 23,1', 'Sprüche 3,5', 'Daniel 6,17', 'Genesis 6:14', 'Judges 6:12']) expect(testamentOfRef(r), r).toBe('ot')
    for (const r of ['Matthäus 5,3', 'Lukas 15,8', 'Johannes 3,16', '1. Johannes 4,8', 'Judas 3', 'Offenbarung 21,4', 'Apostelgeschichte 2,4', 'Römer 8,28', '1. Korinther 13,4', 'Philemon 10-16', 'Luke 15:8', 'Revelation 21:4', '1 John 4:8', 'Hechos 2:4']) expect(testamentOfRef(r), r).toBe('nt')
  })
})
