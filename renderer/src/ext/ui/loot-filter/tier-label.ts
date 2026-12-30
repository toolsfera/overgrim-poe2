import {
  localizedBaseName,
  sampleBaseOfClass,
} from "../../adapters/ee2-data/weapon-class";
import type { CatalogTier } from "../../core/loot-filter/catalog";
import type { NumberRange, RangeKey } from "../../core/loot-filter/tier-rule";
import { gameLocale } from "../game-names";
import { useExtI18n } from "../i18n";
import { filterClasses } from "./filter-classes";

export interface TierLabel {
  /** Um item real da regra, para o rótulo de exemplo. */
  sample: string;
  /** O resto: quantos itens mais e em que condição. */
  text: string;
}

/** Fim da campanha: daí em diante as áreas são mapas. */
const CAMPAIGN_END = 64;
const CLASSES_SHOWN = 2;
const ITEMS_SHOWN = 2;
const RANGE_ORDER: RangeKey[] = [
  "waystone",
  "gemLevel",
  "stack",
  "quality",
  "sockets",
  "itemLevel",
  "unidentified",
];

/** Escreve uma regra do filtro no idioma da interface, no lugar do código dela ("wisdomstart"). */
export function useTierLabel(): (
  tier: CatalogTier,
  /** Base procurada: ela é o exemplo, no lugar da primeira. */
  wanted?: string,
) => TierLabel {
  const { t } = useExtI18n();
  const say = (key: string, params: Record<string, unknown> = {}) =>
    t(`loot_filter_tabs.rule.${key}`, params, Number(params.n ?? 1));
  const className = (name: string) =>
    (gameLocale() === "pt" ? filterClasses[name] : undefined) ?? name;

  function rangeText({ min, max }: NumberRange): string {
    if (min !== undefined && min === max) {
      return String(min);
    }

    if (min === undefined) {
      return say("up_to", { max });
    }

    return max === undefined ? `${min}+` : say("between", { min, max });
  }

  function areaText({ min, max }: NumberRange): string {
    if (min === undefined && max === CAMPAIGN_END) {
      return say("campaign");
    }

    if (min === CAMPAIGN_END + 1 && max === undefined) {
      return say("endgame");
    }

    return say("area", { range: rangeText({ min, max }) });
  }

  function classesText(classes: string[]): string {
    if (
      ["Amulets", "Body Armours", "Bows"].every((text) =>
        classes.includes(text),
      )
    ) {
      return say("any_gear");
    }

    const shown = classes.slice(0, CLASSES_SHOWN).map(className).join(", ");
    const more = classes.length - CLASSES_SHOWN;
    return more > 0 ? say("more_classes", { shown, n: more }) : shown;
  }

  /** Os outros itens da mesma regra: marcar ou desmarcar vale para todos. */
  function otherItems(bases: string[]): string {
    const shown = bases.slice(0, ITEMS_SHOWN).map(localizedBaseName).join(", ");
    const more = bases.length - ITEMS_SHOWN;
    return more > 0
      ? say("more_items", { shown, n: more })
      : say("also", { shown });
  }

  return ({ rule, tier }, wanted) => {
    const { bases, classes, rarities, ranges, flags } = rule;
    const sampleBase =
      wanted ??
      bases[0] ??
      classes.map(sampleBaseOfClass).find(Boolean) ??
      (classes.length ? undefined : sampleBaseOfClass("Body Armours"));
    const parts = [
      bases.length > 1
        ? otherItems(bases.filter((base) => base !== sampleBase))
        : bases.length
          ? ""
          : classes.length
            ? classesText(classes)
            : say("any_item"),
      rarities.map((rarity) => say(`rarity.${rarity}`)).join(say("or")),
      ...RANGE_ORDER.map((key) => {
        const range = ranges[key];
        // "Qualidade 0" e "sem encaixe" só separam da regra ao lado, que diz o que tem.
        return range && range.max !== 0
          ? say(key, { range: rangeText(range) })
          : "";
      }),
      ...flags
        .filter((flag) => flag !== "decorator")
        .map((flag) => say(`flag.${flag}`)),
      ranges.area ? areaText(ranges.area) : "",
      flags.includes("decorator") ? say("flag.decorator") : "",
    ].filter(Boolean);
    return {
      sample: sampleBase
        ? localizedBaseName(sampleBase)
        : (classes[0] && className(classes[0])) || tier,
      text: parts.join(", ") || say("always"),
    };
  };
}
