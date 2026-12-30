import { displayPrice } from "../../core/uniques/ranking";
import { formatNumber } from "../i18n";

type T = (key: string, ...args: unknown[]) => string;

/** "12,5 div" a partir de 1 divine, "62 ex" abaixo disso. */
export function formatUniquePrice(
  divine: number,
  rates: Record<string, number>,
  t: T,
  locale: string,
): string {
  const { amount, currency } = displayPrice(divine, rates);
  // Abaixo de 10 exaltados a casa decimal faz diferença; o mínimo mostrado é 0,1.
  const rounded =
    currency !== "exalted"
      ? amount
      : amount < 10
        ? Math.max(0.1, Math.round(amount * 10) / 10)
        : Math.round(amount);
  return t(`uniques.price_${currency}`, [formatNumber(rounded, locale)]);
}

/** "+12%" / "−8%", com o sinal de menos tipográfico. */
export function formatChange(change: number, locale: string): string {
  const value = formatNumber(Math.abs(Math.round(change)), locale);

  if (Math.round(change) === 0) {
    return "0%";
  }

  return `${change > 0 ? "+" : "−"}${value}%`;
}
