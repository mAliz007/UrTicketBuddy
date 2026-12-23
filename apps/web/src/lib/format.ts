/**
 * Combine class names safely, filtering out falsy values.
 */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Format integer minor units (e.g. cents) for display.
 * Money is always stored and passed as integer minor units everywhere else.
 */
export function formatMoney(
  amountMinor: number,
  currency = "PKR",
  locale = "en-US",
): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.trunc(amountMinor) : 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeMinor / 100);
}

/**
 * Format integer minor units (e.g. cents) as a plain decimal input string ("8000.00")
 * using exact integer math with zero floating-point precision drift.
 */
export function minorToMajorInput(amountMinor: number): string {
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
    return "0.00";
  }
  const wholeMinor = Math.trunc(amountMinor);
  const major = Math.floor(wholeMinor / 100);
  const cents = wholeMinor % 100;
  return `${major}.${String(cents).padStart(2, "0")}`;
}

/**
 * Parse a user-entered major currency string (e.g. "8000" or "8000.50" or "110.01")
 * into exact integer minor units (e.g. 800000, 800050, 11001) without IEEE-754 float drift.
 * Returns null if empty, negative, or has more than 2 decimal places.
 */
export function parseMajorToMinor(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{0,2})?$/.test(trimmed)) {
    return null;
  }
  const [wholePart, fracPart = ""] = trimmed.split(".");
  const paddedFrac = `${fracPart}00`.slice(0, 2);
  const minor = Number(wholePart) * 100 + Number(paddedFrac);
  return Number.isSafeInteger(minor) ? minor : null;
}

/**
 * Format a UTC ISO timestamp or Date in the user's local timezone.
 */
export function formatLocalDateTime(
  utcInput: string | Date,
  locale = "en-US",
): string {
  const date = typeof utcInput === "string" ? new Date(utcInput) : utcInput;
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
