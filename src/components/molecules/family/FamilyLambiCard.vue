<script setup lang="ts">
/**
 * "Lambi plays along" (Anton 6.12.2026): the card on the players page of a family game. With it Lambi takes a seat of her own, against the child or
 * together with it as one team; four levels say how well she plays ("like me" follows the child). The choice is the same in all games (useLambiPlayer).
 * The parents can switch her off as a player: then the card is not there.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import FamilyCard from './FamilyCard.vue'
import FamilyChip from './FamilyChip.vue'
import useLambiPlayer, { type LambiPlayMode } from '@/use/useLambiPlayer'
import useSfx from '@/use/useSfx'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'
import type { BotLevel } from '@/utils/lambiBot'
import { toLang } from '@/utils/lambiBrain'
import { newPoseUrl } from '@/utils/lambyPoses'

/** `team`: the game can be played together with her as one team. */
const props = withDefaults(defineProps<{ team?: boolean }>(), { team: true })
const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambiPlayer()
const { play } = useSfx()
const ui = computed(() => LAMBI_PLAY_UI[toLang(String(locale.value))])
const picture = newPoseUrl('sitzen')
const modes = computed<LambiPlayMode[]>(() => (props.team ? ['off', 'versus', 'together'] : ['off', 'versus']))
/** A game without teams shows "together" as "against". */
const mode = computed<LambiPlayMode>(() => (!props.team && lambi.mode.value === 'together' ? 'versus' : lambi.mode.value))

function setMode(m: LambiPlayMode) {
  lambi.setMode(m)
  void play('tap')
}
function setLevel(l: BotLevel) {
  lambi.setLevel(l)
  void play('tap')
}
</script>

<template lang="pug">
  FamilyCard(v-if="lambi.allowed.value" :title="ui.title" data-test="lambi-play")
    div(class="flc-head")
      img(class="flc-pic" :src="picture" alt="" draggable="false")
      span(class="flc-sub") {{ ui.sub }}
    div(class="flc-row" role="radiogroup" :aria-label="ui.title")
      FamilyChip(v-for="m in modes" :key="m" class="flc-chip" :selected="mode === m" :data-test="`lambi-play-${m}`" @click="setMode(m)") {{ ui.modes[m] }}
    span(v-if="mode !== 'off'" class="flc-hint" data-test="lambi-mode-hint") {{ ui.modeHints[mode] }}
    template(v-if="mode !== 'off'")
      span(class="flc-how") {{ ui.how }}
      div(class="flc-row" role="radiogroup" :aria-label="ui.how")
        FamilyChip(v-for="l in lambi.levels.value" :key="l" class="flc-chip" :selected="lambi.level.value === l" :data-test="`lambi-level-${l}`" @click="setLevel(l)") {{ ui.levels[l] }}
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
  color: var(--fam-muted)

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
  color: var(--fam-ink)

.flc-hint
  display: block
  margin-top: 8px
  font-size: 14px
  color: var(--fam-muted)
</style>
