<script setup lang="ts">
/**
 * Lamby's voice, on or off (Anton 5.12.2026): she is silent at every start of the app; this small button switches her on, and off again.
 */
import { computed } from 'vue'
import { soundIsOn, turnSoundOff, turnSoundOn } from '@/use/useLambiVoice'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ lang: string }>()
/** `on`: just switched on (what stands in the bubble can now be said). */
const emit = defineEmits<{ on: [] }>()

const on = computed(() => soundIsOn())
const WORDS: Record<string, [string, string]> = { de: ['Ton an', 'Stumm'], en: ['Sound on', 'Mute'], es: ['Con sonido', 'Silencio'] }
const words = computed(() => WORDS[props.lang] ?? WORDS.de!)
const picture = computed(() => prependBaseUrl(`images/abenteuer/ui/${on.value ? 'ton-an' : 'ton-aus'}.webp`))
function toggle() {
  if (on.value) {
    turnSoundOff()
    return
  }
  turnSoundOn()
  emit('on')
}
</script>

<template lang="pug">
  button(type="button" class="lk-snd" :aria-pressed="on" :aria-label="on ? words[1] : words[0]" data-test="lambi-sound" data-lambi-ask @click.stop="toggle")
    img(:src="picture" alt="" draggable="false")
    span {{ on ? words[1] : words[0] }}
</template>

<style scoped lang="sass">
.lk-snd
  display: inline-flex
  align-items: center
  gap: 5px
  min-height: 30px
  padding: 2px 9px 2px 5px
  border: 1px solid rgba(31, 58, 95, 0.18)
  border-radius: 999px
  background: #fff
  color: #4b5568
  font: inherit
  font-size: 0.74rem
  font-weight: 700
  line-height: 1
  cursor: pointer
  pointer-events: auto
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  img
    width: 20px
    height: 20px
    max-width: none
    object-fit: contain
</style>
