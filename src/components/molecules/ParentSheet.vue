<script setup lang="ts">
/**
 * The parents' window, opened by the "Eltern" button: a floating, softly rounded window with the companion lamb on its rim.
 * It collects everything that is meant for grown-ups: the shop, bringing bought books back (and Lamby Plus, when it is on), the settings (and, on the iPhone, as one small line at
 * the end, the voluntary tip through Apple)
 * and the legal texts. Everything that leaves the app goes through `openExternal`, which asks the parental gate first.
 * On Android nothing asks for support (Anton 28.12.2026): Google allows buttons to PayPal and the like only for tax exempt donations.
 * The symbols (shop, settings, shield) are pictures in `public/images/icons/ui/`.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import LkCompanion from '@/components/atoms/LkCompanion.vue'
import TipButton from '@/components/molecules/TipButton.vue'
import ContactLinks from '@/components/molecules/ContactLinks.vue'
import { isIOS } from '@/utils/platform'
import usePremium, { PLUS_UI, PREMIUM_TEASER } from '@/use/usePremium'
import usePurchases from '@/use/usePurchases'
import { MANAGE_URL } from '@/data/plusProducts'
import { openExternal } from '@/utils/openExternal'
import { sponsors } from '@/data/sponsors'
import { STORE_BOOKS_URL } from '@/data/storeBooks'
import { requireParent } from '@/use/useParentalGate'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()


/** iPhone only: the tip is folded away behind one small line. */
const giveOpen = ref(false)

function go(name: string) {
  emit('close')
  void router.push({ name })
}

// without Plus the books are bought one by one: here they are brought back (Apple asks for this button). Whoever still has a subscription
// from before can end it here.
const { plusOn, plusInfo } = usePremium()
const purchases = usePurchases()
const restoring = computed(() => purchases.status.value === 'purchasing')
const restoreNote = computed(() => (purchases.status.value === 'idle' || purchases.status.value === 'done' ? t('app.buy.restoreHint') : t(`app.buy.status_${purchases.status.value}`)))
async function restore() {
  if (await requireParent()) await purchases.restoreAll()
}
async function manageSubscription() {
  if (await requireParent()) void openExternal(isIOS ? MANAGE_URL.ios : MANAGE_URL.android)
}

/** The numbers about the child are for grown-ups only: the gate comes first. */
async function openOverview() {
  if (!(await requireParent())) return
  go('app-parents')
}

/** Recording a story means the microphone: grown-ups only. */
async function openVoices() {
  if (!(await requireParent())) return
  go('app-voices')
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template lang="pug">
  Teleport(to="body")
    transition(name="parent-sheet")
      div(v-if="open" class="sheet-backdrop" @click.self="emit('close')")
        div(class="sheet" role="dialog" aria-modal="true" aria-labelledby="parent-title")
          //- the lamb sits on the upper rim of the window
          LkCompanion(class="sheet-lamb" pose="blick" :size="88" still)
          div(class="sheet-scroll")
            div(class="sheet-head")
              h2#parent-title(class="sheet-title") {{ t('app.parent.title') }}
              button(type="button" class="sheet-close" :aria-label="t('app.parent.close')" @click="emit('close')")
                ZIconography(name="plus" :size="22" class="close-x")
                span(class="close-label") {{ t('app.parent.close') }}
            p(class="sheet-intro") {{ t('app.parent.intro') }}

            div(class="sheet-rule")

            //- the books are what the app lives on: they stand first (Anton 29.12.2026); the page asks the parental gate
            button(v-if="PREMIUM_TEASER" type="button" class="sheet-row" data-test="parent-books" @click="go('app-buy-books')")
              ZIconography(name="series" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.library.parentTitle') }}
                span(class="row-sub") {{ t('app.library.parentSub') }}
              ZIconography(name="chevron-right" :size="22")

            button(v-if="PLUS_UI" type="button" class="sheet-row" @click="go('app-plus')")
              ZIconography(name="star" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.plus.title') }}
                span(class="row-sub") {{ t('app.parent.plusText') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="go('app-features')")
              ZIconography(name="star" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.features.title') }}
                span(class="row-sub") {{ t('app.parent.featuresText') }}
              ZIconography(name="chevron-right" :size="22")

            button(v-if="PREMIUM_TEASER && !PLUS_UI" type="button" class="sheet-row" data-test="parent-restore" :disabled="restoring" @click="restore")
              ZIconography(name="restart" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.buy.restore') }}
                span(class="row-sub" role="status") {{ restoreNote }}
              ZIconography(name="chevron-right" :size="22")

            button(v-if="!PLUS_UI && plusOn && plusInfo" type="button" class="sheet-row" data-test="parent-manage" @click="manageSubscription")
              ZIconography(name="settings" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.plus.manage') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="openExternal(STORE_BOOKS_URL)")
              ZIconography(name="shop" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.parent.shopTitle') }}
                span(class="row-sub") {{ t('app.parent.shopText') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="openOverview")
              ZIconography(name="profile" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.parent.overviewTitle') }}
                span(class="row-sub") {{ t('app.parent.overviewText') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="openVoices")
              ZIconography(name="headphones" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.parent.voicesTitle') }}
                span(class="row-sub") {{ t('app.parent.voicesText') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="go('app-settings')")
              ZIconography(name="settings" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.parent.settingsTitle') }}
                span(class="row-sub") {{ t('app.parent.settingsText') }}
              ZIconography(name="chevron-right" :size="22")

            button(v-if="sponsors.length" type="button" class="sheet-row" data-test="parent-sponsors" @click="go('app-sponsors')")
              ZIconography(name="heart" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.home.sponsorsTitle') }}
                span(class="row-sub") {{ t('app.sponsors.parentSub') }}
              ZIconography(name="chevron-right" :size="22")

            button(type="button" class="sheet-row" @click="go('app-legal')")
              ZIconography(name="shield" :size="30" class="row-icon")
              span(class="row-text")
                span(class="row-title") {{ t('app.parent.legalTitle') }}
                span(class="row-sub") {{ t('app.parent.legalText') }}
              ZIconography(name="chevron-right" :size="22")

            ContactLinks

            //- iPhone only: the voluntary tip, one small line at the very end; a tap opens the button (Anton 10.11.2026)
            div(v-if="isIOS" class="give")
              button(type="button" class="give-toggle" :aria-expanded="giveOpen" @click="giveOpen = !giveOpen") {{ t('app.parent.giveLine') }}
              div(v-if="giveOpen" class="give-body")
                p(class="support-text") {{ t('app.parent.supportText') }}
                div(class="support-actions")
                  TipButton
</template>

<style scoped lang="sass">
.sheet-backdrop
  position: fixed
  inset: 0
  z-index: 80
  display: flex
  align-items: flex-end
  justify-content: center
  background: rgba(8, 16, 26, 0.55)

// a floating window with room around it, not a sheet that touches the screen edges
.sheet
  position: relative
  width: calc(100% - 28px)
  max-width: 560px
  margin: 0 14px calc(14px + env(safe-area-inset-bottom, 0px))
  border-radius: var(--lk-r-panel)
  background: var(--lk-surface)
  color: var(--lk-text)
  border: 1px solid var(--lk-line)
  box-shadow: 0 20px 50px -14px rgba(0, 0, 0, 0.55)

.sheet-lamb
  position: absolute
  right: 24px
  top: -66px
  z-index: 1

.sheet-scroll
  max-height: calc(86vh - 70px)
  overflow-y: auto
  padding: 24px 20px 20px
  display: flex
  flex-direction: column
  gap: 14px

.sheet-head
  display: flex
  align-items: flex-start
  justify-content: space-between
  gap: 12px

.sheet-title
  margin: 0
  font-size: 2rem
  font-weight: 800
  line-height: 1.1

.sheet-close
  display: flex
  flex-direction: column
  align-items: center
  gap: 2px
  min-width: 56px
  padding: 0
  border: none
  background: transparent
  color: var(--lk-text)
  cursor: pointer

  .z-icon
    width: 48px
    height: 48px
    border: 1px solid var(--lk-line)
    border-radius: 50%
    display: flex
    align-items: center
    justify-content: center
    background: var(--lk-surface)

.close-x
  transform: rotate(45deg)

.close-label
  font-size: 0.8rem
  color: var(--lk-muted)

.sheet-intro
  margin: 0
  font-size: 1.15rem
  line-height: 1.4

.sheet-rule
  height: 1px
  background: var(--lk-line)

// the tip (iPhone): a quiet line of text, not a button that asks
.give
  margin-top: 4px
  text-align: center

.give-toggle
  min-height: 44px
  padding: 0 12px
  border: none
  background: transparent
  color: var(--lk-muted)
  font: inherit
  font-size: 0.9rem
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer

.give-body
  margin-top: 6px
  text-align: left
  display: flex
  flex-direction: column
  gap: 14px

.support-text
  margin: 2px 0 0
  color: var(--lk-muted)
  font-size: 1.05rem

.support-actions
  // one button per row, full width: the label stays on ONE line (also with the longer English and Spanish words)
  display: grid
  grid-template-columns: minmax(0, 1fr)
  gap: 10px
  margin-top: 12px

.sheet-row
  display: flex
  align-items: center
  gap: 14px
  min-height: 88px
  padding: 14px 16px
  text-align: left
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-card)
  background: transparent
  color: var(--lk-text)
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.row-icon
  flex: none
  color: var(--lk-accent)

.sheet-row :deep(.z-icon-outline)
  color: currentColor

.row-text
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column
  gap: 5px

.row-title
  font-weight: 800
  font-size: 1.15rem
  line-height: 1.25

.row-sub
  font-size: 0.95rem
  line-height: 1.35
  color: var(--lk-muted)

.parent-sheet-enter-active,
.parent-sheet-leave-active
  transition: opacity 180ms ease-out
  .sheet
    transition: transform 220ms ease-out

.parent-sheet-enter-from,
.parent-sheet-leave-to
  opacity: 0
  .sheet
    transform: translateY(30px)

// A phone held wide (hardly 375 px high): the window uses the height, without the lamb on its edge, with a smaller title.
@media (max-height: 450px) and (orientation: landscape)
  .sheet
    margin-bottom: calc(8px + env(safe-area-inset-bottom, 0px))

  .sheet-lamb
    display: none

  .sheet-scroll
    max-height: calc(100vh - 24px - env(safe-area-inset-bottom, 0px))
    padding-top: 14px

  .sheet-title
    font-size: 1.5rem
</style>
