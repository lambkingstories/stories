<script setup lang="ts">
/**
 * Lamby in "Good night" (Anton 6.12.2026): she lies down with the child. First she yawns, after a while she sleeps (with `deep` she sleeps from the
 * start: the story is over). She says nothing and nothing can be tapped. Not there when Lamby is switched off.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import useLambi from '@/use/useLambi'
import { newPoseUrl } from '@/utils/lambyPoses'

const props = withDefaults(defineProps<{ deep?: boolean; size?: number }>(), { deep: false, size: 120 })
const lambi = useLambi()
/** How long she yawns before she falls asleep (ms). */
const YAWN_MS = 25000
const asleep = ref(props.deep)
let timer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  // she is here now: the Lamby that walks around the app is not on this page as well
  lambi.lieDown(true)
  if (!asleep.value) timer = setTimeout(() => (asleep.value = true), YAWN_MS)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  lambi.lieDown(false)
})
</script>

<template lang="pug">
  img(v-if="lambi.enabled.value" :class="['lsl', { 'is-asleep': asleep }]" :src="newPoseUrl(asleep ? 'schlafen' : 'gaehnen')" :width="size" :height="size" alt="" draggable="false" aria-hidden="true" data-test="lambi-sleeper")
</template>

<style scoped lang="sass">
.lsl
  display: block
  margin: 0 auto
  object-fit: contain
  pointer-events: none
  opacity: 0.92

@media (prefers-reduced-motion: no-preference)
  .lsl.is-asleep
    animation: lsl-breathe 4.2s ease-in-out infinite
    transform-origin: 50% 100%

@keyframes lsl-breathe
  0%, 100%
    transform: scale(1)
  50%
    transform: scale(1.03, 1.045)
</style>
