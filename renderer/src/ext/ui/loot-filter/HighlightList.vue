<template>
  <div class="hl lf-list">
    <AppEmptyState
      v-if="!entries.length && !curatedCount"
      scene="highlights"
      :headline="t('empty_state.highlights_headline')"
      :title="t('loot_filter.highlights.empty')"
    >
      <AppButton
        icon="person"
        :label="t('loot_filter.highlights.empty_build')"
        @click="emit('go', 'build')"
      />
      <AppButton
        icon="coins"
        :label="t('loot_filter.highlights.empty_market')"
        @click="emit('go', 'market')"
      />
    </AppEmptyState>

    <SavedCuratedDrops />

    <section class="hl">
      <header class="hl-head">
        <div>
          <h3 class="hl-title">
            {{ t("loot_filter.highlights.saved")
            }}<span class="hl-count">{{ entries.length }}</span>
          </h3>
          <p class="hl-note">{{ t("loot_filter.highlights.saved_note") }}</p>
        </div>
        <AppButton v-if="!formOpen" @click="openForm(null)"
          ><AppIcon name="plus" class="lf-list__plus" />{{
            t("loot_filter.highlights.manual")
          }}</AppButton
        >
      </header>

      <HighlightBaseForm
        v-if="formOpen"
        :catalog="catalog"
        :entries="entries"
        :editing="editing"
        @save="save"
        @close="formOpen = false"
      />

      <AppSwitch
        v-if="entries.length"
        v-model="enabled"
        :disabled="!supported && !enabled"
        >{{ t("loot_filter.highlights.enable") }}</AppSwitch
      >
      <p v-if="!supported" class="hl-note" role="status">
        {{ t("loot_filter.highlights.unavailable") }}
      </p>

      <div
        v-for="group in groups"
        :key="group.purpose"
        class="lf-list__group"
        :class="{ 'lf-list--off': !enabled }"
      >
        <HighlightStyleBar
          as="h4"
          :title="t(`loot_filter.highlights.${group.purpose}`)"
          :count="group.entries.length"
          :sample="localizedBaseName(group.entries[0].baseType)"
          :visuals="listVisuals(group.purpose)"
          :changed="!!overrides.highlightStyles?.[group.purpose]"
          :edit-label="t('loot_filter.look.edit')"
          :reset-label="t('loot_filter.look.reset')"
          :note="t('loot_filter.look.default_note')"
          @edit="editHighlightStyle(group.purpose, $event)"
        />
        <ul class="hl-grid">
          <template v-for="entry in group.entries" :key="entry.baseType">
            <li>
              <div
                class="hl-item hl-item--pick"
                :class="{ 'hl-item--plain': !itemIcon(entry.baseType) }"
                :data-on="styling === entry.baseType || undefined"
                @click="toggleStyling(entry.baseType)"
              >
                <img
                  v-if="itemIcon(entry.baseType)"
                  class="hl-icon"
                  :src="itemIcon(entry.baseType)"
                  alt=""
                  loading="lazy"
                />
                <div class="hl-body">
                  <ItemLabel
                    :text="localizedBaseName(entry.baseType)"
                    :visuals="visualsOf(entry)"
                    ground
                  />
                  <span v-if="entry.minItemLevel > 1" class="hl-detail">
                    {{
                      t("loot_filter.highlights.level_display", {
                        level: entry.minItemLevel,
                      })
                    }}
                  </span>
                  <span v-if="alreadyInFilter(entry)" class="hl-detail">{{
                    t("loot_filter.resale.already")
                  }}</span>
                  <span
                    v-if="outsideBuild(entry)"
                    class="hl-detail lf-list__warn"
                  >
                    {{ t("loot_filter.highlights.outside_build") }}
                  </span>
                </div>
                <div class="hl-actions" @click.stop>
                  <button
                    type="button"
                    class="hl-action"
                    :class="{ 'hl-action--on': entry.visuals }"
                    :title="t('loot_filter.look.edit_item')"
                    :aria-label="t('loot_filter.look.edit_item')"
                    :aria-pressed="styling === entry.baseType"
                    @click="toggleStyling(entry.baseType)"
                  >
                    <AppIcon name="palette" />
                  </button>
                  <button
                    type="button"
                    class="hl-action"
                    :title="t('loot_filter.highlights.edit')"
                    :aria-label="t('loot_filter.highlights.edit')"
                    @click="openForm(entry)"
                  >
                    <AppIcon name="edit" />
                  </button>
                  <button
                    type="button"
                    class="hl-action"
                    :title="t('loot_filter.highlights.remove')"
                    :aria-label="
                      t('loot_filter.highlights.remove_item', {
                        name: localizedBaseName(entry.baseType),
                      })
                    "
                    @click="remove(entry.baseType)"
                  >
                    <AppIcon name="close" />
                  </button>
                </div>
              </div>
            </li>
            <HighlightItemEditor
              v-if="styling === entry.baseType"
              :name="localizedBaseName(entry.baseType)"
              :visuals="visualsOf(entry)"
              :changed="!!entry.visuals"
              @edit="editHighlightVisuals(entry.baseType, $event)"
            />
          </template>
        </ul>
      </div>
      <p v-if="resaleBases.length" class="hl-note">
        {{ t("loot_filter.resale.from_list", { n: resaleBases.length }) }}
        <button type="button" class="ext-link" @click="emit('open-resale')">
          {{ t("loot_filter.resale.open") }}
        </button>
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { offerUndo } from "../toast/toast-store";
import { computed, ref } from "vue";
import { WEAPON } from "@/parser/meta";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import {
  filterClassOfCategory,
  localizedBaseName,
  weaponClassesOfBuild,
} from "../../adapters/ee2-data/weapon-class";
import {
  personalHighlightVisuals,
  supportsPersonalHighlights,
} from "../../core/loot-filter/personal-highlights";
import type {
  HighlightPurpose,
  PersonalHighlight,
} from "../../core/loot-filter/types";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import type { BaseChoice } from "./base-catalog";
import HighlightBaseForm from "./HighlightBaseForm.vue";
import HighlightItemEditor from "./HighlightItemEditor.vue";
import HighlightStyleBar from "./HighlightStyleBar.vue";
import ItemLabel from "./ItemLabel.vue";
import SavedCuratedDrops from "./SavedCuratedDrops.vue";
import {
  editHighlightStyle,
  editHighlightVisuals,
  overrides,
  resaleBases,
  setPersonalHighlights,
  sourceDoc,
} from "./loot-filter-store";
import { AppButton, AppEmptyState, AppIcon, AppSwitch } from "../components";

defineProps<{ catalog: BaseChoice[] }>();
const emit = defineEmits<{
  (event: "open-resale"): void;
  (event: "go", view: "build" | "market"): void;
}>();
const { t } = useExtI18n();

const settings = computed(
  () => overrides.value.personalHighlights ?? { enabled: false, entries: [] },
);
const entries = computed(() => settings.value.entries);
const curatedCount = computed(() => overrides.value.curatedDrops?.length ?? 0);
const supported = computed(
  () => !!sourceDoc.value && supportsPersonalHighlights(sourceDoc.value),
);
const enabled = computed({
  get: () => settings.value.enabled,
  set: (enabled: boolean) =>
    setPersonalHighlights({ ...settings.value, enabled: enabled }),
});

const PURPOSES: HighlightPurpose[] = ["build", "craft", "market"];
const groups = computed(() =>
  PURPOSES.map((purpose) => ({
    purpose,
    entries: entries.value.filter((entry) => entry.purpose === purpose),
  })).filter((group) => group.entries.length),
);

const listVisuals = (purpose: HighlightPurpose) =>
  personalHighlightVisuals(
    { purpose },
    overrides.value.highlightStyles?.[purpose],
  );
const visualsOf = (entry: PersonalHighlight) =>
  personalHighlightVisuals(
    entry,
    overrides.value.highlightStyles?.[entry.purpose],
  );
/** Item com o editor de visual aberto; um por vez. */
const styling = ref<string | null>(null);

function toggleStyling(baseType: string) {
  styling.value = styling.value === baseType ? null : baseType;
}

const formOpen = ref(false);
const editing = ref<PersonalHighlight | null>(null);

function openForm(entry: PersonalHighlight | null) {
  editing.value = entry;
  formOpen.value = true;
}

function save(entry: PersonalHighlight) {
  const known = entries.value.some(
    (highlight) => highlight.baseType === entry.baseType,
  );
  setPersonalHighlights({
    // O primeiro destaque já liga o recurso; depois vale a escolha do jogador.
    enabled: enabled.value || (!entries.value.length && supported.value),
    entries: known
      ? entries.value.map((highlight) =>
          highlight.baseType === entry.baseType
            ? { ...entry, visuals: highlight.visuals }
            : highlight,
        )
      : [...entries.value, entry],
  });
  editing.value = null;

  if (known) {
    formOpen.value = false;
  }
}

function remove(baseType: string) {
  const before = settings.value;
  setPersonalHighlights({
    ...settings.value,
    entries: entries.value.filter((entry) => entry.baseType !== baseType),
  });

  if (editing.value?.baseType === baseType) {
    formOpen.value = false;
  }

  offerUndo("highlight", () => setPersonalHighlights(before));
}

const weaponFilterClasses = new Set(
  [...WEAPON].map((category) => filterClassOfCategory(category)),
);
const buildWeaponClasses = computed(() => {
  const build = selectedBuild.value;

  if (!build) {
    return [];
  }

  const guide = Object.entries(build.slots ?? {}).map(([slot, gear]) => ({
    slot,
    baseType: gear?.baseType,
  }));
  return weaponClassesOfBuild([...build.character.items, ...guide]);
});

const resaleLevels = computed(
  () =>
    new Map(
      resaleBases.value.map((base) => [
        base.baseType,
        base.alsoFrom ?? base.minItemLevel,
      ]),
    ),
);

/** A regra de valor do filtro vem antes e já cobre tudo o que este destaque pegaria. */
function alreadyInFilter(entry: PersonalHighlight): boolean {
  const from = resaleLevels.value.get(entry.baseType);
  return from !== undefined && from <= entry.minItemLevel;
}

function outsideBuild(entry: PersonalHighlight): boolean {
  return (
    entry.purpose === "build" &&
    weaponFilterClasses.has(entry.itemClass) &&
    buildWeaponClasses.value.length > 0 &&
    !buildWeaponClasses.value.includes(entry.itemClass)
  );
}
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.lf-list {
  gap: var(--ext-space-4);
}
.lf-list__empty {
  display: grid;
  justify-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  text-align: center;
}
.lf-list__empty img {
  width: 6rem;
}
.lf-list__empty p {
  margin: 0;
}
.lf-list__empty div {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--ext-space-2);
}
.lf-list__group {
  display: grid;
  gap: var(--ext-space-2);
}
.lf-list__plus {
  margin-inline-end: var(--ext-space-2);
}
.lf-list__warn {
  color: var(--ext-gold);
}
.lf-list--off {
  opacity: var(--ext-dim);
}
</style>
