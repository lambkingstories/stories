/**
 * The offer of Lamby Plus as the page for parents shows it. Until the purchase is wired up (stage 2) these are only the words on
 * the page; then the price of the store (per country, in the local money) replaces them. The introductory price is a time-limited
 * offer that is switched on in App Store Connect / Play Console (the store charges it, not the app). The page only says so while the
 * offer runs: put the last day of the offer into `introUntil` (the same day as in the stores), and the sentence goes by itself.
 */
/**
 * Is the family plan offered? Off in the Android build for now (Anton, 13.11.2026: only the single plans, monthly and yearly):
 * `VITE_PLUS_FAMILY: "false"` in `android-build.yml` hides it on the Plus page. Everywhere else it is on.
 */
export const PLUS_FAMILY: boolean = import.meta.env.VITE_PLUS_FAMILY !== 'false'

export const plusOffer = {
  /** Price per month and per year, as text. */
  month: '1,99 €',
  year: '19,99 €',
  /** The family plan: up to five people share it (Apple Family Sharing). */
  familyMonth: '9,99 €',
  /** The family plan is offered for a year only (Anton, 9.12.2026: about 35 dollars). */
  familyYear: '34,99 €',
  /** The introductory price of the family plan for the first year, or `null` when there is none (same days as `introUntil`). */
  familyIntroPrice: null as string | null,
  /** A malbook bought once. */
  book: '1,99 €',
  /** The introductory price for the first year (a start offer), or `null` when there is none. */
  introPrice: '9,99 €' as string | null,
  /** The introductory price for the first month. */
  introMonthPrice: '0,99 €' as string | null,
  /**
   * The last day of the introductory offer as "YYYY-MM-DD" (the whole day counts), or `null` while it has no end date. Anton, 9.12.2026: a start offer
   * without a fixed end; the stores end it (in the app only what the store still offers is shown), so the app does not guess a day.
   */
  introUntil: null as string | null
}

/** True while the sentence about the introductory price is shown. */
export function introRuns(now: Date = new Date()): boolean {
  if (!plusOffer.introPrice && !plusOffer.introMonthPrice) return false
  if (!plusOffer.introUntil) return true
  const end = new Date(`${plusOffer.introUntil}T23:59:59`)
  return now.getTime() <= end.getTime()
}
