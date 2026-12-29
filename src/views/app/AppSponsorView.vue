<script setup lang="ts">
/** The small page of one sponsor: the logo, "Sponsor von Lamby", who that is and what became possible. No link, no offers (see `data/sponsors`). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import SponsorLogo from '@/components/atoms/SponsorLogo.vue'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import { sponsors } from '@/data/sponsors'
import { goBackToOrigin } from '@/utils/navBack'

const { t, locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const sponsor = computed(() => sponsors.find((s) => s.id === route.params.sponsorId))
const lang = computed(() => (locale.value === 'en' || locale.value === 'es' ? locale.value : 'de'))
</script>

<template lang="pug">
  div(class="sponsor-page")
    LkPageHead(:title="sponsor ? sponsor.name : t('app.home.sponsorsTitle')" :subtitle="sponsor ? t(sponsor.main ? 'app.sponsors.mainOf' : 'app.sponsors.oneOf') : ''" :lamb="false" @back="goBackToOrigin(router, { name: 'app-sponsors' })")
    main(class="sponsor-body")
      template(v-if="sponsor")
        SponsorLogo(:sponsor="sponsor")
        section(class="sponsor-part")
          h2 {{ t('app.sponsors.who') }}
          p {{ sponsor.who[lang] }}
        section(class="sponsor-part")
          h2 {{ t('app.sponsors.thanks') }}
          p {{ sponsor.thanks[lang] }}
      p(v-else) {{ t('app.sponsors.notFound') }}
</template>

<style scoped lang="sass">
.sponsor-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px))

.sponsor-body
  max-width: 560px
  margin: 0 auto
  padding: 16px 16px 0

  .sponsor-logo
    width: min(56%, 220px)
    margin: 0 auto

.sponsor-part
  margin-top: 24px

  h2
    margin: 0
    font-size: 1.25rem
    font-weight: 800

  p
    margin: 6px 0 0
    font-size: 1.12rem
    line-height: 1.5
</style>
