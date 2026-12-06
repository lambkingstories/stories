<script setup lang="ts">
/**
 * "Lambi, help me" (Anton 6.12.2026): the round button in the bar of a game. Lambi points at something that helps; a round has a few tips (the badge
 * says how many are left). The parents can switch Lambi off as a player: then there is no tip button either.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambiPlayer from '@/use/useLambiPlayer'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'
import { toLang } from '@/utils/lambiBrain'
import { newPoseUrl } from '@/utils/lambyPoses'

defineProps<{ left: number; disabled?: boolean }>()
const emit = defineEmits<{ tip: [] }>()
const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambiPlayer()
const ui = computed(() => LAMBI_PLAY_UI[toLang(String(locale.value))])
const picture = newPoseUrl('zeigen')
</script>

<template lang="pug">
  button(v-if="lambi.allowed.value" type="button" class="flt" :disabled="disabled || left <= 0" :aria-label="`${ui.tip} (${ui.tipLeft.replace('{n}', String(left))})`" :title="ui.tip" data-test="lambi-tip" @click="emit('tip')")
    img(:src="picture" alt="" draggable="false")
    span(class="flt-n" aria-hidden="true") {{ left }}
</template>

<style scoped lang="sass">
.flt
  position: relative
  flex: none
  display: grid
  place-items: center
  width: 44px
  height: 44px
  padding: 0
  border: 1.5px solid rgba(255, 255, 255, 0.4)
  border-radius: 50%
  background: rgba(255, 255, 255, 0.18)
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  img
    width: 34px
    height: 34px
    object-fit: contain

  &:disabled
    opacity: 0.45
    cursor: default

  &:focus-visible
    outline: 3px solid var(--fam-focus)
    outline-offset: 2px

.flt-n
  position: absolute
  right: -4px
  bottom: -4px
  min-width: 20px
  height: 20px
  padding: 0 4px
  border-radius: 10px
  background: var(--fam-card)
  color: var(--fam-ink)
  font-size: 12px
  font-weight: 800
  line-height: 20px
  text-align: center
</style>
