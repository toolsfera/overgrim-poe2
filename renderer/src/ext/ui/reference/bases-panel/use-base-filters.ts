import { computed, type Ref } from "vue";
import { canWear } from "../../../core/build-checker/guide-hints";
import {
  isRunicVariant,
  type BaseItem,
  type BaseStat,
} from "../../../core/reference/bases";
import type { CommunityCraftingBases } from "../../../core/reference/crafting-bases";
import { useExtI18n } from "../../i18n";
import { basesState as state } from "../bases-store";
import type { BaseComparison } from "./use-base-comparison";

/** As partes do `subType` que têm nome no idioma da tela ("Armour/Evasion"). */
const PROFILE_STATS: Record<string, BaseStat> = {
  "Armour": "armour",
  "Evasion": "evasion",
  "Energy Shield": "energyShield",
  "Life": "life",
  "Mana": "mana",
};

/** Que bases da classe aberta aparecem: perfil de defesa, build e filtros. */
export function useBaseFilters(
  all: Ref<BaseItem[]>,
  community: Ref<CommunityCraftingBases | undefined>,
  { build, wornRow, current, mine }: BaseComparison,
) {
  const { t } = useExtI18n();

  const ofClass = computed(() =>
    all.value.filter((item) => item.type === state.itemClass),
  );
  const runicCount = computed(
    () => ofClass.value.filter((item) => isRunicVariant(item.name)).length,
  );

  function pickClass(itemClass: string) {
    state.itemClass = itemClass;
    state.profile = undefined;
    state.query = "";
    // Coluna que a classe nova não tem deixaria a tabela sem ordem.
    state.sort = "level";
    state.direction = "desc";
  }

  const profileLabel = (id: string) =>
    id
      .split("/")
      .map((part) => {
        const stat = PROFILE_STATS[part];
        return stat ? t(`reference.bases.stat.${stat}`) : part;
      })
      .join(" + ");
  const profiles = computed(() => [
    ...new Set(ofClass.value.flatMap((item) => item.subType ?? [])),
  ]);
  const profile = computed(() => {
    if (state.profile === null) {
      return null;
    }

    const wanted =
      state.profile ??
      (wornRow.value?.guideBase?.type === state.itemClass
        ? wornRow.value.guideBase.subType
        : current.value?.subType);
    return wanted && profiles.value.includes(wanted) ? wanted : null;
  });
  const profileTabs = computed(() => [
    { value: null, label: t("reference.bases.all_profiles") },
    ...profiles.value
      .map((id) => ({ value: id, label: profileLabel(id) }))
      .sort(
        (left, right) =>
          left.value.split("/").length - right.value.split("/").length ||
          left.label.localeCompare(right.label),
      ),
  ]);

  const wearHint = computed(() => {
    const character = build.value;

    if (!character) {
      return "";
    }

    const attrs = (
      [
        ["strength", "str"],
        ["dexterity", "dex"],
        ["intelligence", "int"],
      ] as const
    )
      .filter(([stat]) => character.stats[stat] !== undefined)
      .map(
        ([stat, attr]) =>
          `${character.stats[stat]} ${t(`reference.bases.attr.${attr}`)}`,
      );
    return t("reference.bases.for_build_note", {
      limits: [
        t("reference.bases.for_build_level", [character.level]),
        ...attrs,
      ].join(" · "),
    });
  });
  const shown = computed(() => {
    const character = state.forBuild ? build.value : null;
    const ranks = state.communityOnly ? community.value?.ranks : undefined;
    return ofClass.value.filter(
      (base) =>
        base.name === current.value?.name ||
        base.name === mine.value?.next?.ref ||
        ((state.runic || !isRunicVariant(base.name)) &&
          (!profile.value || base.subType === profile.value) &&
          (!character || canWear(base, character)) &&
          (!ranks || ranks.has(base.name))),
    );
  });

  function toggleMore() {
    state.more = !state.more;

    // Filtro escondido e ligado confunde: fechar desliga.
    if (!state.more) {
      state.runic = false;
      state.communityOnly = false;
      state.editingFilter = false;
    }
  }

  return {
    runicCount,
    pickClass,
    profiles,
    profile,
    profileTabs,
    wearHint,
    shown,
    toggleMore,
  };
}
