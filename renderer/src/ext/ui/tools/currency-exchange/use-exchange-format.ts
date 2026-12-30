import {
  itemIcon,
  localItemName,
} from "../../../adapters/ee2-data/crafting-text";
import { formatNumber, intlLocale, useExtI18n } from "../../i18n";

/** Os ids do câmbio oficial que o app sabe traduzir e desenhar. */
const CURRENCY_NAMES: Record<string, string> = {
  CurrencyAddModToRare: "Exalted Orb",
  CurrencyRerollRare: "Chaos Orb",
  CurrencyModValues: "Divine Orb",
  CurrencyAddModToMagic: "Orb of Augmentation",
  CurrencyUpgradeToMagic: "Orb of Transmutation",
  CurrencyUpgradeMagicToRare: "Regal Orb",
  CurrencyUpgradeToRare: "Orb of Alchemy",
  CurrencyRemoveMod: "Orb of Annulment",
  CurrencyCorrupt: "Vaal Orb",
};

const FLAT = 0.0005;

/** Nomes, ícones, taxas e horas como a tela de câmbio os escreve. */
export function useExchangeFormat() {
  const { locale } = useExtI18n();

  function label(id: string) {
    const name = id.split("/").pop() ?? id;
    return CURRENCY_NAMES[name]
      ? localItemName(CURRENCY_NAMES[name])
      : name.replace(/([a-z])([A-Z])/g, "$1 $2");
  }

  function icon(id: string) {
    const name = CURRENCY_NAMES[id.split("/").pop() ?? id];
    return name ? itemIcon(name) : undefined;
  }

  /** Abaixo de 1 a taxa precisa dos algarismos que contam: 0,00334, e não "0". */
  function rate(value: number) {
    return value > 0 && value < 1
      ? new Intl.NumberFormat(intlLocale(locale.value), {
          maximumSignificantDigits: 3,
        }).format(value)
      : formatNumber(value, locale.value);
  }

  const direction = (value: number) =>
    value > FLAT ? "up" : value < -FLAT ? "down" : "flat";

  function formatChange(value: number) {
    const pct = formatNumber(Math.abs(value) * 100, locale.value);
    return `${{ up: "+", down: "-", flat: "" }[direction(value)]}${pct}%`;
  }

  function time(ms: number) {
    return new Intl.DateTimeFormat(intlLocale(locale.value), {
      timeStyle: "short",
    }).format(ms);
  }

  function date(hour: number) {
    return new Intl.DateTimeFormat(intlLocale(locale.value), {
      dateStyle: "short",
      timeStyle: "short",
    }).format(hour * 1000);
  }

  function shortTime(hour: number) {
    return new Intl.DateTimeFormat(intlLocale(locale.value), {
      timeStyle: "short",
    }).format(hour * 1000);
  }

  return { label, icon, rate, direction, formatChange, time, date, shortTime };
}
