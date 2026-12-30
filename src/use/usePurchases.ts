/**
 * Buying Lamby Plus (the subscription, per year or per month) and single coloring books through the store of the phone:
 * StoreKit on iOS, Play Billing on Android, both through `@choochmeque/tauri-plugin-iap-api`. In the browser (and on the desktop)
 * there is nothing to buy: `PURCHASES_AVAILABLE` is false and the Plus page only says where Plus can be bought.
 *
 * What the person owns is read from the store ("restore"): when the app starts, after every purchase and on the button "Käufe
 * wiederherstellen". The result is handed to `usePremium` and kept on the device (`lk-plus-owned-v1`): a book that was bought stays
 * open without a connection for good, Plus keeps working for a while (`OFFLINE_DAYS`). There is no server and no receipt check of our own: the
 * store is asked on the device, which is enough for an app without money at stake per person.
 *
 * Every way to spend money starts with the parental gate (`requireParent`).
 */
import { ref } from 'vue'
import { isIOS } from '@/utils/platform'
import { requireParent } from '@/use/useParentalGate'
import { PLUS_TEST, setOwnedBooks, setPlusInfo, setSubscribed, setTestBook, type PlusInfo } from '@/use/usePremium'
import { introRuns, plusOffer } from '@/data/plus'
import { storeBooks } from '@/data/storeBooks'
import { PLUS_PRODUCTS, bookProductId, isBookProduct, type PlusPlan } from '@/data/plusProducts'
import type { Product, Purchase, SubscriptionOffer } from '@choochmeque/tauri-plugin-iap-api'

/** Native shells (Tauri Android/iOS, Electron) set `VITE_APP_NATIVE=true`; only there is a store to talk to. */
export const PURCHASES_AVAILABLE: boolean = import.meta.env.VITE_APP_NATIVE === 'true'

const CACHE_KEY = 'lk-plus-owned-v1'
/** How long Plus is trusted while the store cannot be asked (no connection). A bought book has no such end: it was paid for good. */
export const OFFLINE_DAYS = 14

/**
 * - `purchasing`: the store sheet is open or being opened.
 * - `done` / `restored` / `nothing`: a purchase went through / an earlier purchase was found / nothing to restore.
 * - `pending`: "Ask to Buy": a parent still has to approve on their device.
 * - `unavailable`: the store has nothing to sell (not set up yet, or no connection).
 * - `failed`: anything else that went wrong. Cancelling is not a failure and goes back to `idle`.
 */
export type PurchaseStatus = 'idle' | 'purchasing' | 'done' | 'restored' | 'nothing' | 'pending' | 'unavailable' | 'failed'

const status = ref<PurchaseStatus>('idle')
/** The price of every plan and book in the money of the store ("29,99 €"), once the store has answered. */
const prices = ref<Record<string, string>>({})
/**
 * The price as it is shown (Anton and Dot, 7.12.2026: never a wrong amount): the price of the store of this country; in the app, as long as the store
 * has not answered, "loading" instead of a number; only in the browser (no store) the number written on the page.
 */
export function shownPrice(key: string, pageText: string, loading: string): string {
  return prices.value[key] ?? (PURCHASES_AVAILABLE ? loading : pageText)
}
/** Android: the offer to buy for each plan (the base plan with the best first price for this person). */
const offerTokens: Record<string, string> = {}
/** The start price of a plan, only where the store still offers it to this person (Apple gives it once; Anton, 27.11.2026). */
const introPrices = ref<Record<string, string>>({})

/** iOS: asks StoreKit which of these products still have a start price for this Apple account. No answer means no promise. */
async function iosIntroOffers(ids: string[]): Promise<Record<string, string>> {
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return (await invoke<{ offers: Record<string, string> }>('plugin:purchase-check|intro_offers', { productIds: ids })).offers ?? {}
  } catch (error) {
    console.warn('[purchases] start prices could not be asked', error)
    return {}
  }
}

/** The start price to show for a plan: in the app only what the store still offers, in the browser the text of the page. */
export function shownIntro(plan: 'year' | 'month' | 'familyYear'): string | null {
  if (!introRuns()) return null
  if (PURCHASES_AVAILABLE) return introPrices.value[plan] ?? null
  return plan === 'year' ? plusOffer.introPrice : plan === 'month' ? plusOffer.introMonthPrice : plusOffer.familyIntroPrice
}

const iapApi = () => import('@choochmeque/tauri-plugin-iap-api')

// ── pure helpers (tested) ──────────────────────────────────────────────────────────────────

/** The offer of an Android subscription with this base plan whose first phase is the cheapest (an offer for new customers beats the plain plan). */
export function pickOffer(offers: SubscriptionOffer[] | undefined, basePlanId: string): SubscriptionOffer | undefined {
  const own = (offers ?? []).filter((o) => o.basePlanId === basePlanId)
  const first = (o: SubscriptionOffer) => o.pricingPhases[0]?.priceAmountMicros ?? Number.MAX_SAFE_INTEGER
  return own.sort((a, b) => first(a) - first(b))[0]
}

/** The regular price of an offer: its last phase (the first ones can be a start offer). */
export function regularPrice(offer: SubscriptionOffer | undefined): string | undefined {
  const phases = offer?.pricingPhases ?? []
  return phases[phases.length - 1]?.formattedPrice
}

/** The start price of an Android offer: its first phase when that is cheaper than the regular last one. */
export function startPrice(offer: SubscriptionOffer | undefined): string | undefined {
  const phases = offer?.pricingPhases ?? []
  const first = phases[0]
  const last = phases[phases.length - 1]
  return first && last && first.priceAmountMicros < last.priceAmountMicros ? first.formattedPrice : undefined
}

/** The end of the paid period from the signed receipt of Apple (`expiresDate` in its payload); `undefined` when there is none or it cannot be read. */
export function expiryFromJws(jws: string | undefined): number | undefined {
  try {
    const part = jws?.split('.')[1]
    if (!part) return undefined
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))
    const value = (JSON.parse(json) as { expiresDate?: unknown }).expiresDate
    return typeof value === 'number' && value > 0 ? value : undefined
  } catch {
    return undefined
  }
}

type PurchaseLike = Pick<Purchase, 'productId' | 'purchaseState'> & Partial<Pick<Purchase, 'isAutoRenewing' | 'jwsRepresentation'>>

/** What a list of active purchases of the store says: is Plus on (and how: plan, renewal, end), and which single books are owned (ids of their products). */
export function ownedFrom(subs: PurchaseLike[], books: Pick<Purchase, 'productId' | 'purchaseState'>[]) {
  const plusIds: string[] = [PLUS_PRODUCTS.ios.year, PLUS_PRODUCTS.ios.month, PLUS_PRODUCTS.ios.familyYear, PLUS_PRODUCTS.ios.familyMonth, PLUS_PRODUCTS.android.subscription]
  // PurchaseState.PURCHASED is 0 (not pending, not cancelled)
  const live = (p: Pick<Purchase, 'purchaseState'>) => p.purchaseState === 0
  const plusSubs = subs.filter((p) => live(p) && plusIds.includes(p.productId))
  // when there are several (a change of plan), the one that runs longest counts
  const best = [...plusSubs].sort((a, b) => (expiryFromJws(b.jwsRepresentation) ?? 0) - (expiryFromJws(a.jwsRepresentation) ?? 0))[0]
  const plan = best ? (Object.keys(PLUS_PRODUCTS.ios) as PlusPlan[]).find((k) => PLUS_PRODUCTS.ios[k] === best.productId) : undefined
  const info: PlusInfo | null = best ? { plan, renews: best.isAutoRenewing !== false, until: expiryFromJws(best.jwsRepresentation) } : null
  return {
    plus: plusSubs.length > 0,
    info,
    books: [...new Set(books.filter((p) => live(p) && isBookProduct(p.productId)).map((p) => p.productId))]
  }
}

// ── what was seen last, kept on the device ───────────────────────────────────────────────

interface Cache {
  plus: boolean
  books: string[]
  at: number
  info?: PlusInfo | null
}

function readCache(now = Date.now()): Cache | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Cache | null
    if (!c || typeof c.at !== 'number') return null
    const plus = !!c.plus && now - c.at <= OFFLINE_DAYS * 86_400_000
    return { plus, books: Array.isArray(c.books) ? c.books.filter((b) => typeof b === 'string') : [], at: c.at, info: plus ? (c.info ?? null) : null }
  } catch {
    return null
  }
}

/** `at` is the moment Plus was last seen in the store. */
function writeCache(plus: boolean, books: string[], info: PlusInfo | null, at = Date.now()) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ plus, books, at, info } satisfies Cache))
  } catch {
    // no storage: only until the app is closed
  }
}

function apply(plus: boolean, books: string[], info: PlusInfo | null) {
  setSubscribed(plus)
  setPlusInfo(plus ? info : null)
  setOwnedBooks(books)
}

// ── asking the store ────────────────────────────────────────────────────────────────────

/** The products of this list the store can name right now: it was really reached (without a connection it names none). */
async function namedByStore(ids: string[], type: 'subs' | 'inapp'): Promise<string[]> {
  if (!ids.length) return []
  try {
    const { getProducts } = await iapApi()
    return ((await getProducts(ids, type)).products ?? []).map((p) => p.productId)
  } catch {
    return []
  }
}

let appliedCache = false

async function askStore() {
  const { restorePurchases, acknowledgePurchase } = await iapApi()
  const [subs, books] = (await Promise.all([restorePurchases('subs'), restorePurchases('inapp')])).map((r) => r.purchases ?? []) as [Purchase[], Purchase[]]
  // Google gives the money back after three days for a purchase nobody has acknowledged: one that was approved later (by the parents, or paid in cash), or
  // whose acknowledgement did not get through right after the payment. Tried again with every question until it works.
  if (!isIOS) {
    for (const p of [...subs, ...books]) {
      if (p.purchaseState !== 0 || p.isAcknowledged !== false || !p.purchaseToken) continue
      try {
        await acknowledgePurchase(p.purchaseToken)
      } catch (error) {
        console.warn('[purchases] acknowledge failed, tried again next time', error)
      }
    }
  }
  return ownedFrom(subs, books)
}

/**
 * Which of these products, owned before and missing in the answer now, are really gone (a refund)? Without a connection the iPhone does not fail but answers with
 * a list that lacks what it could not look up. So a product is only gone when the store can name it (it was reached) and, on the iPhone, its own question about
 * this one product, which needs no looking up, says so too. In doubt what was paid for stays.
 */
async function reallyGone(ids: string[], type: 'subs' | 'inapp'): Promise<{ gone: string[]; reached: boolean }> {
  if (!ids.length) return { gone: [], reached: true }
  const named = await namedByStore(ids, type)
  if (!isIOS) return { gone: named, reached: named.length > 0 }
  const { getProductStatus } = await iapApi()
  const gone: string[] = []
  for (const id of named) {
    try {
      if ((await getProductStatus(id, type)).isOwned === false) gone.push(id)
    } catch {
      // no answer: it stays
    }
  }
  return { gone, reached: named.length > 0 }
}

/**
 * iPhone: Plus was there before and is missing in the answer now. One plan is enough to have it, so it has only ended when the store was reached and says of every
 * plan that it is not owned.
 */
async function plusEnded(): Promise<boolean> {
  const plans = Object.values(PLUS_PRODUCTS.ios)
  if (!(await namedByStore(plans, 'subs')).length) return false
  const { getProductStatus } = await iapApi()
  try {
    const answers = await Promise.all(plans.map((id) => getProductStatus(id, 'subs')))
    return answers.every((a) => a.isOwned === false)
  } catch {
    return false
  }
}

/** The number of the newest refresh, and of the one whose answer was used last: an answer that is older than that is worth nothing any more. */
let newest = 0
let used = 0

/**
 * Reads what the store says the person owns. A store that cannot be reached (no connection) leaves what was seen last: the books for
 * good, Plus for `OFFLINE_DAYS` days. `sure`: asked by the person, so an empty answer of the iPhone is checked (was the store there at all?).
 * Returns whether the store answered.
 */
export async function refreshOwned(sure = false): Promise<boolean> {
  if (!PURCHASES_AVAILABLE) return false
  const me = ++newest
  // at the start of the app: what was bought is open at once, not only when the store has answered
  if (!appliedCache) {
    const seen = readCache()
    if (seen) apply(seen.plus, seen.books, seen.info ?? null)
    appliedCache = true
  }
  try {
    const owned = await askStore()
    const before = readCache()
    const missing = (before?.books ?? []).filter((b) => !owned.books.includes(b))
    const books = await reallyGone(missing, 'inapp')
    // (Android says it when the store cannot be reached, so its answer about Plus counts at once)
    const keepsPlus = isIOS && !owned.plus && !!before?.plus && !(await plusEnded())
    // Android says it when it cannot be reached; an iPhone was reached when it knows of anything
    let reached = !isIOS || owned.plus || owned.books.length > 0 || (missing.length > 0 && books.reached)
    if (!reached && sure) reached = (await namedByStore(digitalProducts(), 'inapp')).length > 0
    if (me < used) return reached
    used = me
    const all = [...owned.books, ...missing.filter((b) => !books.gone.includes(b))]
    if (keepsPlus && before) {
      apply(true, all, before.info ?? null)
      writeCache(true, all, before.info ?? null, before.at)
    } else {
      apply(owned.plus, all, owned.info)
      writeCache(owned.plus, all, owned.info)
    }
    if (reached) lastAsked = Date.now()
    return reached
  } catch (error) {
    console.warn('[purchases] the store could not be asked', error)
    const cached = readCache()
    if (cached) apply(cached.plus, cached.books, cached.info ?? null)
    return false
  }
}

/** Products the store certainly sells: when it cannot name even one of them, it was not reached. */
const digitalProducts = () => storeBooks.filter((b) => b.digital).map((b) => bookProductId(b.id))

/** What has just been paid is kept at once, whatever the store answers next (the connection may break off right after the payment). */
function keepBought(productId: string) {
  // answers to questions from before the payment do not know of it
  used = ++newest
  const cached = readCache()
  const plus = !!cached?.plus || !isBookProduct(productId)
  const books = isBookProduct(productId) ? [...new Set([...(cached?.books ?? []), productId])] : (cached?.books ?? [])
  apply(plus, books, cached?.info ?? null)
  writeCache(plus, books, cached?.info ?? null, isBookProduct(productId) ? cached?.at : Date.now())
}

let lastAsked = 0
/** How long the answer of the store is trusted when the app comes back to the front (so that the end of a subscription shows soon, without asking at every glance). */
export const RESUME_ASK_MS = 5 * 60_000

/**
 * The app was in the background and is in front again: the store is asked once more (at most every few minutes), so that a subscription
 * that has run out turns the app back into the free version, and a new one shows at once.
 */
export function refreshOnResume(now = Date.now()): Promise<boolean> {
  if (!PURCHASES_AVAILABLE || now - lastAsked < RESUME_ASK_MS) return Promise.resolve(false)
  return refreshOwned()
}

let lookup: Promise<void> | null = null

/** Asks the store for the prices of the plans when the offer is opened (Anton 7.12.2026: not again and again, prices hardly ever change). Repeats until the store has answered. */
export function loadPlusProducts(): Promise<void> {
  if (!PURCHASES_AVAILABLE || prices.value.year) return Promise.resolve()
  if (lookup) return lookup
  lookup = (async () => {
    try {
      const { getProducts } = await iapApi()
      if (isIOS) {
        const { products } = await getProducts(Object.values(PLUS_PRODUCTS.ios), 'subs')
        const label = (p?: Product) => p?.formattedPrice
        for (const plan of ['year', 'month', 'familyYear', 'familyMonth'] as const) {
          const price = label(products.find((p) => p.productId === PLUS_PRODUCTS.ios[plan]))
          if (price) prices.value = { ...prices.value, [plan]: price }
        }
        const offers = await iosIntroOffers([PLUS_PRODUCTS.ios.year, PLUS_PRODUCTS.ios.month, PLUS_PRODUCTS.ios.familyYear])
        for (const plan of ['year', 'month', 'familyYear'] as const) {
          const start = offers[PLUS_PRODUCTS.ios[plan]]
          if (start) introPrices.value = { ...introPrices.value, [plan]: start }
        }
      } else {
        const { products } = await getProducts([PLUS_PRODUCTS.android.subscription], 'subs')
        const offers = products[0]?.subscriptionOfferDetails
        const plans = [
          ['year', PLUS_PRODUCTS.android.yearPlan],
          ['month', PLUS_PRODUCTS.android.monthPlan],
          ['familyYear', PLUS_PRODUCTS.android.familyYearPlan],
          ['familyMonth', PLUS_PRODUCTS.android.familyMonthPlan]
        ] as const
        for (const [plan, basePlan] of plans) {
          const offer = pickOffer(offers, basePlan)
          if (!offer) continue
          offerTokens[plan] = offer.offerToken
          const price = regularPrice(offer)
          if (price) prices.value = { ...prices.value, [plan]: price }
          const start = startPrice(offer)
          if (start) introPrices.value = { ...introPrices.value, [plan]: start }
        }
      }
      if (!prices.value.year) console.warn('[purchases] the store returned no Plus product')
    } catch (error) {
      console.warn('[purchases] product lookup failed', error)
    } finally {
      lookup = null
    }
  })()
  return lookup
}

/** The price of one coloring book in the money of the store (empty until the store has answered). */
export async function loadBookPrice(bookId: string): Promise<void> {
  const id = bookProductId(bookId)
  if (!PURCHASES_AVAILABLE || prices.value[id]) return
  try {
    const { getProducts } = await iapApi()
    const price = (await getProducts([id], 'inapp')).products[0]?.formattedPrice
    if (price) prices.value = { ...prices.value, [id]: price }
  } catch (error) {
    console.warn('[purchases] book price lookup failed', error)
  }
}

/** The plugin rejects for every outcome but a completed purchase, with the store's answer as the message. */
export function statusForRejection(error: unknown): PurchaseStatus {
  const message = String((error as { message?: string })?.message ?? error)
  if (/cancel/i.test(message)) return 'idle'
  if (/pending/i.test(message)) return 'pending'
  if (/not found|unavailable|no products/i.test(message)) return 'unavailable'
  return 'failed'
}

/** How often a running purchase on Android is looked after. */
const PENDING_LOOK_MS = 2500

/** On Android the plugin never answers when a purchase still waits for approval (parents, cash): the list of the store shows it. */
async function pendingOnAndroid(
  productId: string,
  type: 'subs' | 'inapp',
  paid: Promise<unknown>,
  restorePurchases: (type: 'subs' | 'inapp') => Promise<{ purchases: Purchase[] }>
): Promise<Pick<Purchase, 'purchaseState' | 'purchaseToken'>> {
  let over = false
  const end = () => (over = true)
  paid.then(end, end)
  while (!over) {
    await new Promise((r) => setTimeout(r, PENDING_LOOK_MS))
    if (over) break
    const waiting = await restorePurchases(type).then((r) => (r.purchases ?? []).find((p) => p.productId === productId && p.purchaseState === 2)).catch(() => undefined)
    if (waiting) return waiting
  }
  return new Promise(() => undefined)
}

async function buy(productId: string, type: 'subs' | 'inapp', offerToken?: string, asked = false): Promise<void> {
  if (status.value === 'purchasing') return
  if (!PURCHASES_AVAILABLE) {
    status.value = 'unavailable'
    return
  }
  if (!asked && !(await requireParent())) return
  status.value = 'purchasing'
  try {
    const { purchase, acknowledgePurchase, restorePurchases, PurchaseState } = await iapApi()
    const paid = purchase(productId, type, offerToken ? { offerToken } : undefined)
    const result = await (isIOS ? paid : Promise.race([paid, pendingOnAndroid(productId, type, paid, restorePurchases)]))
    if (result?.purchaseState === PurchaseState.PENDING) {
      // approved later: asked again as soon as the app is in front the next time
      lastAsked = 0
      status.value = 'pending'
      return
    }
    if (result?.purchaseState !== PurchaseState.PURCHASED) {
      status.value = 'idle'
      return
    }
    keepBought(productId)
    // Google refunds a purchase that is not acknowledged within three days (a no-op on iOS)
    try {
      if (result.purchaseToken) await acknowledgePurchase(result.purchaseToken)
    } catch (error) {
      console.warn('[purchases] acknowledge failed', error)
    }
    await refreshOwned()
    // who has subscribed once gets no start price any more
    if (type === 'subs') introPrices.value = {}
    status.value = 'done'
  } catch (error) {
    console.warn('[purchases] purchase did not complete', error)
    status.value = statusForRejection(error)
    // (the iPhone says "waits for approval" this way)
    if (status.value === 'pending') lastAsked = 0
  }
}

/** Buys Lamby Plus: for a year or for a month, for one person or for the family. */
export async function buyPlus(plan: PlusPlan): Promise<void> {
  if (!prices.value[plan]) await loadPlusProducts()
  if (isIOS) return buy(PLUS_PRODUCTS.ios[plan], 'subs')
  const token = offerTokens[plan]
  if (!token) {
    status.value = 'unavailable'
    return
  }
  return buy(PLUS_PRODUCTS.android.subscription, 'subs', token)
}

/**
 * Buys one coloring book or one digital picture book for good. The test build (no store) pretends: after the parental gate the book counts as
 * bought on this device (`setTestBook`), so the way from the buy button to the reader can be tried. `asked`: the page has asked the parental gate already.
 */
export async function buyBook(bookId: string, asked = false): Promise<void> {
  if (!PURCHASES_AVAILABLE && PLUS_TEST) {
    if (status.value === 'purchasing' || (!asked && !(await requireParent()))) return
    setTestBook(bookId, true)
    status.value = 'done'
    return
  }
  return buy(bookProductId(bookId), 'inapp', undefined, asked)
}

/** The button "Käufe wiederherstellen" (Apple asks for it): asks the store again and says what it found. */
export async function restoreAll(): Promise<void> {
  if (status.value === 'purchasing') return
  if (!PURCHASES_AVAILABLE) {
    status.value = 'unavailable'
    return
  }
  status.value = 'purchasing'
  const answered = await refreshOwned(true)
  if (!answered) {
    status.value = 'failed'
    return
  }
  const cached = readCache()
  status.value = cached && (cached.plus || cached.books.length) ? 'restored' : 'nothing'
}

export function resetPurchaseStatus(): void {
  if (status.value !== 'purchasing') status.value = 'idle'
}

export default function usePurchases() {
  return {
    status,
    prices,
    available: PURCHASES_AVAILABLE,
    loadPlusProducts,
    loadBookPrice,
    buyPlus,
    buyBook,
    restoreAll,
    resetPurchaseStatus
  }
}
