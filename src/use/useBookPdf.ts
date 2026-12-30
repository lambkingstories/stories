/**
 * "Als PDF speichern" for a picture book that was bought. On Android the pack of the book is fetched first; when the iPhone wants a fresh tap after the reading, the note
 * of `useFileNote` asks for it. The caller has asked the parental gate.
 */
import { shallowRef } from 'vue'
import { storeBookEdition, storeBooks } from '@/data/storeBooks'
import { giveFile, noteFileFailed } from '@/use/useFileNote'
import { loadFile, type Delivery } from '@/utils/deliverFile'
import { prependBaseUrl } from '@/utils/function'
import { bookNeedsPack, ensureBookPack } from '@/utils/mediaSplit'

export default function useBookPdf() {
  const files = shallowRef<Record<string, File>>({})
  const busy = shallowRef('')

  async function read(id: string, lang: 'de' | 'en'): Promise<File | null> {
    const b = storeBooks.find((x) => x.id === id)
    const ed = b ? storeBookEdition(b, lang) : null
    if (!ed?.digital) return null
    const key = `${id}/${lang}`
    if (files.value[key]) return files.value[key]!
    try {
      const file = await loadFile(prependBaseUrl(ed.digital.pdf), `${ed.title}.pdf`, 'application/pdf')
      files.value = { ...files.value, [key]: file }
      return file
    } catch (error) {
      console.warn('[book] the PDF could not be read', error)
      return null
    }
  }

  async function save(id: string, lang: 'de' | 'en'): Promise<Delivery> {
    if (busy.value) return 'cancelled'
    busy.value = id
    try {
      if (bookNeedsPack(id) && !(await ensureBookPack(id))) return 'cancelled'
      const file = await read(id, lang)
      return file ? await giveFile(file) : noteFileFailed()
    } finally {
      busy.value = ''
    }
  }
  return { save, busy }
}
