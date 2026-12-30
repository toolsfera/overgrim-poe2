<template>
  <section class="ext-sb">
    <p class="ext-sb__muted">{{ t("game_search.builder.hint") }}</p>

    <div class="ext-sb__add">
      <div class="ext-sb__picker">
        <AppInput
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
      <AppButton
        icon="plus"
        @click="add('text')"
        :label="t('game_search.builder.add_text')"
      />
      <AppButton
        icon="plus"
        @click="add('regex')"
        :label="t('game_search.builder.add_regex')"
      />
    </div>

    <div class="ext-sb__cols">
      <section
        v-for="column in columns"
        :key="column.role"
        class="ext-sb__col"
        :data-role="column.role"
        :data-over="dragging !== null || undefined"
        @dragover.prevent
        @drop.prevent="drop(column.role)"
      >
        <h4>
          {{ t(`game_search.builder.roles.${column.role}`) }}
          <small>{{
            t(`game_search.builder.role_notes.${column.role}`)
          }}</small>
        </h4>
        <div v-for="row in column.rows" :key="row.i" class="ext-sb__term">
          <!-- Só a alça arrasta: puxar o cartão inteiro atrapalharia marcar o texto do campo. -->
          <span
            class="ext-sb__kind"
            draggable="true"
            :title="t('game_search.builder.drag')"
            @dragstart="dragging = row.i"
            @dragend="dragging = null"
            >{{ t(`game_search.builder.kinds.${row.term.kind}`) }}</span
          >
          <span class="ext-sb__value">
            <template v-if="row.term.kind === 'stat'">
              <template v-if="row.stat && row.oneNumber">
                <span>{{ row.before }}</span>
                <AppInput
                  :model-value="row.term.min ?? ''"
                  class="ext-sb__num"
                  type="number"
                  min="0"
                  :placeholder="t('game_search.builder.any_value')"
                  :aria-label="t('game_search.min_of', [display(row.stat)])"
                  @input="setMin(row.i, $event)"
                />
                <span>{{ row.after }}</span>
              </template>
              <span v-else-if="row.stat">{{ display(row.stat) }}</span>
              <span v-else class="ext-sb__error">{{
                t("game_search.builder.errors.missing-stat")
              }}</span>
            </template>
            <AppInput
              v-else
              :model-value="row.term.value"
              class="ext-sb__text"
              :class="{ 'ext-sb__mono': row.term.kind === 'regex' }"
              :placeholder="
                t(`game_search.builder.placeholder.${row.term.kind}`)
              "
              :aria-label="t(`game_search.builder.kinds.${row.term.kind}`)"
              @input="setValue(row.i, $event)"
            />
            <span
              v-if="!row.result.ok && row.result.error !== 'missing-stat'"
              class="ext-sb__error"
              >{{ t(`game_search.builder.errors.${row.result.error}`) }}</span
            >
          </span>
          <AppSelect
            :model-value="row.term.role"
            :aria-label="t('game_search.builder.role')"
            :title="t('game_search.builder.role')"
            @change="setRole(row.i, $event)"
          >
            <option v-for="role in ROLES" :key="role" :value="role">
              {{ t(`game_search.builder.roles.${role}`) }}
            </option>
          </AppSelect>
          <AppButton
            small
            icon-only
            variant="ghost"
            icon="close"
            :label="t('game_search.builder.remove_term')"
            @click="removeAt(row.i)"
          />
        </div>
        <p class="ext-sb__drop">{{ t("game_search.builder.drop") }}</p>
      </section>
    </div>
    <AppButton
      v-if="terms.length"
      class="ext-sb__clear"
      small
      variant="ghost"
      icon="close"
      :label="t('game_search.builder.clear')"
      @click="$emit('update:terms', [])"
    />
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, ref, type PropType } from "vue";
import { termFragment, type BuilderTerm } from "../../core/search/builder";
import { findStats, resolveStatText } from "../../adapters/ee2-data/stat-index";
import { useExtI18n } from "../i18n";
import { AppButton, AppInput, AppSelect } from "../components";

function fieldValue(event: Event): string {
  const target = event.target as HTMLInputElement | HTMLSelectElement | null;
  return target?.value ?? "";
}

const ROLES: readonly BuilderTerm["role"][] = ["all", "any", "none"];

/**
 * Montador livre: a pessoa junta termos (mod do jogo com mínimo, texto ou regex)
 * e escolhe o papel de cada um. Os termos são do pai (v-model:terms), para a
 * busca salva poder voltar aqui para edição.
 */
export default defineComponent({
  name: "ExtSearchBuilder",
  components: { AppButton, AppInput, AppSelect },
  props: {
    terms: { type: Array as PropType<BuilderTerm[]>, required: true },
  },
  emits: ["update:terms"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const query = ref("");
    const found = computed(() => findStats(query.value));

    const rows = computed(() =>
      props.terms.map((term, i) => {
        const resolved =
          term.kind === "stat" ? resolveStatText(term.value) : undefined;
        const parts = resolved?.text.split("#") ?? [];
        return {
          i,
          term,
          stat: resolved?.text,
          oneNumber: parts.length === 2,
          before: parts[0]?.trim() ?? "",
          after: parts[1]?.trim() ?? "",
          result: termFragment(term, resolveStatText),
        };
      }),
    );
    /** Uma coluna por papel: o termo novo entra em "Precisa ter" e muda de coluna. */
    const columns = computed(() =>
      ROLES.map((role) => ({
        role,
        rows: rows.value.filter(({ term }) => term.role === role),
      })),
    );
    const dragging = ref<number | null>(null);

    function drop(role: BuilderTerm["role"]) {
      if (dragging.value !== null) {
        patch(dragging.value, { role });
      }

      dragging.value = null;
    }

    function change(next: BuilderTerm[]) {
      emit("update:terms", next);
    }

    function patch(i: number, update: Partial<BuilderTerm>) {
      change(
        props.terms.map((t, index) => (index === i ? { ...t, ...update } : t)),
      );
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
      ROLES,
      columns,
      dragging,
      drop,
      display: (text: string) => text.replace(/#/g, "X"),
      add,
      addStat,
      addFirst() {
        if (found.value.length) {
          addStat(found.value[0].ref);
        }
      },
      setRole(i: number, event: Event) {
        const role = fieldValue(event) as BuilderTerm["role"];

        if (ROLES.includes(role)) {
          patch(i, { role });
        }
      },
      setValue: (i: number, event: Event) =>
        patch(i, { value: fieldValue(event) }),
      setMin(i: number, event: Event) {
        const int = Number.parseInt(fieldValue(event), 10);
        patch(i, { min: Number.isFinite(int) && int >= 0 ? int : undefined });
      },
      removeAt: (i: number) =>
        change(props.terms.filter((_, index) => index !== i)),
    };
  },
});
</script>

<style scoped>
.ext-sb {
  display: grid;
  gap: var(--ext-space-3);
}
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
  padding: var(--ext-space-1) var(--ext-space-2);
  text-align: left;
  color: var(--ext-ink);
}
.ext-sb__found button:hover,
.ext-sb__found button:focus-visible {
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
  outline: none;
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
.ext-sb__cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-sb__col {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-sb__col h4 {
  margin: 0 0 var(--ext-space-1);
  color: var(--ext-verdict-run);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-sb__col[data-role="any"] h4 {
  color: var(--ext-verdict-caution);
}
.ext-sb__col[data-role="none"] h4 {
  color: var(--ext-verdict-skip);
}
.ext-sb__col h4 small {
  display: block;
  color: var(--ext-muted);
  font: var(--ext-text-sm) var(--ext-font-body);
}
.ext-sb__term {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-sb__term > .ext-sb__value {
  flex: 1 1 9rem;
  min-width: 0;
}
.ext-sb__kind {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  cursor: grab;
}
.ext-sb__drop {
  margin: 0;
  padding: var(--ext-space-2);
  border: 1px dashed var(--ext-line);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  text-align: center;
}
.ext-sb__col[data-over] .ext-sb__drop {
  border-color: var(--ext-gold);
  color: var(--ext-ink);
}
.ext-sb__clear {
  justify-self: start;
}
</style>
