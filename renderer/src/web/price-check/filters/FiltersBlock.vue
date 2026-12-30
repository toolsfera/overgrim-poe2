<template>
  <div>
    <div :class="$style.chipsRow">
      <filter-btn-numeric
        v-if="filters.socketNumber"
        :filter="filters.socketNumber"
        :name="t('item.gem_sockets')"
      />
      <filter-btn-numeric
        v-if="filters.linkedSockets"
        :filter="filters.linkedSockets"
        :name="t('item.linked_sockets')"
      />
      <filter-btn-numeric
        v-if="filters.mapTier"
        :filter="filters.mapTier"
        :name="t('item.map_tier')"
      />
      <filter-btn-numeric
        v-if="filters.awardedAscendancyPoints"
        :filter="filters.awardedAscendancyPoints"
        :name="t('item.ascendancy_points')"
      />
      <filter-btn-numeric
        v-if="filters.areaLevel"
        :filter="filters.areaLevel"
        :name="t('item.area_level')"
      />
      <filter-btn-numeric
        v-if="filters.heistWingsRevealed"
        :filter="filters.heistWingsRevealed"
        :name="t('item.heist_wings_revealed')"
      />
      <filter-btn-numeric
        v-if="filters.sentinelCharge"
        :filter="filters.sentinelCharge"
        :name="t('item.sentinel_charge')"
      />
      <filter-btn-logical
        v-if="filters.mapBlighted"
        readonly
        :filter="{ disabled: false }"
        :text="filters.mapBlighted.value"
      />
      <filter-btn-logical
        v-if="filters.rarity?.value === 'magic'"
        :filter="filters.rarity"
        text="Magic"
      />
      <filter-btn-logical
        v-if="filters.rarity?.value === 'normal'"
        :filter="filters.rarity"
        text="Normal"
      />
      <filter-btn-logical
        v-if="filters.discriminator?.value"
        readonly
        :filter="{ disabled: false }"
        :text="filters.discriminator.value"
      />
      <filter-btn-numeric
        v-if="filters.itemLevel"
        :filter="filters.itemLevel"
        :name="t('item.item_level')"
      />
      <filter-btn-numeric
        v-if="filters.requires?.level"
        :filter="filters.requires?.level"
        :name="t('item.requires_level')"
      />
      <filter-btn-numeric
        v-if="filters.stackSize"
        :filter="filters.stackSize"
        :name="t('item.stock')"
      />
      <filter-btn-numeric
        v-if="filters.whiteSockets"
        :filter="filters.whiteSockets"
        :name="t('item.white_sockets')"
      />
      <filter-btn-numeric
        v-if="filters.augmentSockets"
        :filter="filters.augmentSockets"
        :name="t('item.augment_sockets')"
      />
      <filter-btn-numeric
        v-if="filters.gemLevel"
        :filter="filters.gemLevel"
        :name="t('item.gem_level')"
      />
      <filter-btn-numeric
        v-if="filters.quality"
        :filter="filters.quality"
        :name="t('item.quality')"
      />
      <template v-if="filters.influences">
        <filter-btn-logical
          v-for="influence of filters.influences"
          :key="influence.value"
          :filter="influence"
          :text="influence.value"
          :img="`/images/influence-${influence.value}.png`"
        />
      </template>
      <!-- Implicitly should only be tier or plain unid from create-item-filters -->
      <filter-btn-numeric
        v-if="filters.unidentifiedTier"
        :filter="filters.unidentifiedTier"
        :name="t('item.unidentified_tier')"
      />
      <filter-btn-logical
        v-else-if="filters.unidentified"
        :filter="filters.unidentified"
        :text="t('item.unidentified')"
      />
      <filter-btn-numeric
        v-if="filters.veiled"
        :filter="filters.veiled"
        :name="t('item.veiled')"
      />
      <filter-btn-logical
        v-if="filters.foil"
        :filter="filters.foil"
        :text="t('item.foil_unique')"
      />
      <filter-btn-logical
        v-if="filters.mirrored"
        active
        :filter="filters.mirrored"
        :text="
          t(filters.mirrored.disabled ? 'item.not_mirrored' : 'item.mirrored')
        "
      />
      <filter-btn-logical
        v-if="filters.sanctified"
        active
        :filter="filters.sanctified"
        :text="
          t(
            filters.sanctified.disabled
              ? 'item.not_sanctified'
              : 'item.sanctified',
          )
        "
      />
      <filter-btn-logical
        v-if="filters.ultimatumHint"
        :filter="filters.ultimatumHint"
        :text="t(`item.${filters.ultimatumHint.value.toLowerCase()}`)"
      />
    </div>
    <!-- [ext] cabeçalho dedicado da lista de mods (fica visível mesmo recolhido) -->
    <div v-if="hasStats" :class="$style.modsHeader">
      <ext-stats-toggle
        :selected="totalSelectedMods"
        :total="stats.length"
        :collapsed="statsVisibility.disabled"
        @toggle="statsVisibility.disabled = !statsVisibility.disabled"
      />
      <ext-base-mods-link :item="item" class="shrink-0" />
    </div>
    <!-- Handled parse error -->
    <div v-if="!statsVisibility.disabled && hasStats" class="mt-1">
      <div v-if="presets.length > 1" :class="$style.presetGroup">
        <button
          v-for="preset in presets"
          :key="preset.id"
          type="button"
          :class="[$style.presetBtn, { [$style.active]: preset.active }]"
          @click="selectPreset(preset.id)"
        >
          {{ t(preset.id) }}
        </button>
      </div>
      <form @submit.prevent="handleStatsSubmit" class="flex flex-col gap-0.5">
        <filter-modifier
          v-for="filter of filteredStats"
          :key="filter.tag + '/' + filter.text"
          :filter="filter"
          :item="item"
          :show-sources="showFilterSources"
          @submit="handleStatsSubmit"
        />
        <div v-if="!filteredStats.length && !showUnknownMods" class="py-2">
          {{ t("filters.empty") }}
        </div>
        <template v-if="showUnknownMods">
          <unknown-modifier
            v-for="stat of item.unknownModifiers"
            :key="stat.type + '/' + stat.text"
            :stat="stat"
            :item-text="item.rawText"
          />
        </template>
        <template v-if="showMissingFracturedWarning">
          <div class="flex flex-col py-2">
            <div class="flex items-baseline pb-1">
              <i
                class="fas fa-exclamation-triangle w-5 shrink-0 text-orange-400"
              ></i>
              <div
                class="search-text relative mr-1 flex min-w-0"
                style="line-height: 1rem"
              >
                {{ t("Unable to determine fractured stat") }}
              </div>
            </div>
            <div class="ml-5 text-xs leading-none">
              <span class="text-gray-600"
                >{{ t("filters.tag_explicit") }} &mdash;
              </span>
              <a
                target="_blank"
                href="https://www.pathofexile.com/forum/view-thread/3891367"
                class="hidden text-orange-400 underline"
                >Bug Report</a
              >
            </div>
          </div>
        </template>
        <input type="submit" class="hidden" />
      </form>
      <div :class="$style.modsFooter">
        <ui-toggle
          v-if="filteredStats.length !== stats.length"
          v-model="showHidden"
          :class="$style.quietToggle"
          >{{ t(hiddenLabel) }}</ui-toggle
        >
        <ui-toggle v-model="showFilterSources" :class="$style.quietToggle">{{
          t("filters.mods_toggle")
        }}</ui-toggle>
        <button
          type="button"
          :class="$style.collapseBtn"
          :aria-expanded="!statsVisibility.disabled"
          @click="statsVisibility.disabled = !statsVisibility.disabled"
        >
          <span>{{ t("filters.collapse") }}</span>
          <AppIcon name="chevron-down" class="ext-chevron" />
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  watch,
  shallowRef,
  shallowReactive,
  computed,
  PropType,
} from "vue";
import { useI18n } from "vue-i18n";
import UiToggle from "@/web/ui/UiToggle.vue";
import FilterModifier from "./FilterModifier.vue";
import FilterBtnNumeric from "./FilterBtnNumeric.vue";
import FilterBtnLogical from "./FilterBtnLogical.vue";
import UnknownModifier from "./UnknownModifier.vue";
import { ItemFilters, StatFilter } from "./interfaces";
import { ParsedItem, ItemRarity, ItemCategory } from "@/parser";
import FilterBtnDropdown from "./FilterBtnDropdown.vue";
import { ModifierType } from "@/parser/modifiers";
import { AppIcon } from "@/ext/ui/components"; // [ext]
import ExtBaseModsLink from "@/ext/ui/pricing/BaseModsLink.vue"; // [ext]
import ExtStatsToggle from "@/ext/ui/pricing/StatsToggle.vue"; // [ext]

export default defineComponent({
  name: "FiltersBlock",
  emits: ["submit", "preset"],
  components: {
    FilterModifier,
    FilterBtnNumeric,
    FilterBtnLogical,
    FilterBtnDropdown,
    UnknownModifier,
    UiToggle,
    AppIcon, // [ext]
    ExtBaseModsLink, // [ext]
    ExtStatsToggle, // [ext]
  },
  props: {
    presets: {
      type: Array as PropType<Array<{ id: string; active: boolean }>>,
      required: true,
    },
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    stats: {
      type: Array as PropType<StatFilter[]>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
  },
  setup(props, ctx) {
    const statsVisibility = shallowReactive({ disabled: false });
    const showHidden = shallowRef(false);
    const showFilterSources = shallowRef(false);

    watch(
      () => props.item,
      () => {
        showHidden.value = false;
        statsVisibility.disabled = false;
      },
    );

    const showUnknownMods = computed(
      () =>
        props.item.unknownModifiers.length &&
        props.item.category !== ItemCategory.Sentinel &&
        !(
          props.item.category === ItemCategory.Map &&
          props.item.rarity === ItemRarity.Unique
        ),
    );

    // For handling filling augments
    // watch(
    //   () => props.filters.itemEditorSelection?.value,
    //   (selected, prev) => {
    //     const normalCase = selected !== prev && props.filters.tempAugmentStorage;
    //     if (normalCase && selected !== undefined) {
    //       // If last wasn't empty
    //       if (
    //         prev !== "None" &&
    //         props.filters.tempAugmentStorage &&
    //         props.filters.tempAugmentStorage.length > 0
    //       ) {
    //         // Remove current augment
    //         handleRemoveItemEdits(
    //           props.stats,
    //           props.item,
    //           props.filters.tempAugmentStorage!,
    //         );
    //       }
    //       // If we didn't choose empty
    //       if (selected !== "None") {
    //         // add new augment
    //         handleApplyItemEdits(
    //           props.stats,
    //           props.item,
    //           props.filters.tempAugmentStorage!,
    //           selected,
    //         );
    //       }
    //     }
    //   },
    // );

    const { t } = useI18n();

    return {
      t,
      statsVisibility,
      // [ext] a janela do preço recolhe os mods quando faltaria lugar para os anúncios
      foldStats: () => (statsVisibility.disabled = true),
      showHidden,
      showFilterSources,
      totalSelectedMods: computed(() => {
        return props.stats.filter((stat) => !stat.disabled).length;
      }),
      filteredStats: computed(() => {
        if (showHidden.value) {
          return props.stats.filter((s) => s.hidden);
        } else {
          return props.stats.filter((s) => !s.hidden);
        }
      }),
      showUnknownMods,
      hasStats: computed(
        () =>
          props.stats.length ||
          (showUnknownMods.value && props.item.rarity === ItemRarity.Unique) ||
          props.presets.length > 1,
      ),
      handleStatsSubmit() {
        ctx.emit("submit");
      },
      selectPreset(id: string) {
        ctx.emit("preset", id);
      },
      hiddenLabel: computed(() => {
        if (
          props.item.category === ItemCategory.Map ||
          props.item.category === ItemCategory.Waystone
        ) {
          return t("filters.hidden_explicit_toggle");
        } else {
          return t("filters.hidden_toggle");
        }
      }),
      showMissingFracturedWarning: computed(() => {
        return (
          // is fractured
          props.item.isFractured &&
          // on base item preset
          props.presets.some(
            (p) => p.id === "filters.preset_base_item" && p.active,
          ) &&
          // but item itself has no fractured mods
          !props.item.statsByType.some(
            (calc) => calc.type === ModifierType.Fractured,
          )
        );
      }),
    };
  },
});
</script>

<style lang="postcss" module>
.chipsRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.chipsRow:empty {
  display: none;
}

.modsHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
}

.presetGroup {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  margin-bottom: var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}

.presetBtn {
  padding: 0.2rem 0.6rem;
  min-width: 3rem;
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  cursor: pointer;

  &:hover {
    color: var(--ext-ink);
  }

  &.active {
    background: var(--ext-panel-raised);
    color: var(--ext-gold);
  }
}

.modsFooter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-4);
  margin-top: var(--ext-space-2);
}

.quietToggle {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}

.collapseBtn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-inline-start: auto;
  padding: 0.125rem 0.375rem;
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  cursor: pointer;

  &:hover {
    background: var(--ext-hover);
    color: var(--ext-gold);
  }
}
</style>
