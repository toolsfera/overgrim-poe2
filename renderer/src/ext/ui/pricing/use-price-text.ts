import { usePoeninja } from "../../adapters/ee2/prices";
import { useExtI18n } from "../i18n";
import { formatUniquePrice } from "../uniques/format";

/** Um valor em divines, escrito na moeda que se usa para ele: "3 div", "12 ex". */
export function usePriceText(): (divines: number) => string {
  const { t, locale } = useExtI18n();
  const ninja = usePoeninja();
  return (divines) => {
    const rate = ninja.xchgRate.value;
    const rates: Record<string, number> =
      rate && ninja.xchgRateCurrency.value?.id !== "chaos"
        ? { exalted: rate }
        : {};
    return formatUniquePrice(divines, rates, t, locale.value);
  };
}
