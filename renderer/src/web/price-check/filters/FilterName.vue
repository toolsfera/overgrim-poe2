<template>
  <div class="filter-name">
    <button
      type="button"
      class="filter-name__btn min-w-0 overflow-hidden text-ellipsis"
      :data-active="showAsActive || undefined"
      :title="filters.searchRelaxed ? msg.search.toggle_scope_hint : undefined"
      @click="toggleAccuracy"
    >
      <span class="filter-name__dot" aria-hidden="true" />
      <span class="min-w-0 truncate">{{ label }}</span>
    </button>
    <button
      v-if="filters.corrupted"
      type="button"
      class="filter-name__corrupt shrink-0"
      :data-corrupted="filters.corrupted.value || undefined"
      :title="msg.search.toggle_corrupt_hint"
      @click="toggleCorrupted"
    >
      <span class="filter-name__dot" aria-hidden="true" />
      <span v-if="!filters.corrupted.value">{{ t("item.not_corrupted") }}</span>
      <span v-else-if="filters.corrupted.twice">{{
        t("item.twice_corrupted")
      }}</span>
      <span v-else>{{ t("item.corrupted") }}</span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed } from "vue";
import { useI18n } from "vue-i18n";
import type { ParsedItem } from "@/parser";
import type { ItemFilters } from "./interfaces";
import { CATEGORY_TO_TRADE_ID } from "../trade/pathofexile-trade";
import { usePricingMessages } from "@/ext/ui/pricing/pricing-messages"; // [ext]

export default defineComponent({
  name: "FilterName",
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
  },
  setup(props) {
    const { t } = useI18n();
    const msg = usePricingMessages(); // [ext]

    const label = computed(() => {
      const { filters } = props;
      const activeSearch =
        filters.searchRelaxed && !filters.searchRelaxed.disabled
          ? filters.searchRelaxed
          : filters.searchExact;

      if (activeSearch.name) {
        return activeSearch.name;
      }
      if (activeSearch.baseType) {
        return activeSearch.baseType;
      }
      if (activeSearch.category) {
        const tradeId = CATEGORY_TO_TRADE_ID.get(activeSearch.category)!;
        return t("item_category.prop", [
          t(`item_category.${tradeId.replace(".", "_")}`),
        ]);
      }

      return "??? Report if you see this text";
    });

    const showAsActive = computed(() => {
      const { filters } = props;
      return filters.searchRelaxed?.disabled;
    });

    function toggleAccuracy() {
      const { filters } = props;
      if (filters.searchRelaxed) {
        filters.searchRelaxed.disabled = !filters.searchRelaxed.disabled;
      }
    }

    function toggleCorrupted() {
      const { filters } = props;
      if (filters.corrupted) {
        filters.corrupted.value = !filters.corrupted.value;
      }
    }

    return {
      t,
      msg, // [ext]
      label,
      showAsActive,
      toggleAccuracy,
      toggleCorrupted,
    };
  },
});
</script>

<style scoped>
.filter-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  line-height: 1.2;
  white-space: nowrap;
}
.filter-name__btn,
.filter-name__corrupt {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: var(--ext-control-sm);
  padding: 0 var(--ext-control-sm-pad);
  border-radius: var(--ext-radius);
  font-size: var(--ext-control-sm-text);
  cursor: pointer;
  transition:
    border-color 120ms,
    background-color 120ms,
    color 120ms;
}
.filter-name__dot {
  flex: none;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: var(--ext-gold);
}
.filter-name__btn {
  border: 1px solid color-mix(in srgb, var(--ext-gold) 45%, var(--ext-line));
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.filter-name__btn:hover,
.filter-name__btn[data-active="true"] {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.filter-name__corrupt {
  margin-inline-start: auto;
  border: 1px solid color-mix(in srgb, var(--ext-gold) 35%, var(--ext-line));
  background: color-mix(in srgb, var(--ext-gold) 7%, var(--ext-well));
  color: var(--ext-ink);
}
.filter-name__corrupt .filter-name__dot {
  background: color-mix(in srgb, var(--ext-gold) 55%, transparent);
}
.filter-name__corrupt:hover {
  border-color: var(--ext-gold);
}
.filter-name__corrupt[data-corrupted="true"] {
  border-color: color-mix(in srgb, var(--ext-verdict-skip) 55%, transparent);
  background: color-mix(in srgb, var(--ext-verdict-skip) 10%, var(--ext-well));
  color: var(--ext-verdict-skip);
}
.filter-name__corrupt[data-corrupted="true"] .filter-name__dot {
  background: var(--ext-verdict-skip);
}
</style>
