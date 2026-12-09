<script setup lang="ts">
/**
 * The request for a rating (Anton, 9.12.2026): once an adventure is finished the app asks, in one calm card, whether the grown-ups would give it a rating
 * in the store. Nothing is promised for it, it never comes in the middle of a game, a tap on "rate" goes through the parental gate (it leaves the app),
 * and the card goes away for good after a tap on either button (or after it was shown three times). Only in the store builds.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PREMIUM_TEASER } from '@/use/usePremium'
import { openExternal } from '@/utils/openExternal'
import { isIOS } from '@/utils/platform'
import { RATE_URL } from '@/data/plusProducts'

const KEY = 'lk-rate-ask-v1'
const MAX_SHOWN = 3

interface Saved {
  shown: number
  done: boolean
}

function read(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    return { shown: Number(raw.shown) || 0, done: raw.done === true }
  } catch {
    return { shown: 0, done: false }
  }
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // no storage: the card may come again
  }
}

const { t } = useI18n({ useScope: 'global' })
const saved = read()
const visible = ref(PREMIUM_TEASER && !saved.done && saved.shown < MAX_SHOWN)
if (visible.value) write({ ...saved, shown: saved.shown + 1 })

const url = computed(() => (isIOS ? RATE_URL.ios : RATE_URL.android))

function close() {
  write({ shown: MAX_SHOWN, done: true })
  visible.value = false
}

/** `openExternal` asks the parental gate itself; the card goes away only when the store page was really opened. */
async function rate() {
  if (await openExternal(url.value)) close()
}
</script>

<template lang="pug">
  section(v-if="visible" class="rate" data-test="rate-ask" aria-labelledby="rate-title")
    h2(id="rate-title" class="rate-title") {{ t('app.plus.rateTitle') }}
    p(class="rate-text") {{ t('app.plus.rateText') }}
    div(class="rate-actions")
      button(type="button" class="lk-btn lk-btn--small" data-test="rate-go" @click="rate") {{ t('app.plus.rateGo') }}
      button(type="button" class="lk-btn lk-btn--outline lk-btn--small" data-test="rate-later" @click="close") {{ t('app.plus.rateLater') }}
</template>

<style scoped lang="sass">
.rate
  display: flex
  flex-direction: column
  gap: 8px
  padding: 16px 18px
  border-radius: 22px
  border: 1px solid var(--lk-line)
  background: var(--lk-surface)
  text-align: center

.rate-title
  margin: 0
  font-size: 1.15rem
  font-weight: 800

.rate-text
  margin: 0
  color: var(--lk-muted)
  line-height: 1.4

.rate-actions
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 10px
</style>
