/**
 * Anton, 5.12.2026: what stands in Lamby's speech bubble goes away with a short tap anywhere else. A `click`, so that scrolling a page does not take it away;
 * a click the program makes itself (`detail` 0) does not count. The tap still does what it would do anyway.
 */
import { onBeforeUnmount, onMounted } from 'vue'

/** Everything of Lamby: a tap there belongs to him and closes nothing. */
export const LAMBI_PARTS = '.lg, .lg-sheet, .lg-pill, .lg-thing, .lc, .lc-sheet, .lc-explain'

export default function useTapAway(open: () => boolean, close: () => void, own: (target: Element) => boolean = (t) => !!t.closest(LAMBI_PARTS)) {
  const away = (e: Event) => {
    if ((e as MouseEvent).detail === 0 || !open() || !(e.target instanceof Element) || own(e.target)) return
    close()
  }
  onMounted(() => document.addEventListener('click', away, true))
  onBeforeUnmount(() => document.removeEventListener('click', away, true))
}
