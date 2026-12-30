import { computed, ref, type Ref } from "vue";
import {
  baseOf,
  baseReport,
  type BetterBase,
} from "../../../core/build-checker/guide-hints";
import type { BaseItem } from "../../../core/reference/bases";
import {
  itemIcon,
  localItemName,
  tierModText,
} from "../../../adapters/ee2-data/crafting-text";
import { selectedBuild } from "../../build-checker/selected-build";
import { useExtI18n } from "../../i18n";
import { basesState as state } from "../bases-store";
import { useWornPieces, type WornPiece } from "../use-worn-bases";
import type { BaseFormat } from "./use-base-format";

/** A base que a pessoa veste na classe aberta, contra a próxima. */
export function useBaseComparison(
  all: Ref<BaseItem[]>,
  format: BaseFormat["format"],
) {
  const { t } = useExtI18n();
  // Build escolhida no verificador; sem ela, a tabela mostra tudo.
  const build = computed(() => selectedBuild.value?.character ?? null);
  const worn = useWornPieces();
  /** A peça clicada em "o que você usa"; sem clique, a primeira desta classe. */
  const piece = ref<WornPiece>();
  const wornRow = computed(() => {
    const chosen =
      piece.value?.itemClass === state.itemClass
        ? piece.value
        : worn.value.find((piece) => piece.itemClass === state.itemClass);
    return chosen && build.value
      ? baseReport(build.value, all.value, selectedBuild.value?.slots).find(
          (row) => row.slot === chosen.slot,
        )
      : undefined;
  });
  /** A base que a pessoa veste nesta classe (única não conta: a base dela não se troca). */
  const current = computed(() => {
    const row = wornRow.value;

    if (row?.current) {
      return row.current;
    }

    return row?.item
      ? baseOf(row.item, new Map(all.value.map((item) => [item.name, item])))
      : undefined;
  });

  function statsText(base: BaseItem): string {
    const parts = (["dps", "armour", "evasion", "energyShield"] as const)
      .filter((stat) => base.stats[stat] !== undefined)
      .map(
        (stat) => `${t(`reference.bases.stat.${stat}`)} ${format(stat, base)}`,
      );
    return parts.length
      ? parts.join(", ")
      : base.implicits.map((line) => tierModText(line).text).join(", ");
  }

  function missingText({ missing }: BetterBase): string {
    const list = (["str", "dex", "int"] as const)
      .filter((attr) => missing[attr])
      .map((attr) => `${missing[attr]} ${t(`reference.bases.attr.${attr}`)}`);
    return list.length
      ? t("build_checker.hints.attributes_missing", [list.join(", ")])
      : "";
  }

  /** A sua base e a próxima: a melhor que o nível já permite ou a que vem depois. */
  const mine = computed(() => {
    const row = wornRow.value;

    if (!row?.current) {
      return undefined;
    }

    const best = row.better[0];
    const next = best ?? row.next;
    const piece = {
      label: t("reference.bases.yours", {
        slot: t(`build_checker.slot.${row.slot}`),
      }),
      name: localItemName(row.current.name),
      image: itemIcon(row.current.name),
      note: statsText(row.current),
    };

    if (!next) {
      return {
        piece,
        goal: {
          ...piece,
          label: "",
          note: t(
            row.state === "implicit"
              ? "reference.bases.implicit_only"
              : "reference.bases.already_best",
          ),
        },
      };
    }

    return {
      piece,
      goal: {
        label: best
          ? t(
              row.otherProfile
                ? "reference.bases.best_guide"
                : "reference.bases.best_now",
            )
          : t("reference.bases.best_later", [next.base.level]),
        name: localItemName(next.base.name),
        image: itemIcon(next.base.name),
        note: statsText(next.base),
      },
      next: {
        ref: next.base.name,
        missing: best ? missingText(best) : "",
      },
    };
  });

  return { build, piece, wornRow, current, mine };
}

export type BaseComparison = ReturnType<typeof useBaseComparison>;
