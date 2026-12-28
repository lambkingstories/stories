/**
 * No build may show or link to a payment outside the stores: no PayPal, no Ko-fi, no bank account.
 *  - Apple: App Review Guideline 3.1.1(a). On the iPhone there is the voluntary tip through StoreKit instead (`TipButton`).
 *  - Google (Anton 28.12.2026): only tax exempt donations are allowed outside Google Play, and we are a business. On Android nothing asks for support.
 * Two guards: the start page and the parents' window are mounted for both, and no source file or text may name such a payment.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, name: 'app-main' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn() })
}))
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => ({ allowed: true })) }))
vi.mock('@choochmeque/tauri-plugin-iap-api', () => ({
  getProducts: vi.fn(async () => ({ products: [] })),
  purchase: vi.fn(),
  OS: 'ios'
}))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })

/** What the child sees or what is in the markup: the button label, the picture name or the link itself. */
const SHOWN = /paypal|ko-?fi/i

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
  vi.doUnmock('@/utils/platform')
  document.body.innerHTML = ''
})

/** The whole text and markup of the page, links included (the buttons are `href` or `aria-label` carrying the target). */
const pageText = (html: string) => html + ' ' + document.body.textContent

async function mountHome(ios: boolean) {
  vi.doMock('@/utils/platform', () => ({ isIOS: ios, isAndroid: false, isMobile: true }))
  const { default: Home } = await import('@/views/app/AppHomeView.vue')
  const wrapper = mount(Home, { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

async function mountParents(ios: boolean) {
  vi.doMock('@/utils/platform', () => ({ isIOS: ios, isAndroid: false, isMobile: true }))
  const { default: Sheet } = await import('@/components/molecules/ParentSheet.vue')
  const wrapper = mount(Sheet, {
    props: { open: true },
    global: { plugins: [i18n], stubs: { RouterLink: true, Teleport: true } },
    attachTo: document.body
  })
  await flushPromises()
  // on the iPhone the tip is folded away behind one small line at the end: open it
  const line = wrapper.find('.give-toggle')
  if (line.exists()) await line.trigger('click')
  await flushPromises()
  return wrapper
}

describe('no payment outside the stores', () => {
  it('start page: no PayPal, no Ko-fi, on iOS and off iOS (the start page does not ask for gifts)', async () => {
    const ios = await mountHome(true)
    expect(pageText(ios.html())).not.toMatch(SHOWN)
    ios.unmount()
    vi.resetModules()
    document.body.innerHTML = ''
    const other = await mountHome(false)
    expect(pageText(other.html())).not.toMatch(SHOWN)
  })

  it("parents' window: the tip on the iPhone, nothing on Android, and no other payment on either", async () => {
    const ios = await mountParents(true)
    expect(pageText(ios.html())).not.toMatch(SHOWN)
    expect(pageText(ios.html())).toContain('Lamby freiwillig unterstützen')
    ios.unmount()
    vi.resetModules()
    document.body.innerHTML = ''
    const other = await mountParents(false)
    const text = pageText(other.html())
    expect(text).not.toMatch(SHOWN)
    expect(text).not.toMatch(/IBAN|unterstütz|spende/i)
    // the rest of the window is there
    expect(text).toContain('Einstellungen')
  })
})

describe('no source file knows such a payment', () => {
  const root = join(__dirname, '..', 'src')
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(vue|ts)$/.test(name)) files.push(p)
    }
  }
  walk(root)

  it('neither a link nor a word of it (the legal texts name what the website does and are copied from there)', () => {
    const found = files.filter((f) => /paypal\.com|ko-?fi\b|\bDE\d{2} ?\d{4} ?\d{4}/i.test(readFileSync(f, 'utf8'))).map((f) => f.replace(root, 'src'))
    expect(found).toEqual([])
  })

  it('no text of the app calls support a donation (that word belongs to charities)', () => {
    const texts = JSON.stringify(messages)
    const said = texts.match(/[^"]*(?:\bSpenden?\b|\bspenden\b|\bdonat(?:e|ion)s?\b)[^"]*/gi) ?? []
    // the sentence that says what the tip is NOT may use it
    expect(said.filter((s) => !/keine Spende|not a donation/.test(s))).toEqual([])
  })
})
