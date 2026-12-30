import type { BaseItem, BaseStat } from "../../../core/reference/bases";
import { intlLocale, useExtI18n } from "../../i18n";

/** Os números de uma base escritos no idioma da tela. */
export function useBaseFormat() {
  const { t, locale } = useExtI18n();

  const number = (value: number, digits = 2) =>
    new Intl.NumberFormat(intlLocale(locale.value), {
      maximumFractionDigits: digits,
    }).format(value);

  function format(stat: BaseStat, base: BaseItem): string {
    const value = base.stats[stat];

    if (value === undefined) {
      return "–";
    }

    switch (stat) {
      case "block":
      case "crit":
        return `${number(value)}%`;
      case "movement":
        return value ? `−${number(value)}%` : "0%";
      case "duration":
      case "reload":
        return `${number(value)} s`;
      case "charges":
        return base.chargesUsed !== null
          ? `${base.chargesUsed}/${value}`
          : `${value}`;
      default:
        return number(value, stat === "aps" ? 2 : 1);
    }
  }

  function requirements(base: BaseItem): string {
    const parts = (["str", "dex", "int"] as const)
      .filter((attr) => base[attr] > 0)
      .map((attr) => `${base[attr]} ${t(`reference.bases.attr.${attr}`)}`);
    return parts.length ? parts.join(", ") : "–";
  }

  return { number, format, requirements };
}

export type BaseFormat = ReturnType<typeof useBaseFormat>;
