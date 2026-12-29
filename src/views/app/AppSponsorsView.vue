<script setup lang="ts">
/**
 * "Lamby sagt Danke": all sponsors, each with a logo of the same size that leads to its small page (Anton 29.12.2026). Below, for grown-ups only (the parental gate is asked
 * first): how to help, with nothing but the e-mail address. No amounts, no bank details, no payment link: the stores do not allow them.
 */
import { onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import SponsorLogo from '@/components/atoms/SponsorLogo.vue'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import { CONTACT_EMAIL, CONTACT_MAILTO } from '@/data/contact'
import { sponsors } from '@/data/sponsors'
import useParentalGate, { requireParent } from '@/use/useParentalGate'
import { goBackToOrigin } from '@/utils/navBack'
import { openExternal } from '@/utils/openExternal'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()

const helpOpen = ref(false)
let asking = false
async function openHelp() {
  asking = true
  const passed = await requireParent()
  asking = false
  if (passed) helpOpen.value = true
}
// left with the back button of the phone while the question is open: it must not stay over the next page
onBeforeUnmount(() => {
  if (asking) useParentalGate().cancel()
})
</script>

<template lang="pug">
  div(class="thanks-page")
    LkPageHead(:title="t('app.home.sponsorsTitle')" :subtitle="t('app.home.sponsorsText')" pose="winken" @back="goBackToOrigin(router, { name: 'app-main' })")
    main(class="thanks-body")
      ul(class="thanks-list")
        li(v-for="s in sponsors" :key="s.id")
          button(type="button" class="thanks-tile" :data-sponsor="s.id" @click="router.push({ name: 'app-sponsor', params: { sponsorId: s.id } })")
            SponsorLogo(:sponsor="s")
            span(class="thanks-name") {{ s.name }}
            span(class="thanks-role") {{ t(s.main ? 'app.sponsors.main' : 'app.sponsors.one') }}

      button(v-if="!helpOpen" type="button" class="thanks-link" data-test="sponsors-help" @click="openHelp") {{ t('app.sponsors.helpLine') }}
      section(v-else class="thanks-help lk-panel" data-test="sponsors-help-text")
        h2(class="thanks-help-title") {{ t('app.sponsors.helpTitle') }}
        p {{ t('app.sponsors.helpText') }}
        p {{ t('app.sponsors.helpNamed') }}
        button(type="button" class="lk-btn lk-btn--full" data-test="sponsors-mail" @click="openExternal(CONTACT_MAILTO, true)") {{ t('app.sponsors.mail') }}
        p(class="thanks-mail") {{ CONTACT_EMAIL }}
        p(class="thanks-small") {{ t('app.sponsors.noReceipt') }}
</template>

<style scoped lang="sass">
button
  -webkit-tap-highlight-color: transparent
  font-family: inherit

.thanks-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px))

.thanks-body
  max-width: 720px
  margin: 0 auto
  padding: 16px 16px 0

.thanks-list
  list-style: none
  margin: 0
  padding: 0
  display: grid
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr))
  gap: 16px

.thanks-tile
  display: flex
  flex-direction: column
  align-items: center
  width: 100%
  height: 100%
  padding: 12px 12px 14px
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-card)
  background: var(--lk-surface)
  color: var(--lk-text)
  box-shadow: var(--lk-shadow)
  cursor: pointer

  &:active
    transform: translateY(1px)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

  .sponsor-logo
    width: 100%

.thanks-name
  margin-top: 10px
  font-size: 1.15rem
  font-weight: 800
  line-height: 1.2

.thanks-role
  color: var(--lk-muted)
  font-size: 0.95rem

.thanks-link
  display: block
  min-height: 48px
  margin: 24px auto 0
  padding: 0 16px
  border: none
  background: transparent
  color: var(--lk-muted)
  font-size: 1rem
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer

.thanks-help
  margin-top: 26px
  padding: 18px

  p
    margin: 8px 0 0
    line-height: 1.45

  .lk-btn
    margin-top: 16px

.thanks-help-title
  margin: 0
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.2

.thanks-help .thanks-mail
  text-align: center
  font-weight: 700
  -webkit-user-select: text
  user-select: text

.thanks-help .thanks-small
  margin-top: 14px
  color: var(--lk-muted)
  font-size: 0.95rem
</style>
