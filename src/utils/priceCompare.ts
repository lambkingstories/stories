/**
 * Prices of the stores differ from country to country (Anton set 0,99 a month in many of them): the app shows what the store answers, and a claim like
 * "cheapest" is only made where it is true. The store gives a price as text in the money of the country ("2,99 €", "$29.99", "4.400 CRC").
 */
export function priceNumber(text: string | null | undefined): number | null {
  const raw = (text ?? '').replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '')
  if (!raw) return null
  // a last "." or "," with one or two digits behind it is the decimal sign, every other one only groups the thousands
  const decimal = /[.,](\d{1,2})$/.exec(raw)
  const whole = (decimal ? raw.slice(0, decimal.index) : raw).replace(/[.,]/g, '')
  const n = Number(decimal ? `${whole}.${decimal[1]}` : whole)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Is a year cheaper than twelve months? Unknown prices make no claim. */
export function yearIsCheaper(year: string | null | undefined, month: string | null | undefined): boolean {
  const y = priceNumber(year)
  const m = priceNumber(month)
  return y !== null && m !== null && y < m * 12
}
