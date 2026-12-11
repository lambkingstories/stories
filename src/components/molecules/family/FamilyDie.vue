<script setup lang="ts">
/**
 * The die with six sides of the family board games (Anton 10.12.2026): a cube that turns in 3D and lands on its number, with painted wooden
 * sides (`images/familie/wuerfel6/<n>.webp`; while a picture is missing the side is plain with dots). The one who uses it decides the number
 * (`value`, 0 = not rolled yet); every change of `spins` lets the cube turn. A tap emits `roll` when `ready`.
 */
import { computed, reactive, watch } from 'vue'
import { prependBaseUrl } from '@/utils/function'

const props = withDefaults(defineProps<{ value: number; spins?: number; ready?: boolean; size?: number; label?: string; fast?: boolean }>(), { spins: 0, ready: false, size: 84, label: '', fast: false })
const emit = defineEmits<{ roll: [] }>()

/** The six sides with their places on the cube. */
const FACES = [
  { n: 1, tf: 'rotateY(0deg)' },
  { n: 6, tf: 'rotateY(180deg)' },
  { n: 3, tf: 'rotateY(90deg)' },
  { n: 4, tf: 'rotateY(-90deg)' },
  { n: 2, tf: 'rotateX(90deg)' },
  { n: 5, tf: 'rotateX(-90deg)' }
]
/** The turn that brings the side of a number to the front. */
const BASE: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] }
const PIPS: Record<number, number[]> = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }

const missing = reactive<Record<number, boolean>>({})
const art = (n: number) => prependBaseUrl(`images/familie/wuerfel6/${n}.webp`)
const turn = computed(() => {
  const [x, y] = BASE[props.value || 5]!
  return `rotateX(-18deg) rotateY(22deg) rotateX(${x + 720 * props.spins}deg) rotateY(${y + 1080 * props.spins}deg)`
})
const state = reactive({ spinning: false })
watch(
  () => props.spins,
  (n, before) => {
    state.spinning = n > (before ?? 0)
  }
)
</script>

<template lang="pug">
  button(type="button" :class="['fdie', { 'is-ready': ready }]" :disabled="!ready" :style="{ width: size + 'px', height: size + 'px' }" :aria-label="label" :data-value="value" data-test="die" @click="emit('roll')")
    span(class="fdie-scene")
      span(class="fdie-cube" :style="{ transform: turn, transition: state.spinning ? `transform ${fast ? 0.45 : 1}s cubic-bezier(0.15, 0.7, 0.2, 1)` : 'none' }")
        span(v-for="f in FACES" :key="f.n" class="fdie-face" :style="{ transform: `${f.tf} translateZ(${size / 2}px)` }")
          img(v-if="!missing[f.n]" :src="art(f.n)" alt="" draggable="false" @error="missing[f.n] = true")
          template(v-else)
            span(v-for="p in 9" :key="p" :class="['fdie-pip', { 'is-on': PIPS[f.n].includes(p) }]")
</template>

<style scoped lang="sass">
.fdie
  position: relative
  flex: none
  display: block
  padding: 0
  border: 0
  background: transparent
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &.is-ready
    cursor: pointer

  &:focus-visible
    outline: 4px solid var(--fam-focus)
    outline-offset: 6px

.fdie-scene
  position: absolute
  inset: 0
  display: block
  perspective: 420px

.fdie-cube
  position: absolute
  inset: 0
  display: block
  transform-style: preserve-3d

// (square sides: rounded ones leave holes at the corners)
.fdie-face
  position: absolute
  inset: 0
  display: grid
  grid-template-columns: repeat(3, 1fr)
  grid-template-rows: repeat(3, 1fr)
  box-sizing: border-box
  padding: 12%
  background: linear-gradient(145deg, #fbe3b8, #e9c48a)
  backface-visibility: hidden

  img
    position: absolute
    inset: 0
    width: 100%
    height: 100%
    object-fit: cover

.fdie-pip
  align-self: center
  justify-self: center
  width: 78%
  aspect-ratio: 1
  border-radius: 50%

  &.is-on
    background: #4a2e14

@media (prefers-reduced-motion: no-preference)
  .fdie.is-ready
    animation: fdie-pulse 1.3s ease-in-out infinite

@keyframes fdie-pulse
  50%
    transform: scale(1.09)
</style>
