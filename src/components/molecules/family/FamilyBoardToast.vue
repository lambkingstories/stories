<script setup lang="ts">
/**
 * What has just happened in a board game ("The dove brings a blessing"), as a short note on top of the board: it comes whenever `n` counts up and
 * goes by itself after a few seconds. It never takes the place of the instruction of the one on turn, and lets every touch through.
 */
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ text: string; n: number; image?: string; tone?: 'ok' | 'bad' | '' }>(), { image: '', tone: '' })
const on = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => props.n,
  () => {
    clearTimeout(timer)
    on.value = !!props.text
    if (on.value) timer = setTimeout(() => (on.value = false), 3800)
  }
)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template lang="pug">
  Transition(name="fbt")
    div(v-if="on && text" :key="n" :class="['fbt', tone ? 'is-' + tone : '']" role="status" data-test="board-toast")
      img(v-if="image" :src="image" alt="" draggable="false")
      strong {{ text }}
</template>

<style scoped lang="sass">
.fbt
  position: absolute
  z-index: 50
  top: 6px
  left: 50%
  transform: translateX(-50%)
  display: flex
  align-items: center
  gap: 8px
  box-sizing: border-box
  width: max-content
  max-width: calc(100% - 20px)
  padding: 7px 14px
  border: 2px solid var(--fam-gold)
  border-radius: 16px
  background: var(--fam-card)
  box-shadow: 0 6px 16px rgba(20, 30, 0, 0.35)
  color: var(--fam-ink)
  font-size: 0.98rem
  line-height: 1.2
  text-align: left
  pointer-events: none

  img
    flex: none
    width: 34px
    height: 34px
    border-radius: 50%
    object-fit: cover

  &.is-ok
    border-color: var(--fam-ok)

  &.is-bad
    border-color: var(--fam-bad)

.fbt-enter-active, .fbt-leave-active
  transition: opacity 0.25s, transform 0.25s

.fbt-enter-from, .fbt-leave-to
  opacity: 0
  transform: translateX(-50%) translateY(-10px)
</style>
