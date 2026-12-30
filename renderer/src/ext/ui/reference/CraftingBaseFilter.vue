<template>
  <section class="ext-craft-filter">
    <p class="ext-craft-filter__muted">
      {{ t("reference.bases.crafting.instructions") }}
    </p>
    <div class="ext-craft-filter__controls">
      <label class="ext-craft-filter__level">
        <span>{{ t("reference.bases.crafting.item_level") }}</span>
        <AppInput
          type="number"
          min="1"
          max="100"
          step="1"
          :model-value="itemLevel"
          @input="updateLevel"
        />
      </label>
      <AppButton
        v-if="canAddSuggested"
        @click="$emit('addSuggested')"
        :label="t('reference.bases.crafting.add_suggested')"
      />
      <span class="ext-craft-filter__muted">
        {{ t("reference.bases.crafting.count", selected.length) }}
      </span>
      <button
        v-if="selected.length"
        type="button"
        class="ext-link"
        @click="$emit('clear')"
      >
        {{ t("reference.bases.crafting.clear") }}
      </button>
    </div>

    <AppCollapsible
      v-if="selected.length"
      :label="t('reference.bases.crafting.review')"
    >
      <ul class="ext-craft-filter__names">
        <li v-for="name in selected" :key="name">
          <span>{{ localItemName(name) }}</span>
          <button
            type="button"
            class="ext-link"
            :aria-label="
              t('reference.bases.crafting.remove', {
                name: localItemName(name),
              })
            "
            @click="$emit('remove', name)"
          >
            <AppIcon name="close" />
          </button>
        </li>
      </ul>
    </AppCollapsible>

    <div class="ext-craft-filter__controls">
      <AppButton
        :disabled="!filter"
        @click="copyFilter"
        :label="t('reference.bases.crafting.copy')"
      />
      <AppButton
        :disabled="!filter"
        @click="downloadFilter"
        :label="t('reference.bases.crafting.download')"
      />
      <span v-if="copyStatus" role="status" class="ext-craft-filter__muted">{{
        copyStatus
      }}</span>
    </div>
    <AppCollapsible
      v-if="filter"
      :open="copyFailed"
      :label="t('reference.bases.crafting.preview')"
    >
      <textarea
        class="ext-input ext-craft-filter__preview"
        :value="filter"
        rows="8"
        :aria-label="t('reference.bases.crafting.preview')"
        readonly
      />
    </AppCollapsible>
    <ContextualAi topic="bases" :context="context" :subject="subject" />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { localItemName } from "../../adapters/ee2-data/crafting-text";
import { craftingBaseFilter } from "../../core/reference/crafting-bases";
import ContextualAi from "../ai/ContextualAi.vue";
import { useExtI18n } from "../i18n";
import { AppButton, AppCollapsible, AppIcon, AppInput } from "../components";

const props = defineProps<{
  selected: string[];
  itemLevel: number | "";
  canAddSuggested: boolean;
  context: object | null;
  subject: string;
}>();
const emit = defineEmits<{
  (event: "update:itemLevel", value: number | ""): void;
  (event: "addSuggested" | "clear"): void;
  (event: "remove", name: string): void;
}>();
const { t } = useExtI18n();
const filter = computed(() =>
  craftingBaseFilter(props.selected, props.itemLevel),
);
const copyStatus = ref("");
const copyFailed = ref(false);

watch(filter, () => {
  copyStatus.value = "";
  copyFailed.value = false;
});

function updateLevel(event: Event) {
  const input = event.target as HTMLInputElement;
  emit("update:itemLevel", input.value === "" ? "" : input.valueAsNumber);
}

async function copyFilter() {
  if (!filter.value) {
    return;
  }

  try {
    await navigator.clipboard.writeText(filter.value);
    copyStatus.value = t("reference.bases.crafting.copied");
    copyFailed.value = false;
  } catch {
    copyStatus.value = t("reference.bases.crafting.copy_error");
    copyFailed.value = true;
  }
}

function downloadFilter() {
  if (!filter.value) {
    return;
  }

  const url = URL.createObjectURL(
    new Blob([filter.value], { type: "text/plain" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "overgrim-crafting-bases.filter";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<style scoped>
.ext-craft-filter {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
  background: var(--ext-panel-raised);
}
.ext-craft-filter__controls,
.ext-craft-filter__level,
.ext-craft-filter__names li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-craft-filter__level .ext-inputbox {
  width: 5rem;
}
.ext-craft-filter__muted {
  color: var(--ext-muted);
}
.ext-craft-filter__names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin-top: var(--ext-space-1);
}
.ext-craft-filter__preview {
  width: 100%;
  margin-top: var(--ext-space-2);
  font-family: monospace;
}
</style>
