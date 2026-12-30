<template>
  <div class="ext-gsearch">
    <div class="ext-gsearch__bar">
      <AppInput
        :model-value="modelValue"
        class="ext-gsearch__input"
        type="search"
        :placeholder="t('guides.search.placeholder')"
        :aria-label="t('guides.search.placeholder')"
        @input="onInput"
        @keydown.enter="save"
      />
      <AppButton
        :disabled="!canSave"
        :hint="isSaved ? t('guides.search.already_saved') : undefined"
        @click="save"
        :label="t('guides.search.save')"
      />
      <span v-if="query" class="ext-gsearch__count" aria-live="polite">
        {{ t("guides.search.count", [results]) }}
      </span>
    </div>
    <div v-if="saved.length" class="ext-gsearch__saved">
      <span class="ext-gsearch__label">{{ t("guides.search.saved") }}</span>
      <span v-for="q in saved" :key="q" class="ext-gsearch__chip">
        <button
          type="button"
          class="ext-gsearch__apply"
          :class="{ 'ext-gsearch__apply--on': q === query }"
          :aria-pressed="q === query"
          @click="apply(q)"
        >
          {{ q }}
        </button>
        <button
          type="button"
          class="ext-gsearch__remove"
          :aria-label="t('guides.search.remove', [q])"
          :title="t('guides.search.remove', [q])"
          @click="remove(q)"
        >
          ×
        </button>
      </span>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick } from "vue";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { useSavedSearches } from "../composables/use-saved-searches";
import { AppButton, AppInput } from "../components";

/**
 * Campo de busca dos guias com buscas salvas. Enter ou "Salvar busca" guarda o
 * texto; clicar numa busca salva aplica (de novo, limpa); o x apaga.
 */
export default defineComponent({
  name: "GuideSearch",
  components: { AppButton, AppInput },
  props: {
    /** Id do guia, chave das buscas salvas (`essences`, `omens`...). */
    guide: { type: String, required: true },
    modelValue: { type: String, required: true },
    /** Quantas linhas a busca atual mostra. */
    results: { type: Number, required: true },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const store = useSavedSearches(props.guide);
    const query = computed(() => props.modelValue.trim());
    const isSaved = computed(() => store.saved.value.includes(query.value));

    return {
      t,
      saved: store.saved,
      query,
      isSaved,
      canSave: computed(() => query.value !== "" && !isSaved.value),
      onInput(event: Event) {
        emit("update:modelValue", (event.target as HTMLInputElement).value);
      },
      async save() {
        // O texto vem de quem usa a busca, que só o devolve no próximo desenho.
        await nextTick();

        if (!query.value) {
          return;
        }

        store.save(query.value);
        showToast({ summary: t("toast.search_saved"), detail: query.value });
      },
      apply(text: string) {
        emit("update:modelValue", text === query.value ? "" : text);
      },
      remove(text: string) {
        store.remove(text);
      },
    };
  },
});
</script>

<style scoped>
.ext-gsearch {
  flex: 1 1 24rem;
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-gsearch__bar {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-gsearch__input {
  flex: 1 1 24rem;
  min-width: 10rem;
}
.ext-gsearch__count,
.ext-gsearch__label {
  color: var(--ext-muted);
}
.ext-gsearch__saved {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-gsearch__chip {
  display: inline-flex;
  align-items: stretch;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
}
.ext-gsearch__apply,
.ext-gsearch__remove {
  padding: 0 var(--ext-space-2);
  color: var(--ext-ink);
}
.ext-gsearch__apply:hover,
.ext-gsearch__remove:hover {
  color: var(--ext-gold);
}
.ext-gsearch__apply--on {
  color: var(--ext-gold);
  box-shadow: inset 0 -2px 0 var(--ext-gold);
}
.ext-gsearch__remove {
  border-left: 1px solid var(--ext-line);
  color: var(--ext-muted);
}
</style>
