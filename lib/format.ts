/**
 * Persian number & currency formatting for the کیف و کفش تبریز storefront.
 * UI code should always go through these helpers so digits stay consistent.
 */

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** Converts every Latin digit in a string/number to its Persian counterpart. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/**
 * Formats a finite number with Latin thousands separators, then converts the
 * digits to Persian: 3450000 -> "۳,۴۵۰,۰۰۰".
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "—";
  }

  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const grouped = Math.abs(rounded).toLocaleString("en-US");

  return toPersianDigits(`${sign}${grouped}`);
}

/** Formats a Toman amount: 3450000 -> "۳,۴۵۰,۰۰۰ تومان". */
export function formatIrt(value: number): string {
  return `${formatNumber(value)} تومان`;
}

/** Formats a discount percentage for badges: 0.14 -> "۱۴٪". */
export function formatPercent(ratio: number): string {
  if (!Number.isFinite(ratio)) {
    return "—";
  }

  return `${toPersianDigits(Math.round(ratio * 100))}٪`;
}
