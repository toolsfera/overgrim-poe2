<template>
  <div class="ext-st">
    <div class="ext-parts">
      <section class="ext-part">
        <h4>{{ t("game_search.tester.your_item") }}</h4>
        <p>{{ t("game_search.tester.hint") }}</p>
        <label class="ext-st__field">
          <span>{{ t("game_search.tester.search") }}</span>
          <AppInput
            :model-value="search"
            class="ext-st__mono"
            @input="onSearch"
          />
        </label>
        <label class="ext-st__field">
          <span>{{ t("game_search.tester.item") }}</span>
          <textarea
            v-model="item"
            class="ext-input ext-st__item"
            rows="12"
            :placeholder="t('game_search.tester.item_placeholder')"
          />
        </label>
      </section>
      <section class="ext-part" data-tone="soft" role="status">
        <template v-if="result">
          <h4 class="ext-st__verdict" :data-ok="result.ok">
            {{
              result.ok
                ? t("game_search.tester.match")
                : t("game_search.tester.no_match")
            }}
          </h4>
          <table class="ext-table">
            <thead>
              <tr>
                <th></th>
                <th>{{ t("game_search.tester.term") }}</th>
                <th>{{ t("game_search.tester.where") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(term, i) in result.terms" :key="i">
                <td>
                  <AppIcon
                    class="ext-st__mark"
                    :data-ok="term.ok"
                    :name="term.ok ? 'check' : 'close'"
                    :title="
                      t(
                        term.ok
                          ? 'game_search.tester.term_ok'
                          : 'game_search.tester.term_no',
                      )
                    "
                  />
                </td>
                <td>
                  <code class="ext-st__mono">{{ term.raw }}</code>
                </td>
                <td class="ext-st__muted">{{ reason(term) }}</td>
              </tr>
            </tbody>
          </table>
        </template>
        <template v-else>
          <h4>{{ t("game_search.tester.answer") }}</h4>
          <p class="ext-st__muted">{{ t("game_search.tester.waiting") }}</p>
        </template>
      </section>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { testSearch, type TestedTerm } from "../../core/search/tester";
import { useExtI18n } from "../i18n";
import { AppIcon, AppInput } from "../components";

/** Confere uma busca contra o texto de um item colado (Ctrl+C no jogo). */
export default defineComponent({
  name: "ExtSearchTester",
  components: { AppIcon, AppInput },
  props: {
    search: { type: String, required: true },
  },
  emits: ["update:search"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const item = ref("");

    function onSearch(event: Event) {
      emit(
        "update:search",
        (event.target as HTMLInputElement | null)?.value ?? "",
      );
    }

    const result = computed(() =>
      props.search.trim() && item.value.trim()
        ? testSearch(props.search, item.value)
        : null,
    );

    function reason(term: TestedTerm): string {
      if (term.error) {
        return t("game_search.builder.errors.invalid-regex");
      }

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
  overflow: hidden;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-st__muted {
  color: var(--ext-muted);
}
.ext-st__field {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-st__mono {
  font-family: ui-monospace, Consolas, monospace;
  font-size: var(--ext-text-sm);
  overflow-wrap: anywhere;
}
.ext-st__item {
  resize: vertical;
}
.ext-st__mark {
  color: var(--ext-verdict-skip);
}
.ext-st__mark[data-ok="true"] {
  color: var(--ext-verdict-run);
}
.ext-st .ext-st__verdict {
  color: var(--ext-verdict-skip);
}
.ext-st .ext-st__verdict[data-ok="true"] {
  color: var(--ext-verdict-run);
}
</style>
