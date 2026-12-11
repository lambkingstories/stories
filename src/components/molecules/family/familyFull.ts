/** Told by `MapTable` to what is inside it: the game fills the whole display now (then the bar of the game is the low one). */
import type { InjectionKey, Ref } from 'vue'

export const FAMILY_FULL: InjectionKey<Readonly<Ref<boolean>>> = Symbol('family-full')
