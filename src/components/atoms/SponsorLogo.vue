<script setup lang="ts">
/** The logo of a sponsor on a white tile: all of them the same size and shape. */
import type { Sponsor } from '@/data/sponsors'
import { prependBaseUrl } from '@/utils/function'

defineProps<{ sponsor: Sponsor }>()
</script>

<template lang="pug">
  span(class="sponsor-logo")
    img(:src="prependBaseUrl(sponsor.logo)" alt="" draggable="false" decoding="async")
</template>

<style scoped lang="sass">
.sponsor-logo
  display: block
  aspect-ratio: 1
  overflow: hidden
  border: 1px solid var(--lk-line)
  border-radius: 18px
  background: #ffffff

  img
    display: block
    width: 100%
    height: 100%
    object-fit: cover
</style>
