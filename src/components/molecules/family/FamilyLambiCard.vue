<script setup lang="ts">
/**
 * "Lambi plays along" (Anton 6.12.2026): the card on the players page of a family game. With it Lambi takes a seat of her own; three levels say
 * how well she plays. The choice is the same in all games (useLambiPlayer).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import FamilyCard from './FamilyCard.vue'
import FamilyChip from './FamilyChip.vue'
import useLambiPlayer from '@/use/useLambiPlayer'
import useSfx from '@/use/useSfx'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'
import { BOT_LEVELS, type BotLevel } from '@/utils/lambiBot'
import { toLang } from '@/utils/lambiBrain'
import { prependBaseUrl } from '@/utils/function'

const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambiPlayer()
const { play } = useSfx()
const ui = computed(() => LAMBI_PLAY_UI[toLang(String(locale.value))])
const picture = prependBaseUrl('images/maskottchen/sitzen.webp')

function setOn(v: boolean) {
  lambi.setOn(v)
  void play('tap')
}
function setLevel(l: BotLevel) {
  lambi.setLevel(l)
  void play('tap')
}
</script>

<template lang="pug">
  FamilyCard(:title="ui.title" data-test="lambi-play")
    div(class="flc-head")
      img(class="flc-pic" :src="picture" alt="" draggable="false")
      span(class="flc-sub") {{ ui.sub }}
    div(class="flc-row" role="radiogroup" :aria-label="ui.title")
      FamilyChip(class="flc-chip" :selected="!lambi.on.value" data-test="lambi-play-off" @click="setOn(false)") {{ ui.off }}
      FamilyChip(class="flc-chip" :selected="lambi.on.value" data-test="lambi-play-on" @click="setOn(true)") {{ ui.on }}
    template(v-if="lambi.on.value")
      span(class="flc-how") {{ ui.how }}
      div(class="flc-row" role="radiogroup" :aria-label="ui.how")
        FamilyChip(v-for="l in BOT_LEVELS" :key="l" class="flc-chip" :selected="lambi.level.value === l" :data-test="`lambi-level-${l}`" @click="setLevel(l)") {{ ui.levels[l] }}
      span(class="flc-hint" data-test="lambi-level-hint") {{ ui.hints[lambi.level.value] }}
</template>

<style scoped lang="sass">
.flc-head
  display: flex
  align-items: center
  gap: 12px

.flc-pic
  width: 64px
  height: 64px
  flex: none
  object-fit: contain

.flc-sub
  font-size: 15px
  line-height: 1.35
  color: #40585a

.flc-row
  display: flex
  flex-wrap: wrap
  gap: 8px
  margin-top: 10px

.flc-chip
  flex: 1 1 0
  min-width: 88px

.flc-how
  display: block
  margin-top: 14px
  font-weight: 700
  color: #163d40

.flc-hint
  display: block
  margin-top: 8px
  font-size: 14px
  color: #40585a
</style>
