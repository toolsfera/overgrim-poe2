import { computed, shallowRef, watch, type Ref } from "vue";
import type { ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { itemIcon } from "../../../adapters/ee2-data/crafting-text";
import { itemSlot } from "../../../adapters/ee2-item/item-slot";
import { itemLines, modLabel } from "../../../adapters/ee2-item/rare-input";
import {
  buildFit,
  LOSS,
  type BuildForFit,
  type FitReason,
} from "../../../core/build-checker/build-fit";
import { modInterest } from "../../../core/build-checker/mod-interest";
import { priorityFor } from "../../../core/build-plan/slot-priorities";
import type { FitLevel } from "../../../core/crafting/item-answer";
import {
  modPoints,
  SOUGHT_AFTER_POINTS,
  type RareEstimateWeights,
  type RareModInput,
} from "../../../core/pricing/rare-estimate";
import { relevantMods } from "../../../core/pricing/relevant-mods";
import type { ModGuide } from "../../build-checker/mod-guide";
import { formatNumber, useExtI18n } from "../../i18n";
import type { ModTierRow, useModTierRows } from "../mod-tier-rows";
import { usePricingMessages } from "../pricing-messages";

const KIND: Partial<Record<ModifierType, string>> = {
  [ModifierType.Implicit]: "implicit",
  [ModifierType.Enchant]: "enchant",
  [ModifierType.Augment]: "rune",
  [ModifierType.AddedAugment]: "rune",
  [ModifierType.Fractured]: "fractured",
  [ModifierType.Desecrated]: "desecrated",
};

const ROLLED = new Set<ModifierType>([
  ModifierType.Explicit,
  ModifierType.Fractured,
  ModifierType.Desecrated,
]);

interface Row {
  key: number;
  label: string;
  refs: string[];
  /** Só mods que rolaram (não runa nem implícito), para o valor de venda. */
  rolled?: RareModInput;
  kind?: string;
  /** O ícone do que deu este mod. */
  source?: string;
  reasons: FitReason[];
  /** Habilidade que a própria base concede: não é um mod que rolou. */
  fromBase: boolean;
  tiers: ModTierRow[];
}

export interface Note {
  /** Uma ou duas palavras, para a coluna. */
  short: string;
  /** A frase inteira, na dica da linha. */
  text: string;
}

export interface ModGroup {
  id: string;
  title: string;
  /** O grupo resumido numa frase só; vazio mostra a lista. */
  line: string;
  rows: Array<Row & { notes: Note[]; fits: boolean; rank?: number }>;
}

export function fitLevel(useful: number, total: number): FitLevel {
  if (useful >= 3 || (useful >= 2 && useful * 2 >= total)) {
    return "good";
  }

  return useful ? "some" : "none";
}

/** Muitas habilidades viram "6 habilidades". */
const GEMS_SHOWN = 2;

/** Os mods da peça, um por linha, agrupados pelo que servem à build ou ao guia. */
export function useQualityMods(input: {
  item: () => ParsedItem;
  compact: () => boolean;
  fitBuild: Readonly<Ref<BuildForFit | null>>;
  modGuide: Readonly<Ref<ModGuide | undefined>>;
  tiersOf: ReturnType<typeof useModTierRows>["rowsFor"];
  isGuideBase: Readonly<Ref<boolean>>;
  marketWeights: Readonly<Ref<RareEstimateWeights | undefined>>;
}) {
  const { t, locale } = useExtI18n();
  const msg = usePricingMessages();
  const num = (value: number) => formatNumber(value, locale.value);
  const { fitBuild, modGuide, isGuideBase, marketWeights } = input;

  /** O que costuma dar cada tipo de mod; o texto do item não diz qual presságio foi usado. */
  function sourceOf(kind: string): string | undefined {
    const item = input.item();

    switch (kind) {
      case "fractured":
        return "Fracturing Orb";
      case "enchant":
        return item.isCorrupted ? "Vaal Orb" : undefined;
      case "rune":
        return "Iron Rune";
      case "implicit":
        return item.info.refName;
      case "desecrated": {
        const slot = itemSlot(item) ?? "";

        if (/^(?:weapon|quiver)/.test(slot)) {
          return "Preserved Jawbone";
        }

        return /^(?:ring|amulet|belt)/.test(slot)
          ? "Preserved Collarbone"
          : "Preserved Rib";
      }
    }
  }

  function guideReasons(label: string, refs: string[]): FitReason[] {
    const wanted = modGuide.value?.priorities ?? [];

    if (LOSS.test(label)) {
      return [];
    }

    return refs.flatMap((ref) => {
      const priority = priorityFor(ref, wanted);
      return priority
        ? [{ kind: "priority", rank: priority.rank, text: priority.text }]
        : [];
    });
  }

  const rows = computed<Row[]>(() => {
    const item = input.item();
    const lines = itemLines(item);
    return item.newMods
      .filter((mod) => mod.info.type !== ModifierType.Pseudo)
      .map((mod, index) => {
        const label = modLabel(mod, lines);
        const refs = mod.stats.map((stat) => stat.stat.ref);
        const kind = KIND[mod.info.type];
        const vaal = kind === "enchant" && item.isCorrupted;
        const reasons = fitBuild.value
          ? (buildFit([{ label, refs }], fitBuild.value)[0]?.reasons ?? [])
          : guideReasons(label, refs);
        return {
          key: index,
          label,
          refs,
          rolled: ROLLED.has(mod.info.type)
            ? { label, tier: mod.info.tier, tags: mod.info.tags }
            : undefined,
          kind: vaal
            ? t("craft_log.corrupted")
            : kind && t(`quality.kind.${kind}`),
          source: kind && itemIcon(sourceOf(kind) ?? ""),
          reasons,
          fromBase: mod.info.type === ModifierType.Skill,
          tiers: input.tiersOf([mod]).filter((row) => row.rank),
        };
      })
      .filter((row) => row.label.trim());
  });

  const guideNote = computed(() => {
    const guide = modGuide.value;

    if (!guide || !rows.value.length) {
      return "";
    }

    if (!guide.priorities.length) {
      return t(`quality.${guide.kind}.no_piece`, { name: guide.name });
    }

    return input.compact()
      ? t(`quality.${guide.kind}.by`, { name: guide.name })
      : "";
  });

  /** Lugar do mod na lista de prioridades do guia (1 = o mais importante). */
  function guideRank(row: Row): number | undefined {
    const ranks = row.reasons.flatMap((reason) =>
      reason.kind === "priority" ? [reason.rank] : [],
    );
    return ranks.length ? Math.min(...ranks) : undefined;
  }

  /** Só mods: a habilidade da base não conta como "mod sem uso". */
  const modRows = computed(() => rows.value.filter((row) => !row.fromBase));

  const why = computed(() => msg.value.why);
  /** Mana, defesa, velocidade...: o próprio mod já diz, e a coluna fica vazia. */
  const whyShort = (kind: string) =>
    (why.value as Record<string, string | undefined>)[kind] ?? "";

  function reasonNote(reason: Exclude<FitReason, { kind: "priority" }>): Note {
    const fill = (text: string, count: number) =>
      text.replace("{n}", num(count));

    switch (reason.kind) {
      case "res":
        return {
          short: fill(why.value.res, reason.missing),
          text: t("quality.reason.res", { missing: reason.missing }),
        };
      case "chaos":
        return {
          short: fill(why.value.res, reason.target - reason.value),
          text: t("quality.reason.chaos", {
            value: reason.value,
            target: reason.target,
          }),
        };
      case "pool":
        return { short: why.value.pool, text: t("quality.reason.pool") };
      case "spirit":
        return {
          short: fill(why.value.spirit, reason.missing),
          text: t("quality.reason.spirit", { missing: reason.missing }),
        };
      case "gem-level":
        return {
          short: fill(
            reason.gems.length === 1 ? why.value.skill : why.value.skills_n,
            reason.gems.length,
          ),
          text:
            reason.gems.length > GEMS_SHOWN
              ? t("quality.reason.gem_level_many", { n: reason.gems.length })
              : t("quality.reason.gem_level", {
                  gems: reason.gems.join(", "),
                }),
        };
    }
  }

  /** Por que um mod fora do guia ainda interessa: ajuda a build ou ajuda a vender. */
  function maybeNotes(row: Row): Note[] {
    const notes: Note[] = [];

    for (const ref of row.refs) {
      const interest = modInterest(row.label, ref, fitBuild.value!);

      if (!interest) {
        continue;
      }

      const gems = interest.kind === "skills" ? interest.gems : [];
      notes.push({
        short: whyShort(interest.kind),
        text: t(`quality.maybe.${interest.kind}`, { gems: gems.join(", ") }),
      });
      break;
    }

    if (
      marketWeights.value &&
      row.rolled &&
      modPoints(row.rolled, marketWeights.value, itemSlot(input.item())) >=
        SOUGHT_AFTER_POINTS
    ) {
      notes.push({ short: why.value.sells, text: t("quality.maybe.sells") });
    }

    return notes;
  }

  const groups = computed(() => {
    const plain = (row: Row) => ({
      ...row,
      notes: [] as Note[],
      fits: false,
      rank: undefined as number | undefined,
    });
    const guide = modGuide.value;

    if (!fitBuild.value && guide?.priorities.length) {
      const wanted = rows.value
        .filter((row) => row.reasons.length)
        .map((row) => ({ ...plain(row), fits: true, rank: guideRank(row) }))
        .sort((left, right) => (left.rank ?? 99) - (right.rank ?? 99));
      return [
        {
          id: "useful",
          title: t(`quality.${guide.kind}.by`, { name: guide.name }),
          rows: wanted,
        },
        {
          id: "useless",
          title: t(`quality.${guide.kind}.others`),
          rows: modRows.value.filter((row) => !row.reasons.length).map(plain),
        },
        // A habilidade que a base concede não é um mod: fica à parte, sem "não serve".
        {
          id: "base",
          title: t("quality.from_base"),
          rows: rows.value.filter((row) => row.fromBase).map(plain),
        },
      ].filter((group) => group.rows.length);
    }

    if (!fitBuild.value) {
      return [{ id: "all", title: "", rows: rows.value.map(plain) }];
    }

    const useful = modRows.value
      .filter((row) => row.reasons.length)
      .map((row) => ({
        ...plain(row),
        fits: true,
        rank: guideRank(row),
        notes: row.reasons.flatMap((reason) =>
          reason.kind === "priority" ? [] : [reasonNote(reason)],
        ),
      }))
      .sort((left, right) => (left.rank ?? 99) - (right.rank ?? 99));
    const base = rows.value
      .filter((row) => row.fromBase)
      .map((row) => ({
        ...plain(row),
        fits: isGuideBase.value,
        notes: (isGuideBase.value
          ? [{ short: why.value.base, text: t("quality.from_guide_base") }]
          : []) as Note[],
      }));
    const others = modRows.value
      .filter((row) => !row.reasons.length)
      .map((row) => ({ ...plain(row), notes: maybeNotes(row) }));
    const maybe = others.filter((row) => row.notes.length);
    const useless = others.filter((row) => !row.notes.length);
    return [
      { id: "useful", title: t("quality.useful"), rows: useful },
      { id: "base", title: t("quality.from_base"), rows: base },
      { id: "maybe", title: t("quality.maybe.title"), rows: maybe },
      { id: "useless", title: t("quality.useless"), rows: useless },
    ].filter((group) => group.rows.length);
  });

  const relevant = computed(() =>
    relevantMods(groups.value, (row) => row.tiers[0]?.grade),
  );
  const showAll = shallowRef(false);
  watch(input.item, () => (showAll.value = false));
  const shownGroups = computed<ModGroup[]>(() =>
    (input.compact() && !showAll.value
      ? relevant.value.groups
      : groups.value
    ).map((group) => ({
      ...group,
      // O que não serve só precisa do nome: a nota do tier está em "Tiers e valores".
      line:
        group.id === "useless" && !input.compact()
          ? group.rows.map((row) => row.label).join("; ")
          : "",
    })),
  );
  /** A lista já diz que a base é a do guia. */
  const baseSaid = computed(
    () =>
      isGuideBase.value && groups.value.some((group) => group.id === "base"),
  );

  /** Só da build: o que um guia ou modelo marca não muda o valor da peça. */
  const usefulCount = computed(() =>
    fitBuild.value
      ? modRows.value.filter((row) => row.reasons.length).length
      : 0,
  );
  const fit = computed<FitLevel | undefined>(() => {
    const total = modRows.value.length;

    if (!fitBuild.value || !total) {
      return undefined;
    }

    return fitLevel(usefulCount.value, total);
  });

  return {
    rows,
    modRows,
    guideNote,
    groups,
    relevant,
    showAll,
    shownGroups,
    baseSaid,
    usefulCount,
    fit,
  };
}
