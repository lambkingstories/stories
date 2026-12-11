<script setup lang="ts">
/**
 * The die of the board games (Anton 12.12.2026): when someone has to roll it comes big into the middle of the screen; after the roll it stays
 * there for a moment (the number can be seen) and then slides small into the lower right corner, where it does not cover the board. Put it into a
 * container that fills the screen (`position: fixed/relative`). It lets every touch through except on the die itself when it is the turn to roll.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import FamilyDie from './FamilyDie.vue'

const props = withDefaults(defineProps<{ value: number; values?: number[]; used?: boolean[]; spins?: number; ready?: boolean; rolling?: boolean; label?: string; hold?: number; fast?: boolean }>(), {
  values: undefined,
  used: () => [],
  spins: 0,
  ready: false,
  rolling: false,
  label: '',
  hold: 800,
  fast: false
})
const emit = defineEmits<{ roll: [] }>()

/** After the roll the die stays in the middle for a moment. */
const holding = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => props.rolling,
  (now, was) => {
    if (was && !now) {
      holding.value = true
      clearTimeout(timer)
      timer = setTimeout(() => (holding.value = false), props.hold)
    }
  }
)
onBeforeUnmount(() => clearTimeout(timer))
const center = computed(() => props.ready || props.rolling || holding.value)
/** One die, or two (the numbers of `values`; a die that has been walked already is dimmed). */
const dice = computed(() => (props.values && props.values.length ? props.values : [props.value]))
const size = computed(() => (dice.value.length > 1 ? 104 : 132))
</script>

<template lang="pug">
  div(class="fds" data-test="die-stage")
    span(:class="['fds-dim', { 'is-on': ready }]" aria-hidden="true")
    div(:class="['fds-die', { 'is-center': center, 'is-ready': ready, 'is-two': dice.length > 1 }]")
      span(v-for="(v, i) in dice" :key="i" :class="['fds-one', { 'is-used': used[i] && !center }]")
        FamilyDie(:value="v" :spins="spins" :size="size" :ready="ready" :fast="fast" :label="label" @roll="emit('roll')")
</template>

<style scoped lang="sass">
.fds
  position: absolute
  inset: 0
  z-index: 9
  pointer-events: none
  container-type: size

// a soft shade behind the big die, so that it is clear what to do now
.fds-dim
  position: absolute
  inset: 0
  background: radial-gradient(circle at 50% 50%, rgba(12, 40, 30, 0.36), rgba(12, 40, 30, 0) 62%)
  opacity: 0
  transition: opacity 0.35s

  &.is-on
    opacity: 1

// small in the corner (a half of its size), big in the middle
.fds-die
  position: absolute
  left: 50%
  top: 50%
  display: flex
  align-items: center
  justify-content: center
  gap: 14px
  width: 132px
  height: 132px
  margin: -66px 0 0 -66px
  transform: translate(calc(50cqw - 56px), calc(50cqh - 50px - env(safe-area-inset-bottom, 0px))) scale(0.5)
  transition: transform 0.6s cubic-bezier(0.3, 1.15, 0.4, 1)
  pointer-events: none

  &.is-two
    width: 240px
    margin-left: -120px
    gap: 12px
    transform: translate(calc(50cqw - 78px), calc(50cqh - 50px - env(safe-area-inset-bottom, 0px))) scale(0.5)

  &.is-center
    transform: translate(0, 0) scale(1)

  &.is-ready
    pointer-events: auto

// a die that has already been walked is dim in the corner
.fds-one
  display: block
  transition: opacity 0.3s

  &.is-used
    opacity: 0.35

@media (prefers-reduced-motion: reduce)
  .fds-die
    transition: none
</style>
