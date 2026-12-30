<template>
  <section v-if="rows.length" class="hl">
    <HighlightStyleBar
      as="h3"
      :title="t('loot_filter.curation.saved')"
      :count="rows.length"
      :help="t('loot_filter.curation.saved_help')"
      :sample="sampleName"
      :visuals="listVisuals"
      :changed="!!listStyle"
      :edit-label="t('loot_filter.look.edit_all')"
      :reset-label="t('loot_filter.look.reset')"
      :note="t('loot_filter.look.default_note')"
      @edit="editHighlightStyle('drops', $event)"
    />
    <div v-for="group in groups" :key="group.id" class="lf-curated__group">
      <h4 v-if="group.id === 'inactive'">
        {{ t("loot_filter.curation.group.inactive") }}
      </h4>
      <HighlightStyleBar
        v-else
        as="h4"
        :title="t(`loot_filter.curation.group.${group.id}`)"
        :count="group.rows.length"
        :sample="localizedBaseName(group.rows[0].entry.baseType)"
        :visuals="groupVisuals(group.id)"
        :changed="!!overrides.highlightStyles?.[`drops-${group.id}`]"
        :edit-label="t('loot_filter.look.edit')"
        :reset-label="t('loot_filter.look.back_to_list')"
        :note="t('loot_filter.look.group_note')"
        @edit="editHighlightStyle(`drops-${group.id}`, $event)"
      />
      <ul class="hl-grid">
        <template v-for="{ entry, drop } in group.rows" :key="entry.baseType">
          <li>
            <div
              class="hl-item"
              :class="{
                'hl-item--plain': !dropIcon(entry.baseType),
                'hl-item--pick': drop,
              }"
              :data-on="styling === entry.baseType || undefined"
              @click="drop && toggleStyling(entry.baseType)"
            >
              <img
                v-if="dropIcon(entry.baseType)"
                class="hl-icon"
                :src="dropIcon(entry.baseType)"
                alt=""
                loading="lazy"
              />
              <div class="hl-body">
                <ItemLabel
                  v-if="drop"
                  :text="localizedBaseName(entry.baseType)"
                  :visuals="visualsOf(drop, entry)"
                  ground
                />
                <span v-else :title="localizedBaseName(entry.baseType)">{{
                  localizedBaseName(entry.baseType)
                }}</span>
                <span v-if="!drop" class="hl-detail">{{
                  t("loot_filter.curation.unavailable")
                }}</span>
              </div>
              <div class="hl-actions" @click.stop>
                <button
                  v-if="drop"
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
            v-if="drop && styling === entry.baseType"
            :name="localizedBaseName(entry.baseType)"
            :visuals="visualsOf(drop, entry)"
            :changed="!!entry.visuals"
            @edit="editDropVisuals(entry.baseType, $event)"
          />
        </template>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { offerUndo } from "../toast/toast-store";
import AppIcon from "../components/ui/AppIcon.vue";
import { computed, ref } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { gemIcon } from "../../adapters/ee2-data/gem-text";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import {
  curatedDropVisuals,
  dropStyle,
  type CuratableDrop,
} from "../../core/loot-filter/curated-drops";
import type { CuratedDrop, CurationGroup } from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import HighlightItemEditor from "./HighlightItemEditor.vue";
import HighlightStyleBar from "./HighlightStyleBar.vue";
import ItemLabel from "./ItemLabel.vue";
import {
  curatableDrops,
  editDropVisuals,
  editHighlightStyle,
  overrides,
  setCuratedDrops,
} from "./loot-filter-store";

const { t } = useExtI18n();
const saved = computed(() => overrides.value.curatedDrops ?? []);
const rows = computed(() => {
  const available = new Map(
    curatableDrops.value.map((drop) => [drop.baseType, drop]),
  );
  return saved.value.map((entry) => {
    const drop = available.get(entry.baseType);
    return {
      entry,
      drop: drop?.blockKey === entry.blockKey ? drop : undefined,
    };
  });
});

const listStyle = computed(() => overrides.value.highlightStyles?.drops);
const groupVisuals = (group: CurationGroup) =>
  curatedDropVisuals(
    { visuals: {} },
    "label",
    dropStyle(overrides.value.highlightStyles, group),
  );
const visualsOf = (drop: CuratableDrop, entry: CuratedDrop) =>
  curatedDropVisuals(
    drop,
    entry.style,
    dropStyle(overrides.value.highlightStyles, drop.group),
    entry.visuals,
  );
/** A amostra não herda som nem ícone de item nenhum: mostra só o estilo da lista. */
const listVisuals = computed(() =>
  curatedDropVisuals({ visuals: {} }, "label", listStyle.value),
);
const sampleName = computed(() => {
  const first = rows.value.find(({ drop }) => drop) ?? rows.value[0];
  return first ? localizedBaseName(first.entry.baseType) : "";
});

/** Item com o editor aberto; um por vez. */
const styling = ref<string | null>(null);

function toggleStyling(baseType: string) {
  styling.value = styling.value === baseType ? null : baseType;
}

/** Ordem de leitura; `inactive` = a regra não existe no filtro atual. */
const GROUPS = [
  "currency",
  "essence",
  "omen",
  "socketables",
  "fragment",
  "gem",
  "inactive",
] as const;
const groups = computed(() =>
  GROUPS.map((id) => ({
    id,
    rows: rows.value.filter(({ drop }) => (drop?.group ?? "inactive") === id),
  })).filter((group) => group.rows.length),
);

/** As gemas de suporte ficam num catálogo à parte dos outros itens. */
const dropIcon = (name: string) => itemIcon(name) ?? gemIcon(name);

function remove(baseType: string) {
  const before = saved.value;
  setCuratedDrops(before.filter((entry) => entry.baseType !== baseType));
  offerUndo("highlight", () => setCuratedDrops([...before]));
}
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.lf-curated__group {
  display: grid;
  gap: var(--ext-space-2);
}
.lf-curated__group h4 {
  margin: 0;
  color: var(--ext-ink);
  font: 0.9rem var(--ext-font-body);
}
</style>
