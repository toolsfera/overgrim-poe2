<template>
  <section class="ext-st">
    <p class="ext-st__muted">{{ t("game_search.tester.hint") }}</p>
    <label class="ext-st__field">
      <span>{{ t("game_search.tester.search") }}</span>
      <ExtInput :model-value="search" class="ext-st__mono" @input="onSearch" />
    </label>
    <label class="ext-st__field">
      <span>{{ t("game_search.tester.item") }}</span>
      <textarea
        v-model="item"
        class="ext-input ext-st__item"
        rows="6"
        :placeholder="t('game_search.tester.item_placeholder')"
      />
    </label>
    <div v-if="result" class="ext-st__result" role="status">
      <p
        class="ext-st__verdict"
        :class="result.ok ? 'ext-st__verdict--ok' : 'ext-st__verdict--no'"
      >
        {{
          result.ok
            ? t("game_search.tester.match")
            : t("game_search.tester.no_match")
        }}
      </p>
      <ul class="ext-st__terms">
        <li v-for="(term, i) in result.terms" :key="i">
          <span :class="term.ok ? 'ext-st__ok' : 'ext-st__no'">{{
            term.ok
              ? t("game_search.tester.term_ok")
              : t("game_search.tester.term_no")
          }}</span>
          <code class="ext-st__mono">{{ term.raw }}</code>
          <span class="ext-st__why">{{ reason(term) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { testSearch, type TestedTerm } from "../../core/search/tester";
import { useExtI18n } from "../i18n";
import { ExtInput } from "../components";

/** Confere uma busca contra o texto de um item colado (Ctrl+C no jogo). */
export default defineComponent({
  name: "ExtSearchTester",
  components: { ExtInput },
  props: {
    search: { type: String, required: true },
  },
  emits: ["update:search"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const item = ref("");
    function onSearch(e: Event) {
      emit("update:search", (e.target as HTMLInputElement | null)?.value ?? "");
    }
    const result = computed(() =>
      props.search.trim() && item.value.trim()
        ? testSearch(props.search, item.value)
        : null,
    );
    function reason(term: TestedTerm): string {
      if (term.error) return t("game_search.builder.errors.invalid-regex");
      if (term.negate) {
        return term.match
          ? t("game_search.tester.found_excluded", [term.match])
          : t("game_search.tester.not_found_ok");
      }
      return term.match
        ? t("game_search.tester.found", [term.match])
        : t("game_search.tester.not_found");
    }
    return { t, item, result, reason, onSearch };
  },
});
</script>

<style scoped>
.ext-st {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-st__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-st__field {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  margin-top: var(--ext-space-2);
  color: var(--ext-ink);
}
.ext-st__mono {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.8125rem;
}
.ext-st__item {
  resize: vertical;
  font-size: 0.8125rem;
}
.ext-st__result {
  margin-top: var(--ext-space-2);
}
.ext-st__verdict {
  margin: 0 0 var(--ext-space-1);
  font-family: var(--ext-font-display);
}
.ext-st__verdict--ok,
.ext-st__ok {
  color: var(--ext-verdict-run);
}
.ext-st__verdict--no,
.ext-st__no {
  color: var(--ext-verdict-skip);
}
.ext-st__terms {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-st__terms li {
  display: grid;
  grid-template-columns: 4rem minmax(0, 18rem) minmax(0, 1fr);
  gap: var(--ext-space-2);
  align-items: baseline;
  padding: 0.125rem 0;
}
.ext-st__terms code {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-st__why {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
