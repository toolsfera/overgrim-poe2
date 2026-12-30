<template>
  <section v-if="review" class="ext-theme charged-review">
    <div class="charged-review__heading">
      <strong>{{ t(`charged_item.verdict.${verdict}`) }}</strong>
      <span v-if="review.metrics.uses !== undefined">
        {{
          t("charged_item.full_uses", { count: number(review.metrics.uses) })
        }}
      </span>
    </div>

    <ul v-if="review.properties.length" class="charged-review__properties">
      <li v-for="line in review.properties" :key="line">{{ line }}</li>
    </ul>

    <ul
      v-if="review.mods.length || review.unknownMods.length"
      class="charged-review__mods"
    >
      <li v-for="(mod, index) in review.mods" :key="index">
        <AppIcon
          name="check"
          v-if="mod.useful"
          class="text-green-400"
          :data-tooltip-title="t('charged_item.useful_mod_title')"
          :title="t('charged_item.useful_mod')"
        />
        {{ mod.label
        }}<span v-if="mod.tier" class="charged-review__tier"
          >&nbsp;T{{ mod.tier }}</span
        >
      </li>
      <li v-for="line in review.unknownMods" :key="line">{{ line }}</li>
    </ul>

    <p class="charged-review__potential">{{ potential }}</p>

    <div v-if="review.key" class="charged-review__reference">
      <p>
        {{
          reference
            ? t("charged_item.equipped", { name: reference.name })
            : t("charged_item.no_reference")
        }}
      </p>
      <label
        v-if="charmReferences.length > 1"
        class="flex flex-wrap items-center gap-2"
      >
        {{ t("charged_item.reference_choice") }}
        <select
          :value="referenceKey"
          class="ext-select"
          @change="chooseReference"
        >
          <option
            v-for="saved in charmReferences"
            :key="saved.key"
            :value="saved.key"
          >
            {{ saved.name }}
          </option>
        </select>
      </label>
      <div class="charged-review__actions">
        <button
          v-if="!isReference"
          type="button"
          class="ext-link"
          @click="saveReference"
        >
          {{ t("charged_item.save_reference") }}
        </button>
        <button
          v-if="reference"
          type="button"
          class="ext-link"
          @click="clearReference"
        >
          {{ t("charged_item.clear_reference") }}
        </button>
      </div>
    </div>

    <div v-if="comparison" class="charged-review__comparison">
      <table v-if="comparison.rows.length" class="w-full">
        <thead>
          <tr>
            <th scope="col">{{ t("charged_item.property") }}</th>
            <th scope="col">{{ t("charged_item.current") }}</th>
            <th scope="col">{{ t("charged_item.candidate") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in comparison.rows" :key="row.key">
            <th scope="row">{{ t(`charged_item.metric.${row.key}`) }}</th>
            <td>{{ number(row.before) }}</td>
            <td
              :class="{
                'text-green-400': row.change > 0,
                'text-red-400': row.change < 0,
              }"
            >
              {{ number(row.after) }}
            </td>
          </tr>
        </tbody>
      </table>
      <details
        v-if="reference"
        :open="comparison.verdict === 'different_effect'"
      >
        <summary>
          {{ t("charged_item.reference_mods") }}
          <AppIcon name="chevron-down" class="ext-chevron" />
        </summary>
        <ul>
          <li v-for="line in reference.properties" :key="line">{{ line }}</li>
          <li v-for="(mod, index) in reference.mods" :key="index">
            {{ mod.label }}
          </li>
          <li v-for="line in reference.unknownMods" :key="line">{{ line }}</li>
        </ul>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed, ref } from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { ItemRarity, type ParsedItem } from "@/parser";
import {
  chargedItemOf,
  compareChargedItems,
  type ChargedItem,
} from "../../adapters/ee2-item/charged-item";
import { intlLocale, useExtI18n } from "../i18n";

const props = defineProps<{ item: ParsedItem }>();
const { t, locale } = useExtI18n();
const references = useToolStorage<Record<string, ChargedItem>>(
  "charged-items",
  {},
);
const review = computed(() => chargedItemOf(props.item));
const selectedCharm = ref<string>();
const charmReferences = computed(() =>
  review.value?.charm
    ? Object.values(references.value).filter((item) => item.charm)
    : [],
);
const referenceKey = computed(() => {
  const key = review.value?.key;

  if (!review.value?.charm) {
    return key;
  }

  if (selectedCharm.value && references.value[selectedCharm.value]) {
    return selectedCharm.value;
  }

  if (key && references.value[key]) {
    return key;
  }

  return charmReferences.value[0]?.key;
});
const reference = computed(() =>
  referenceKey.value ? references.value[referenceKey.value] : undefined,
);
const isReference = computed(
  () =>
    reference.value &&
    JSON.stringify(review.value) === JSON.stringify(reference.value),
);
const comparison = computed(() =>
  reference.value && review.value && !isReference.value
    ? compareChargedItems(reference.value, review.value)
    : undefined,
);
const verdict = computed(() => {
  if (comparison.value) {
    return comparison.value.verdict;
  }

  if (isReference.value) {
    return "equipped";
  }

  if (review.value?.unique) {
    return "unique";
  }

  return review.value?.mods.some((mod) => mod.useful) ? "useful" : "check";
});

const potential = computed(() => {
  const item = review.value;

  if (!item) {
    return "";
  }

  if (item.unique) {
    return t("charged_item.potential.unique");
  }

  if (!item.craftable) {
    return t("charged_item.potential.locked");
  }

  if (props.item.rarity === ItemRarity.Normal) {
    return t("charged_item.potential.normal");
  }

  if (item.openAffixes === undefined) {
    return t("charged_item.potential.unknown");
  }

  if (item.openAffixes === 0) {
    return t("charged_item.potential.full");
  }

  return t("charged_item.potential.open");
});

const formatter = computed(
  () =>
    new Intl.NumberFormat(intlLocale(locale.value), {
      maximumFractionDigits: 2,
    }),
);

function number(value: number) {
  return formatter.value.format(value);
}

function saveReference() {
  const item = review.value;

  if (!item?.key) {
    return;
  }

  references.value = { ...references.value, [item.key]: item };

  if (item.charm) {
    selectedCharm.value = item.key;
  }
}

function chooseReference(event: Event) {
  selectedCharm.value = (event.target as HTMLSelectElement).value;
}

function clearReference() {
  const key = referenceKey.value;

  if (key) {
    Reflect.deleteProperty(references.value, key);
  }
}
</script>

<style scoped>
.charged-review {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  font-size: 0.85rem;
}
.charged-review__properties {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-4);
}
.charged-review__heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-3);
  color: var(--ext-gold);
}
.charged-review__reference,
.charged-review__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.charged-review__reference {
  justify-content: space-between;
  overflow-wrap: anywhere;
}
.charged-review__reference label,
.charged-review__reference select {
  max-width: 100%;
}
.charged-review__actions {
  margin-inline-start: auto;
}
.charged-review__tier,
.charged-review__reference p,
.charged-review__potential {
  color: var(--ext-muted);
}
.charged-review__comparison {
  display: grid;
  gap: var(--ext-space-2);
}
.charged-review th {
  text-align: left;
  font-weight: 500;
}
.charged-review th:not(:first-child),
.charged-review td {
  padding-inline-start: var(--ext-space-2);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.charged-review summary {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  width: fit-content;
  list-style: none;
  cursor: pointer;
}
</style>
