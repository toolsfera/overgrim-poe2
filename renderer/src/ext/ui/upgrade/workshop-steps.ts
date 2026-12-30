import { shallowRef } from "vue";
import {
  itemIcon,
  localItemName,
  tierModText,
} from "../../adapters/ee2-data/crafting-text";
import { loadOmenTranslations } from "../../adapters/ext-data/load-crafting-data";
import type { FitReason } from "../../core/build-checker/build-fit";
import type { CraftOptionId } from "../../core/crafting/craft-options";
import type { Advice } from "../../core/crafting/item-diagnosis";
import {
  omenEffect,
  type Omen,
  type OmenTranslations,
} from "../../core/crafting/omens";
import { useExtI18n } from "../i18n";

const omenTranslations = shallowRef<OmenTranslations>({});
let omenTranslationsLoaded = false;

function ensureOmenTranslations() {
  if (omenTranslationsLoaded) {
    return;
  }

  omenTranslationsLoaded = true;
  loadOmenTranslations()
    .then((result) => {
      if (result.isOk()) {
        omenTranslations.value = result.value;
      }
    })
    .catch(() => undefined);
}

/**
 * Texto, ícone e chips de cada passo do diagnóstico de crafting. A Oficina mostra o
 * plano inteiro; o Ctrl+E mostra só o próximo passo.
 */

/** Moedas citadas nos conselhos, pelo nome em inglês dos dados do jogo. */
export const CURRENCY = {
  transmute: "Orb of Transmutation",
  regal: "Regal Orb",
  exalted: "Exalted Orb",
  fracture: "Fracturing Orb",
  annul: "Orb of Annulment",
  vaal: "Vaal Orb",
  socket: "Artificer's Orb",
  armour: "Armourer's Scrap",
  martial: "Blacksmith's Whetstone",
  caster: "Arcanist's Etcher",
} as const;

/** Item que dá o ícone (e o nome, nas moedas) de cada método. */
export const OPTION_ITEM: Record<CraftOptionId, string> = {
  transmute: CURRENCY.transmute,
  augment: "Orb of Augmentation",
  regal: CURRENCY.regal,
  alchemy: "Orb of Alchemy",
  chaos: "Chaos Orb",
  exalted: CURRENCY.exalted,
  annul: CURRENCY.annul,
  divine: "Divine Orb",
  fracture: CURRENCY.fracture,
  essence: "Essence of the Body",
  desecrate: "Gnawed Jawbone",
  quality: CURRENCY.armour,
  socket: CURRENCY.socket,
  vaal: CURRENCY.vaal,
  temple: "Architect's Orb",
};

export interface StepChip {
  name: string;
  /** Nome em inglês, para comprar. */
  ref: string;
  icon?: string;
  detail?: string;
  covers?: string;
}
export interface WorkshopStep {
  key: string;
  text: string;
  /** Itens citados no passo (ex.: mods a remover), um por linha. */
  list: string[];
  picks: StepChip[];
  omens: StepChip[];
  /** Ação de crafting que o jogador faz (dá para marcar e anotar o custo). */
  trackable: boolean;
  /** Etapa que ainda não chegou: aparece apagada, só para mostrar o caminho. */
  later: boolean;
  /** Ícone da moeda do passo, para ler o plano de relance. */
  icon?: string;
  /** Moeda rara do passo, em inglês, para comprar daqui. */
  buy?: string;
  /** Exaltado: o que pode entrar em cada lado livre e o que disso ajuda. */
  pools: { side: string; summary: string; useful: string[] }[];
}

/** Item do jogo usado em cada passo, em inglês: dá o ícone e a compra. */
export function stepItem(advice: Advice): string | undefined {
  switch (advice.kind) {
    case "make-magic":
      return CURRENCY.transmute;
    case "essence":
      return advice.essences[0]?.essence.name ?? OPTION_ITEM.essence;
    case "regal":
      return CURRENCY.regal;
    case "fracture":
      return CURRENCY.fracture;
    case "exalt":
      return CURRENCY.exalted;
    case "desecrate":
      return OPTION_ITEM.desecrate;
    case "annul":
      return CURRENCY.annul;
    case "quality":
      return CURRENCY[advice.currency];
    case "socket":
      return CURRENCY.socket;
    case "vaal":
    case "unique":
      return CURRENCY.vaal;
    default:
      return undefined;
  }
}

/** Moedas que caem aos montes: um carrinho nelas só ocuparia lugar. */
const COMMON = new Set<string>([
  CURRENCY.transmute,
  CURRENCY.regal,
  CURRENCY.exalted,
  CURRENCY.armour,
  CURRENCY.martial,
]);

export function useWorkshopSteps() {
  const { t, locale } = useExtI18n();
  ensureOmenTranslations();
  const currencyName = (id: keyof typeof CURRENCY) =>
    localItemName(CURRENCY[id]);

  function reasonText(reason: FitReason): string {
    switch (reason.kind) {
      case "res":
        return t("upgrade.workshop.reasons.res", [
          t(`upgrade.references.${reason.element}`),
          reason.missing,
        ]);
      case "chaos":
        return t("upgrade.workshop.reasons.chaos", [
          reason.value,
          reason.target,
        ]);
      case "pool":
        return t("upgrade.workshop.reasons.pool", [
          reason.pool,
          reason.expected,
        ]);
      case "spirit":
        return t("upgrade.workshop.reasons.spirit", [reason.missing]);
      case "gem-level":
        return t("upgrade.workshop.reasons.gem-level", [
          reason.gems.join(", "),
        ]);
      case "priority":
        return t("upgrade.workshop.reasons.priority", [reason.rank]);
    }
  }

  const reasonsText = (reasons: FitReason[]) =>
    reasons.map(reasonText).join("; ");

  const omenChips = (omens: Omen[]): StepChip[] =>
    omens.map((omen) => ({
      name: localItemName(omen.name),
      ref: omen.name,
      icon: itemIcon(omen.name),
      detail: omenEffect(omen, omenTranslations.value, locale.value).text,
    }));
  const side = (value: "prefix" | "suffix" | "any") =>
    t(`upgrade.workshop.side.${value}`);

  function stepOf(advice: Advice, index: number, later = false): WorkshopStep {
    const item = stepItem(advice);
    const base = {
      icon: item && itemIcon(item),
      // A essência se escolhe nos chips; a única só mostra o Vaal de ilustração.
      buy:
        item &&
        !COMMON.has(item) &&
        advice.kind !== "essence" &&
        advice.kind !== "unique"
          ? item
          : undefined,
      pools: [] as WorkshopStep["pools"],
      // As chaves de "agora" guardam o feito/custo salvo: não mudar o formato.
      key: later ? `later-${index}-${advice.kind}` : `${index}-${advice.kind}`,
      list: [],
      picks: [],
      omens: [],
      trackable: !later,
      later,
    };
    const entry = (key: string, args: unknown[] = []) =>
      t(`upgrade.workshop.advice.${key}`, args);

    switch (advice.kind) {
      case "locked":
        return {
          ...base,
          text: entry(`locked.${advice.reason}`),
          trackable: false,
        };
      case "unique":
        return {
          ...base,
          text: entry("unique", [currencyName("vaal")]),
          trackable: false,
        };
      case "make-magic":
        return {
          ...base,
          text: entry("make-magic", [currencyName("transmute")]),
        };
      case "essence":
        return {
          ...base,
          text: entry(advice.perfect ? "essence-perfect" : "essence"),
          picks: advice.essences.map((pick) => ({
            name: localItemName(pick.essence.name),
            ref: pick.essence.name,
            icon: itemIcon(pick.essence.name),
            detail: pick.effect,
            covers: t("upgrade.workshop.covers", [
              pick.covers.map(reasonText).join(", "),
            ]),
          })),
          omens: omenChips(advice.omens),
        };
      case "regal":
        return { ...base, text: entry("regal", [currencyName("regal")]) };
      case "fracture":
        return {
          ...base,
          text: advice.odds
            ? entry("fracture-odds", [
                currencyName("fracture"),
                advice.odds.useful,
                advice.odds.total,
              ])
            : advice.mod
              ? entry("fracture", [currencyName("fracture"), advice.mod])
              : entry("fracture-later", [currencyName("fracture")]),
        };
      case "exalt":
        return {
          ...base,
          text: advice.refill
            ? entry("exalt-refill", [currencyName("exalted")])
            : advice.steered
              ? entry("exalt-steer", [
                  currencyName("exalted"),
                  side(advice.side),
                ])
              : entry("exalt", [currencyName("exalted"), side(advice.side)]),
          pools: (advice.pools ?? []).map((pool) => ({
            side: pool.side,
            summary: pool.useful.length
              ? entry("pool", [side(pool.side), pool.useful.length, pool.total])
              : entry("pool-none", [side(pool.side), pool.total]),
            useful: pool.useful.map((mod) => tierModText(mod.text).text),
          })),
          omens: omenChips(advice.omens),
        };
      case "desecrate":
        return {
          ...base,
          text: advice.refill
            ? entry("desecrate-refill")
            : advice.instead
              ? entry("desecrate-instead", [currencyName("exalted")])
              : entry("desecrate", [side(advice.side)]),
          omens: omenChips(advice.omens),
        };
      case "annul":
        return {
          ...base,
          text: entry(advice.mods.length ? "annul" : "annul-later", [
            currencyName("annul"),
          ]),
          list: advice.mods,
          omens: omenChips(advice.omens),
        };
      case "quality":
        return {
          ...base,
          text: entry("quality", [
            currencyName(advice.currency),
            advice.quality,
          ]),
        };
      case "socket":
        return {
          ...base,
          text: entry("socket", [
            currencyName("socket"),
            advice.current,
            advice.max,
          ]),
        };
      case "done":
        return { ...base, text: entry("done"), trackable: false };
      case "vaal":
        return {
          ...base,
          text: entry("vaal", [currencyName("vaal")]),
          omens: omenChips(advice.omens),
        };
    }
  }

  /** Mod dos dados do jogo (inglês, com faixas) no idioma do jogador. */
  const modText = (text: string) => tierModText(text).text;

  return { reasonText, reasonsText, stepOf, currencyName, modText };
}
