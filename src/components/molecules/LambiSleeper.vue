<script setup lang="ts">
/**
 * Lamby in "Good night" (Anton 6.12.2026): she lies down with the child. First she yawns, after a while she sleeps (with `deep` she sleeps from the
 * start: the story is over). She says nothing and nothing can be tapped. She is only there when she walks along ("come along") or was asked to the
 * good-night story in her menu; never when Lamby is switched off.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import useLambi from '@/use/useLambi'
import { newPoseUrl } from '@/utils/lambyPoses'

const props = withDefaults(defineProps<{ deep?: boolean; size?: number }>(), { deep: false, size: 120 })
const lambi = useLambi()
/** How long she yawns before she falls asleep (ms). */
const YAWN_MS = 25000
const asleep = ref(props.deep)
let timer: ReturnType<typeof setTimeout> | undefined
const here = computed(() => lambi.enabled.value && (lambi.follow.value || lambi.tucked.value))
// while she lies here the Lamby that walks around the app is not on this page as well
let lying = false
function lie(on: boolean) {
  if (on === lying) return
  lying = on
  lambi.lieDown(on)
}
watch(here, lie)
onMounted(() => {
  lie(here.value)
  if (!asleep.value) timer = setTimeout(() => (asleep.value = true), YAWN_MS)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  lie(false)
})
</script>

<template lang="pug">
  img(v-if="here" :class="['lsl', { 'is-asleep': asleep }]" :src="newPoseUrl(asleep ? 'schlafen' : 'gaehnen')" :width="size" :height="size" alt="" draggable="false" aria-hidden="true" data-test="lambi-sleeper")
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
