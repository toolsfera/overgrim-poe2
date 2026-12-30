<template>
  <AppNextActionBanner
    v-if="loaded"
    :eyebrow="t(inSync ? 'loot_filter_build.title' : 'loot_filter_build.fast')"
    :title="
      t(inSync ? 'loot_filter_build.in_sync' : 'loot_filter_build.use_title')
    "
    :note="summary"
  >
    <template #actions>
      <AppButton
        v-if="!inSync"
        variant="primary"
        icon="person"
        :label="t('loot_filter_build.use')"
        @click="useBuild"
      />
      <AppButton
        v-if="build"
        :label="t('loot_filter_build.clear')"
        @click="setBuildFilter()"
      />
    </template>
  </AppNextActionBanner>
  <NeedsBuild v-else-if="!selectedBuild" gain="filter" />

  <AppTopicBand
    :title="t('loot_filter_build.weapons')"
    :note="t('loot_filter_build.weapons_note')"
  >
    <PiecePicker
      multi
      class="ext-theme"
      :groups="weaponGroups"
      :selected="weapons"
      @pick="weapons = toggled(weapons, $event)"
    />
  </AppTopicBand>
  <AppTopicBand
    :title="t('loot_filter_build.defences')"
    :note="t('loot_filter_build.defences_note')"
  >
    <div class="ext-theme ext-pieces lf-build__defences">
      <button
        v-for="d in BUILD_DEFENCES"
        :key="d"
        type="button"
        class="ext-piece"
        :aria-pressed="defences.includes(d)"
        @click="defences = toggled(defences, d)"
      >
        <AppItemSlot
          size="2.5rem"
          :icon="DEFENCE_ICONS[d]"
          :active="defences.includes(d)"
        />
        <span>{{ t(`loot_filter_build.defence.${d}`) }}</span>
      </button>
    </div>
  </AppTopicBand>
  <AppTopicBand
    :title="t('loot_filter_build.options')"
    :note="picked ? undefined : t('loot_filter_build.pick_first')"
  >
    <template v-if="picked">
      <div>
        <div class="lf-build__row">
          <AppSwitch v-model="showRares">{{
            t("loot_filter_build.show_rares")
          }}</AppSwitch>
          <AppSelect
            v-if="showRares"
            v-model="raresMode"
            :options="raresOptions"
            :aria-label="t('loot_filter_build.rares_label')"
          />
        </div>
        <p class="hl-note" role="status">{{ raresNote }}</p>
        <div v-if="showRares && back.length" class="lf-build__strip">
          <img
            v-for="base in back"
            :key="base.name"
            :src="base.icon"
            :alt="base.label"
            :title="base.label"
            loading="lazy"
          />
        </div>
      </div>
      <div>
        <AppSwitch v-model="showUniques" :disabled="!uniques.length">{{
          t("loot_filter_build.show_uniques")
        }}</AppSwitch>
        <p v-if="!uniques.length" class="hl-note">
          {{ t("loot_filter_build.uniques_none") }}
        </p>
        <div v-else class="lf-build__strip">
          <span v-for="u in uniques" :key="u.name" class="lf-build__unique">
            <img v-if="u.icon" :src="u.icon" alt="" loading="lazy" />{{
              u.label
            }}
          </span>
        </div>
      </div>
      <div>
        <AppSwitch v-model="hideUnused">{{
          t("loot_filter_build.hide_unused")
        }}</AppSwitch>
        <p class="hl-note">{{ t("loot_filter_build.hide_note") }}</p>
      </div>
    </template>
    <p class="hl-note">{{ t("loot_filter_build.intro") }}</p>
  </AppTopicBand>
  <div v-if="build && !loaded">
    <AppButton
      :label="t('loot_filter_build.clear')"
      @click="setBuildFilter()"
    />
  </div>
</template>

<script setup lang="ts">
import PiecePicker from "../crafting/PiecePicker.vue";
import { useWornPieces } from "../reference/use-worn-bases";
import { computed } from "vue";
import {
  baseDefences,
  buildFilterOf,
} from "../../adapters/ee2-data/build-filter";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { uniqueCatalog } from "../../adapters/ee2-data/known-uniques";
import {
  artOfClass,
  filterClassOfBase,
  localizedBaseName,
} from "../../adapters/ee2-data/weapon-class";
import {
  bestRareBases,
  bestRaresCut,
  BUILD_DEFENCES,
  buildWeaponClasses,
  fitsDefences,
} from "../../core/loot-filter/build-gear";
import type { BuildDefence } from "../../core/loot-filter/types";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import NeedsBuild from "../missing/NeedsBuild.vue";
import type { IconName } from "../icons/icons";
import {
  baseline,
  overrides,
  setBuildFilter,
  sourceDoc,
} from "./loot-filter-store";
import {
  AppTopicBand,
  AppButton,
  AppNextActionBanner,
  AppSelect,
  AppItemSlot,
  AppSwitch,
} from "../components";

const { t } = useExtI18n();

const build = computed(() => overrides.value.build);
const loaded = computed(
  () => selectedBuild.value && buildFilterOf(selectedBuild.value),
);
const inSync = computed(() => {
  const key = (partial?: Partial<NonNullable<typeof loaded.value>> | null) =>
    JSON.stringify(
      [partial?.weaponClasses, partial?.defences, partial?.uniqueNames].map(
        (list) => [...(list ?? [])].sort(),
      ),
    );
  return (
    !!loaded.value && !!build.value && key(loaded.value) === key(build.value)
  );
});

/** "Lich, nível 62: Cetros, Escudos de Brasão, Armadura". */
const summary = computed(() => {
  const character = selectedBuild.value?.character;

  if (!character || !loaded.value) {
    return undefined;
  }

  const who = [
    character.ascendancy ?? character.className,
    t("loot_filter_build.level", [character.level]),
  ].filter(Boolean);
  const gear = [
    ...(loaded.value.weaponClasses ?? []).map(className),
    ...(loaded.value.defences ?? []).map((defence) =>
      t(`loot_filter_build.defence.${defence}`),
    ),
  ];
  return `${who.join(", ")}: ${gear.join(", ")}`;
});

/** Traz a build e, na primeira vez, liga o que muda menos a tela do jogo. */
function useBuild() {
  setBuildFilter({
    ...(build.value ? {} : DEFAULTS),
    ...loaded.value,
  });
}

const DEFAULTS = {
  showRares: "best",
  showUniques: true,
  hideUnused: true,
} as const;

const classes = computed(() =>
  sourceDoc.value ? buildWeaponClasses(sourceDoc.value) : [],
);
const className = (name: string) =>
  t(`loot_filter_build.weapon_class.${name.replaceAll(" ", "_")}`);

const sortedClasses = computed(() =>
  [...classes.value].sort((left, right) =>
    className(left).localeCompare(className(right)),
  ),
);

const HANDS = [
  ["one_hand", /^(One Hand|Wands|Sceptres|Spears|Daggers|Claws|Flails)/],
  ["offhand", /(Shields|Targes|Bucklers|Foci|Quivers)$/],
  ["two_hand", /./],
] as const;
/** Classe nova do jogo cai no último grupo, em vez de sumir. */
const handOf = (name: string) => HANDS.find(([, test]) => test.test(name))![0];
const wornPieces = useWornPieces();
const weaponGroups = computed(() => {
  const mine = new Set(
    wornPieces.value.map((piece) => filterClassOfBase(piece.base)),
  );
  const slots = sortedClasses.value.map((id) => ({
    id,
    label: className(id),
    art: artOfClass(id),
    worn: mine.has(id),
  }));
  const ordered = [
    ...slots.filter((slot) => slot.worn),
    ...slots.filter((slot) => !slot.worn),
  ];
  return HANDS.map(([hand]) => ({
    label: t(`item_picker.group.${hand}`),
    slots: ordered.filter(({ id }) => handOf(id) === hand),
  })).filter((group) => group.slots.length);
});

const DEFENCE_ICONS: Record<BuildDefence, IconName> = {
  armour: "armour",
  evasion: "evasion",
  energyShield: "energy",
};

const toggled = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item)
    ? list.filter((nullable) => nullable !== item)
    : [...list, item];

/** Marcar à mão começa com as opções desligadas, para nada sumir a cada clique. */
const MANUAL = { hideUnused: false } as const;
const weapons = computed({
  get: () => build.value?.weaponClasses ?? [],
  set: (weaponClasses: string[]) =>
    setBuildFilter({ ...(build.value ? {} : MANUAL), weaponClasses }),
});
const defences = computed({
  get: () => build.value?.defences ?? [],
  set: (list: BuildDefence[]) =>
    setBuildFilter({ ...(build.value ? {} : MANUAL), defences: list }),
});
const picked = computed(
  () => weapons.value.length > 0 || defences.value.length > 0,
);

const showRares = computed({
  get: () => !!build.value?.showRares,
  set: (enabled: boolean) =>
    setBuildFilter({ showRares: enabled ? "best" : undefined }),
});
const raresMode = computed({
  get: () => build.value?.showRares ?? "best",
  set: (mode: "best" | "all") => setBuildFilter({ showRares: mode }),
});
const raresOptions = computed(() =>
  (["best", "all"] as const).map((value) => ({
    value,
    label: t(`loot_filter_build.rares.${value}`),
  })),
);
const showUniques = computed({
  get: () => !!build.value?.showUniques,
  set: (enabled: boolean) => setBuildFilter({ showUniques: enabled }),
});
const hideUnused = computed({
  get: () => !!build.value && build.value.hideUnused !== false,
  set: (enabled: boolean) => setBuildFilter({ hideUnused: enabled }),
});

const JEWELLERY = new Set(["Amulets", "Belts", "Rings"]);
/** As bases boas para a build que o rigor atual esconderia. */
const back = computed(() => {
  if (!sourceDoc.value || !baseline.value) {
    return [];
  }

  const cut = bestRaresCut(baseline.value);
  return bestRareBases(sourceDoc.value)
    .filter((name) => {
      const itemClass = filterClassOfBase(name) ?? "";
      return (
        cut.has(name) &&
        (JEWELLERY.has(itemClass) ||
          weapons.value.includes(itemClass) ||
          (!classes.value.includes(itemClass) &&
            fitsDefences(baseDefences(name), defences.value)))
      );
    })
    .map((name) => ({
      name,
      label: localizedBaseName(name),
      icon: itemIcon(name),
    }));
});
const raresNote = computed(() => {
  if (raresMode.value === "all") {
    return t("loot_filter_build.rares_all");
  }

  const level = t(`loot_filter.level_${overrides.value.strictness}`);
  const length = back.value.length;
  return length
    ? t("loot_filter_build.rares_back", { level, n: length }, length)
    : t("loot_filter_build.rares_same", { level });
});

const localUnique = uniqueCatalog().localName;
const uniques = computed(() =>
  (build.value?.uniqueNames ?? []).map((name) => ({
    name,
    label: localUnique.get(name) ?? name,
    icon: uniqueIcon(name),
  })),
);
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.ext-pieces.lf-build__defences {
  grid-template-columns: repeat(3, minmax(0, 9rem));
}
.lf-build__row,
.lf-build__strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.lf-build__strip {
  margin-top: var(--ext-space-2);
}
.lf-build__strip img {
  width: 3rem;
  height: 3rem;
  object-fit: contain;
}
.lf-build__unique {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-rarity-unique);
}
</style>
