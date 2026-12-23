<template>
  <section class="ext-sb">
    <p class="ext-sb__muted">{{ t("game_search.builder.hint") }}</p>

    <div class="ext-sb__add">
      <div class="ext-sb__picker">
        <ExtInput
          v-model="query"
          type="search"
          :placeholder="t('game_search.builder.find_stat')"
          :aria-label="t('game_search.builder.find_stat')"
          @keydown.enter.prevent="addFirst"
        />
        <ul v-if="found.length" class="ext-sb__found">
          <li v-for="s in found" :key="s.ref + s.text">
            <button type="button" @click="addStat(s.ref)">
              {{ display(s.text) }}
            </button>
          </li>
        </ul>
        <p v-else-if="query.trim()" class="ext-sb__muted">
          {{ t("game_search.builder.no_stat") }}
        </p>
      </div>
      <ExtButton
        icon="plus"
        @click="add('text')"
        :label="t('game_search.builder.add_text')"
      />
      <ExtButton
        icon="plus"
        @click="add('regex')"
        :label="t('game_search.builder.add_regex')"
      />
    </div>

    <ol v-if="rows.length" class="ext-sb__terms">
      <li v-for="(row, i) in rows" :key="i" class="ext-sb__term">
        <ExtSelect
          :model-value="row.term.role"
          :aria-label="t('game_search.builder.role')"
          @change="setRole(i, $event)"
        >
          <option value="all">{{ t("game_search.builder.roles.all") }}</option>
          <option value="any">{{ t("game_search.builder.roles.any") }}</option>
          <option value="none">
            {{ t("game_search.builder.roles.none") }}
          </option>
        </ExtSelect>
        <span class="ext-sb__kind">{{
          t(`game_search.builder.kinds.${row.term.kind}`)
        }}</span>
        <span class="ext-sb__value">
          <template v-if="row.term.kind === 'stat'">
            <template v-if="row.stat && row.oneNumber">
              <span>{{ row.before }}</span>
              <ExtInput
                :model-value="row.term.min ?? ''"
                class="ext-sb__num"
                type="number"
                min="0"
                :placeholder="t('game_search.builder.any_value')"
                :aria-label="t('game_search.min_of', [display(row.stat)])"
                @input="setMin(i, $event)"
              />
              <span>{{ row.after }}</span>
            </template>
            <span v-else-if="row.stat">{{ display(row.stat) }}</span>
            <span v-else class="ext-sb__error">{{
              t("game_search.builder.errors.missing-stat")
            }}</span>
          </template>
          <ExtInput
            v-else
            :model-value="row.term.value"
            class="ext-sb__text"
            :class="{ 'ext-sb__mono': row.term.kind === 'regex' }"
            :placeholder="t(`game_search.builder.placeholder.${row.term.kind}`)"
            :aria-label="t(`game_search.builder.kinds.${row.term.kind}`)"
            @input="setValue(i, $event)"
          />
          <span
            v-if="!row.result.ok && row.result.error !== 'missing-stat'"
            class="ext-sb__error"
            >{{ t(`game_search.builder.errors.${row.result.error}`) }}</span
          >
        </span>
        <button
          type="button"
          class="ext-link"
          :aria-label="t('game_search.builder.remove_term')"
          @click="removeAt(i)"
        >
          ×
        </button>
      </li>
    </ol>
    <p v-else class="ext-sb__muted">{{ t("game_search.builder.empty") }}</p>

    <div v-if="rows.length" class="ext-sb__bar">
      <button type="button" class="ext-link" @click="$emit('update:terms', [])">
        {{ t("game_search.builder.clear") }}
      </button>
    </div>

    <SearchResult
      v-if="rows.length"
      :text="search"
      :limit="limit"
      :name="name"
      @save="$emit('save', { ...$event, terms })"
      @test="$emit('test', $event)"
    />
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, ref, type PropType } from "vue";
import {
  buildFromTerms,
  termFragment,
  type BuilderTerm,
} from "../../core/search/builder";
import { findStats, resolveStatText } from "../../adapters/ee2-data/stat-index";
import { useExtI18n } from "../i18n";
import SearchResult from "./SearchResult.vue";
import { ExtButton, ExtInput, ExtSelect } from "../components";

function fieldValue(e: Event): string {
  const target = e.target as HTMLInputElement | HTMLSelectElement | null;
  return target?.value ?? "";
}

const ROLES = new Set<BuilderTerm["role"]>(["all", "any", "none"]);

/**
 * Montador livre: a pessoa junta termos (mod do jogo com mínimo, texto ou regex)
 * e escolhe o papel de cada um. Os termos são do pai (v-model:terms), para a
 * busca salva poder voltar aqui para edição.
 */
export default defineComponent({
  name: "ExtSearchBuilder",
  components: { ExtButton, ExtInput, ExtSelect, SearchResult },
  props: {
    terms: { type: Array as PropType<BuilderTerm[]>, required: true },
    limit: { type: Number, required: true },
    /** Nome da busca salva em edição, para salvar por cima. */
    name: { type: String, default: "" },
  },
  emits: ["update:terms", "save", "test"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const query = ref("");
    const found = computed(() => findStats(query.value));

    const rows = computed(() =>
      props.terms.map((term) => {
        const resolved =
          term.kind === "stat" ? resolveStatText(term.value) : undefined;
        const parts = resolved?.text.split("#") ?? [];
        return {
          term,
          stat: resolved?.text,
          oneNumber: parts.length === 2,
          before: parts[0]?.trim() ?? "",
          after: parts[1]?.trim() ?? "",
          result: termFragment(term, resolveStatText),
        };
      }),
    );
    const search = computed(() =>
      buildFromTerms(
        rows.value.flatMap((r) =>
          r.result.ok
            ? [{ role: r.term.role, fragment: r.result.fragment }]
            : [],
        ),
      ),
    );

    function change(next: BuilderTerm[]) {
      emit("update:terms", next);
    }
    function patch(i: number, update: Partial<BuilderTerm>) {
      change(props.terms.map((t, j) => (j === i ? { ...t, ...update } : t)));
    }
    function add(kind: BuilderTerm["kind"], value = "") {
      change([...props.terms, { kind, role: "all", value }]);
    }
    function addStat(ref: string) {
      add("stat", ref);
      query.value = "";
    }

    return {
      t,
      query,
      found,
      rows,
      search,
      display: (text: string) => text.replace(/#/g, "X"),
      add,
      addStat,
      addFirst() {
        if (found.value.length) addStat(found.value[0].ref);
      },
      setRole(i: number, e: Event) {
        const role = fieldValue(e) as BuilderTerm["role"];
        if (ROLES.has(role)) patch(i, { role });
      },
      setValue: (i: number, e: Event) => patch(i, { value: fieldValue(e) }),
      setMin(i: number, e: Event) {
        const n = Number.parseInt(fieldValue(e), 10);
        patch(i, { min: Number.isFinite(n) && n >= 0 ? n : undefined });
      },
      removeAt: (i: number) => change(props.terms.filter((_, j) => j !== i)),
    };
  },
});
</script>

<style scoped>
.ext-sb__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-sb__add {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0;
}
.ext-sb__picker {
  flex: 1 1 24rem;
  display: flex;
  flex-direction: column;
}
.ext-sb__found {
  margin: var(--ext-space-1) 0 0;
  padding: var(--ext-space-1) 0;
  list-style: none;
  max-height: 14rem;
  overflow-y: auto;
  background: var(--ext-bg);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-sb__found button {
  display: block;
  width: 100%;
  padding: 0.125rem var(--ext-space-2);
  text-align: left;
  color: var(--ext-ink);
}
.ext-sb__found button:hover,
.ext-sb__found button:focus-visible {
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
  outline: none;
}
.ext-sb__terms {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-sb__term {
  display: grid;
  grid-template-columns: 10rem 5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-sb__kind {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-sb__value {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  color: var(--ext-ink);
}
.ext-sb__num {
  width: 5rem;
}
.ext-sb__text {
  flex: 1 1 16rem;
}
.ext-sb__mono {
  font-family: ui-monospace, Consolas, monospace;
}
.ext-sb__error {
  color: var(--ext-verdict-skip);
  font-size: 0.8125rem;
}
.ext-sb__bar {
  margin-top: var(--ext-space-1);
}
</style>
