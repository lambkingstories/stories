<script setup lang="ts">
/**
 * The dice of the board games in their fixed place, the lower right corner (Anton 12.12.2026: "die Würfel sollen in der Ecke bleiben", no zooming
 * into the middle). One die or two side by side with room between them (they never overlap). When it is time to roll the box shines, the dice pulse
 * and the word "Roll" stands below them; a tap anywhere on the box rolls. A die that has been walked already is dim.
 */
import { computed } from 'vue'
import FamilyDie from './FamilyDie.vue'

const props = withDefaults(defineProps<{ values: number[]; used?: boolean[]; spins?: number; ready?: boolean; label?: string; caption?: string; fast?: boolean }>(), {
  used: () => [],
  spins: 0,
  ready: false,
  label: '',
  caption: '',
  fast: false
})
const emit = defineEmits<{ roll: [] }>()
const two = computed(() => props.values.length > 1)
const size = computed(() => (two.value ? 38 : 48))
const tap = () => {
  if (props.ready) emit('roll')
}
</script>

<template lang="pug">
  div(:class="['fdb', { 'is-ready': ready, 'is-two': two }]" data-test="die-stage" @click="tap")
    span(class="fdb-dice")
      span(v-for="(v, i) in values" :key="i" :class="['fdb-one', { 'is-used': used[i] }]" @click.stop)
        FamilyDie(:value="v" :spins="spins" :size="size" :ready="ready" :fast="fast" :label="label" @roll="emit('roll')")
    span(class="fdb-cap" aria-hidden="true") {{ ready ? caption : '' }}
</template>

<style scoped lang="sass">
.fdb
  flex: none
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  box-sizing: border-box
  min-width: 96px
  height: 100px
  // (a cube turned in 3D reaches a quarter of its side beyond its box, on every side)
  padding: 16px 20px 4px
  border: 3px solid transparent
  border-radius: 20px
  background: color-mix(in srgb, var(--fam-card) 86%, transparent)
  box-shadow: var(--fam-shadow)
  -webkit-tap-highlight-color: transparent

  &.is-ready
    border-color: var(--fam-gold)
    background: var(--fam-card)
    cursor: pointer

.fdb-dice
  display: flex
  align-items: center
  // (a cube turned in 3D is wider than its side: this much room keeps two of them apart)
  gap: 24px

.fdb-one
  display: block
  transition: opacity 0.3s

  &.is-used
    opacity: 0.3

.fdb-cap
  min-height: 1.1em
  margin-top: 14px
  color: var(--fam-ink)
  font-size: 0.85rem
  font-weight: 800
  line-height: 1.1

@media (prefers-reduced-motion: no-preference)
  .fdb.is-ready
    animation: fdb-shine 1.3s ease-in-out infinite

@keyframes fdb-shine
  50%
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--fam-gold) 45%, transparent), var(--fam-shadow)
</style>
