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
  currency = "USD",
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
