<template>
  <form class="lf-base-form" @submit.prevent="save">
    <label class="lf-base-form__field lf-base-form__search">
      <span>{{ t("loot_filter.highlights.base") }}</span>
      <AppInput
        ref="searchInput"
        :model-value="query"
        type="search"
        :placeholder="t('loot_filter.highlights.search')"
        @update:model-value="search($event)"
      />
    </label>
    <label class="lf-base-form__field">
      <span>{{ t("loot_filter.highlights.purpose") }}</span>
      <AppSelect v-model="purpose">
        <option v-for="value in PURPOSES" :key="value" :value="value">
          {{ t(`loot_filter.highlights.${value}`) }}
        </option>
      </AppSelect>
    </label>
    <label class="lf-base-form__field lf-base-form__level">
      <span>{{ t("loot_filter.highlights.min_level") }}</span>
      <AppInput
        v-model.number="minItemLevel"
        type="number"
        min="1"
        max="100"
        step="1"
        required
      />
    </label>
    <div class="lf-base-form__buttons">
      <AppButton
        type="submit"
        :disabled="!selected || !isCraftingItemLevel(minItemLevel)"
        :label="
          t(
            exists
              ? 'loot_filter.highlights.update'
              : 'loot_filter.highlights.add',
          )
        "
      />
      <button class="ext-link" type="button" @click="emit('close')">
        {{ t("loot_filter.highlights.close_form") }}
      </button>
    </div>
    <ul v-if="matches.length" class="lf-base-form__matches">
      <li v-for="option in matches" :key="option.baseType">
        <button type="button" class="ext-link" @click="pick(option)">
          {{ option.name }}
        </button>
      </li>
    </ul>
    <p v-else-if="searching" role="status" class="lf-base-form__matches">
      {{ t("loot_filter.highlights.no_results") }}
    </p>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import type {
  HighlightPurpose,
  PersonalHighlight,
} from "../../core/loot-filter/types";
import { isCraftingItemLevel } from "../../core/reference/crafting-bases";
import { useExtI18n } from "../i18n";
import type { BaseChoice } from "./base-catalog";
import { AppButton, AppInput, AppSelect } from "../components";

const PURPOSES: HighlightPurpose[] = ["build", "craft", "market"];

const props = defineProps<{
  catalog: BaseChoice[];
  entries: PersonalHighlight[];
  /** Destaque a editar; `null` = novo. */
  editing: PersonalHighlight | null;
}>();
const emit = defineEmits<{
  (event: "save", entry: PersonalHighlight): void;
  (event: "close"): void;
}>();
const { t } = useExtI18n();

const query = ref("");
const searchInput = ref<HTMLInputElement>();
const selected = ref<BaseChoice | null>(null);
const purpose = ref<HighlightPurpose>("build");
const minItemLevel = ref<number | "">(1);
const exists = computed(() =>
  props.entries.some((entry) => entry.baseType === selected.value?.baseType),
);
const searching = computed(
  () => !selected.value && query.value.trim().length > 0,
);

function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

const matches = computed(() => {
  if (!searching.value) {
    return [];
  }

  const term = fold(query.value);
  return props.catalog
    .filter(
      (base) =>
        fold(base.name).includes(term) || fold(base.baseType).includes(term),
    )
    .slice(0, 8);
});

function search(text: string) {
  query.value = text;
  selected.value = null;
}

function pick(option: BaseChoice) {
  const saved = props.entries.find(
    (entry) => entry.baseType === option.baseType,
  );
  selected.value = option;
  query.value = option.name;

  if (saved) {
    purpose.value = saved.purpose;
    minItemLevel.value = saved.minItemLevel;
  }
}

watch(
  () => props.editing,
  (entry) => {
    if (entry) {
      pick({ ...entry, name: localizedBaseName(entry.baseType) });
    }

    searchInput.value?.focus();
  },
  { immediate: true },
);
onMounted(() => searchInput.value?.focus());

function save() {
  const choice = selected.value;
  const level = minItemLevel.value;

  if (!choice || !isCraftingItemLevel(level)) {
    return;
  }

  emit("save", {
    baseType: choice.baseType,
    itemClass: choice.itemClass,
    purpose: purpose.value,
    minItemLevel: level,
  });
  search("");
}
</script>

<style scoped>
.lf-base-form {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.lf-base-form__field {
  display: grid;
  gap: var(--ext-space-1);
}
.lf-base-form__field > span,
p.lf-base-form__matches {
  color: var(--ext-muted);
  font-size: 0.85em;
}
.lf-base-form__search {
  flex: 1 1 14rem;
}
.lf-base-form__level .ext-inputbox {
  width: 7rem;
}
.lf-base-form__buttons {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.lf-base-form__matches {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
