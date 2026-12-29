<template>
  <ExtWidgetLayout class="ext-theme ext-ess">
    <template #header>
      <ExtBanner
        art="essences"
        :title="t('crafting.essences.name')"
        :intro="t('crafting.essences.intro')"
      />
      <GameDataStale />
    </template>
    <template v-if="allRows.length" #toolbar>
      <GuideSearch v-model="query" guide="essences" :results="rows.length" />
      <SlotFilter v-model="slot" :groups="slotGroups" />
      <div class="ext-filters">
        <button
          v-if="prioritySlot"
          type="button"
          class="ext-chip ext-ess__prio"
          :aria-pressed="slot === prioritySlot.essenceSlot"
          @click="
            slot =
              slot === prioritySlot.essenceSlot ? '' : prioritySlot.essenceSlot
          "
        >
          {{
            t(
              slot === prioritySlot.essenceSlot
                ? "essences_priority.all_slots"
                : "essences_priority.filter_slot",
              [t(`build_checker.slot.${prioritySlot.gearSlot}`)],
            )
          }}
        </button>
        <span class="ext-total">{{
          t("crafting.essences.total", [families.length])
        }}</span>
      </div>
    </template>

    <ExtEmptyState
      v-if="allRows.length && !rows.length"
      scene="craft"
      :headline="t('empty_state.search_headline')"
      :title="t('guides.no_results', [query.trim()])"
      :description="t('empty_state.search_description')"
    >
      <ExtButton
        small
        variant="ghost"
        icon="close"
        :label="t('empty_state.clear_search')"
        @click="query = ''"
      />
    </ExtEmptyState>

    <p v-if="error" class="ext-ess__error">
      {{ t("crafting.essences.load_error", [error]) }}
    </p>
    <p v-else-if="slow" class="ext-ess__muted">
      {{ t("crafting.essences.loading") }}
    </p>

    <ExtCatalog v-if="slot && families.length" v-model:open="open">
      <table class="ext-table ext-table--stack ext-ess__table">
        <colgroup>
          <col class="ext-ess__col-family" />
          <col v-for="grade in GRADES" :key="grade" />
          <col class="ext-ess__col-grade" />
        </colgroup>
        <thead>
          <tr>
            <th>{{ t("crafting.essences.col_essence") }}</th>
            <th v-for="grade in GRADES" :key="grade">
              {{ t(`crafting.essences.grade.${grade}`) }}
            </th>
            <th>{{ t("crafting.essences.side") }}</th>
          </tr>
        </thead>
        <tbody
          v-for="block in familyBlocks"
          v-show="block.families.length"
          :key="block.key"
        >
          <tr v-if="block.title" class="ext-table__group">
            <th :colspan="GRADES.length + 2">
              {{ block.title }}
              <span class="ext-ess__muted">{{ block.hint }}</span>
            </th>
          </tr>
          <tr v-for="f in block.families" :key="f.id" v-bind="rowAttrs(f)">
            <th scope="row">
              <span class="ext-cell-name">
                <img v-if="f.icon" :src="f.icon" alt="" loading="lazy" />
                {{ f.name }}
              </span>
            </th>
            <td v-if="f.special" :colspan="GRADES.length">
              {{ here(f.rows[0]) }}
            </td>
            <template v-else>
              <td
                v-for="grade in GRADES"
                :key="grade"
                :data-label="t(`crafting.essences.grade.${grade}`)"
              >
                {{ here(f.rows.find((row) => row.grade === grade)) || "–" }}
              </td>
            </template>
            <td
              class="ext-ess__grade"
              :data-label="t('crafting.essences.side')"
            >
              {{ f.side && t(`crafting.essences.${f.side}`) }}
            </td>
          </tr>
        </tbody>
      </table>
      <template v-if="current" #sheet>
        <ExtSheetHead
          :image="current.icon"
          :title="current.name"
          :note="current.english"
        />
        <section class="ext-part" data-tone="goal">
          <h4>{{ slotList([slot]) }}</h4>
          <p>
            {{
              current.special
                ? here(current.rows[0])
                : t("crafting.essences.best", [
                    here(current.best),
                    t(
                      `crafting.essences.grade.${current.best.grade}`,
                    ).toLowerCase(),
                  ])
            }}
          </p>
        </section>
        <section class="ext-part">
          <h4>{{ t("crafting.essences.versions") }}</h4>
          <div
            v-for="row in current.full"
            :key="row.essence.id"
            class="ext-ess__version"
          >
            <header>
              <strong>{{
                row.special
                  ? row.familyName
                  : t(`crafting.essences.grade.${row.grade}`)
              }}</strong>
              <PriceCell :item="row.essence.name" />
            </header>
            <ExtFacts :facts="everywhere(row)" />
          </div>
        </section>
      </template>
    </ExtCatalog>

    <table
      v-else-if="rows.length"
      class="ext-table ext-table--top ext-table--stack ext-table--family ext-ess__table"
    >
      <colgroup>
        <col class="ext-ess__col-name" />
        <col class="ext-ess__col-grade" />
        <col v-for="g in groups" :key="g" />
        <col class="ext-ess__col-price" />
      </colgroup>
      <thead>
        <tr>
          <th>{{ t("crafting.essences.col_essence") }}</th>
          <th>{{ t("crafting.essences.col_grade") }}</th>
          <th v-for="g in groups" :key="g">
            <span class="ext-ess__group">{{
              t(`crafting.essences.group.${g}`)
            }}</span>
            <span class="ext-ess__group-hint">{{ groupHint(g) }}</span>
          </th>
          <th class="ext-table__num">{{ t("crafting.augments.col_price") }}</th>
        </tr>
      </thead>
      <tbody
        v-for="block in blocks"
        v-show="block.rows.length"
        :key="block.key"
      >
        <tr v-if="block.title" class="ext-table__group">
          <th :colspan="3 + groups.length">
            {{ block.title }}
            <span class="ext-ess__muted">{{ block.hint }}</span>
          </th>
        </tr>
        <tr
          v-for="row in block.rows"
          :key="row.essence.id"
          :class="{ 'ext-table__family': row.first }"
        >
          <th v-if="row.first" :rowspan="row.span" scope="rowgroup">
            <div class="ext-ess__name">
              <img
                v-if="row.icon"
                :src="row.icon"
                alt=""
                class="ext-ess__icon"
                loading="lazy"
              />
              <span v-else class="ext-ess__icon" aria-hidden="true"></span>
              <span>{{ row.familyName }}</span>
            </div>
          </th>
          <td class="ext-ess__grade" data-lead>
            {{ row.special ? "" : t(`crafting.essences.grade.${row.grade}`) }}
          </td>
          <td
            v-for="g in groups"
            :key="g"
            :data-label="t(`crafting.essences.group.${g}`)"
          >
            <span
              v-if="!row.cells[g].lines.length"
              class="ext-ess__none"
              :title="t('crafting.essences.no_effect')"
              >—</span
            >
            <template v-else>
              <span
                v-for="(line, i) in row.cells[g].lines"
                :key="i"
                class="ext-ess__line"
              >
                <span v-if="!row.cells[g].wholeGroup" class="ext-ess__where"
                  >{{ slotList(line.slots) }}:</span
                >
                {{ effectText(line.effects) }}
                <span v-if="line.effects[0].gen" class="ext-ess__gen">{{
                  t(`crafting.essences.${line.effects[0].gen}`)
                }}</span>
              </span>
              <span v-if="row.cells[g].missing.length" class="ext-ess__line">
                <span class="ext-ess__where"
                  >{{ slotList(row.cells[g].missing) }}:</span
                >
                <span
                  class="ext-ess__none"
                  :title="t('crafting.essences.no_effect')"
                  >—</span
                >
              </span>
            </template>
          </td>
          <td class="ext-table__num">
            <PriceCell :item="row.essence.name" />
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="allRows.length" class="ext-ess__muted ext-ess__foot">
      {{ t("crafting.essences.how") }} {{ t("crafting.essences.source") }}
    </p>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef } from "vue";
import { guideQueries } from "./guide-query-store";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import {
  ESSENCE_GRADES,
  ESSENCE_GUIDE_GROUPS,
  ESSENCE_GUIDE_GROUP_IDS,
  essenceFamilies,
  essenceGuide,
  guideCellForSlot,
  type Essence,
  type EssenceEffect,
  type EssenceGuideGroup,
  type EssenceSlot,
} from "../../core/crafting/essences";
import { loadEssences } from "../../adapters/ext-data/load-crafting-data";
import {
  essenceEffectText,
  itemIcon,
  localItemName,
} from "../../adapters/ee2-data/crafting-text";
import { useSlowFlag } from "../composables/use-slow-flag";
import { useExtI18n } from "../i18n";
import { selectedBuild } from "../build-checker/selected-build";
import GameDataStale from "../game-data/GameDataStale.vue";
import PriceCell from "../trade/PriceCell.vue";
import { useCatalog } from "../composables/use-catalog";
import GuideSearch from "./GuideSearch.vue";
import SlotFilter from "./SlotFilter.vue";
import {
  ExtBanner,
  ExtButton,
  ExtCatalog,
  ExtEmptyState,
  ExtFacts,
  ExtSheetHead,
  ExtWidgetLayout,
} from "../components";

/** Os dados das essências são fixos: carregam uma vez para todas as janelas. */
const essences = ref<Essence[]>([]);
const error = ref<string | null>(null);
const pending = ref(true);
let started = false;

function ensureLoaded() {
  if (started) return;
  started = true;
  loadEssences()
    .then((result) =>
      result.match(
        (value) => (essences.value = value),
        (e) => (error.value = e),
      ),
    )
    .catch((e: unknown) => (error.value = String(e)))
    .finally(() => (pending.value = false));
}

/**
 * Guia de essências numa tabela só, sem seletor: cada linha é uma essência
 * (família e versão), cada coluna um grupo de peças, com "não funciona" onde
 * ela não entra. Os textos saem no idioma do jogo.
 */
export default defineComponent({
  name: "ExtEssencesPanel",
  components: {
    ExtWidgetLayout,
    GameDataStale,
    ExtBanner,
    ExtButton,
    ExtCatalog,
    ExtEmptyState,
    ExtFacts,
    ExtSheetHead,
    GuideSearch,
    PriceCell,
    SlotFilter,
  },
  setup() {
    const { t } = useExtI18n();
    const slow = useSlowFlag(pending);
    ensureLoaded();

    /** A peça escolhida: sobra a coluna do grupo dela e só o que funciona nela. */
    const slot = ref<EssenceSlot | "">("");
    const GEAR_TO_ESSENCE: Partial<Record<string, EssenceSlot>> = {
      helmet: "helmet",
      body: "body",
      gloves: "gloves",
      boots: "boots",
      amulet: "amulet",
      ring1: "ring",
      ring2: "ring",
      belt: "belt",
      offhand: "shield",
    };
    const prioritySlot = computed(() => {
      const analysis = selectedBuild.value;
      if (!analysis?.slots) return null;
      for (const [gearSlot, essenceSlot] of Object.entries(GEAR_TO_ESSENCE)) {
        if (analysis.slots[gearSlot as keyof typeof analysis.slots]) {
          return { gearSlot, essenceSlot: essenceSlot! };
        }
      }
      return null;
    });
    const groups = computed(() =>
      ESSENCE_GUIDE_GROUP_IDS.filter(
        (g) =>
          !slot.value ||
          (ESSENCE_GUIDE_GROUPS[g] as readonly EssenceSlot[]).includes(
            slot.value,
          ),
      ),
    );
    const slotGroups = computed(() =>
      ESSENCE_GUIDE_GROUP_IDS.map((g) => ({
        label: t(`crafting.essences.group.${g}`),
        slots: ESSENCE_GUIDE_GROUPS[g].map((id) => ({
          id,
          label: t(`crafting.essences.slot.${id}`),
        })),
      })),
    );

    const slotList = (slots: readonly EssenceSlot[]) =>
      slots.map((slot) => t(`crafting.essences.slot.${slot}`)).join(", ");
    const groupHint = (group: EssenceGuideGroup) =>
      slot.value
        ? slotList([slot.value])
        : slotList(ESSENCE_GUIDE_GROUPS[group]);

    const effectText = (effects: EssenceEffect[]) =>
      effects
        .map((e) => essenceEffectText(e) || t("crafting.essences.special_text"))
        .join(" / ");

    const allRows = computed(() =>
      essenceGuide(essenceFamilies(essences.value)).map((row) => {
        // A família pelo nome da versão normal ("Essência de Corpo").
        const familyName = localItemName(row.family.main.name);
        // Busca por nome (no idioma e em inglês), versão, peça e efeito.
        const parts = [
          familyName,
          row.family.main.name,
          localItemName(row.essence.name),
          row.essence.name,
          row.family.special ? "" : t(`crafting.essences.grade.${row.grade}`),
        ];
        for (const g of ESSENCE_GUIDE_GROUP_IDS) {
          for (const line of row.cells[g].lines) {
            parts.push(slotList(line.slots), effectText(line.effects));
          }
        }
        return {
          ...row,
          special: row.family.special,
          familyName,
          icon: itemIcon(row.family.main.name),
          haystack: searchHaystack(parts),
        };
      }),
    );

    /**
     * Linhas que passam na busca. A célula do nome ocupa as linhas da família
     * (rowspan), então primeira linha e altura são refeitas depois do filtro.
     */
    const query = toRef(guideQueries, "essences");
    const rows = computed(() => {
      const terms = searchTerms(query.value);
      const kept = allRows.value
        .filter((r) => matchesSearch(r.haystack, terms))
        .flatMap((r) => {
          const [group] = groups.value;
          if (!slot.value) return [r];
          const cell = guideCellForSlot(r.cells[group], slot.value);
          return cell.lines.length
            ? [{ ...r, cells: { ...r.cells, [group]: cell } }]
            : [];
        });
      return kept.map((row, i) => {
        const family = row.family.main.id;
        const first = i === 0 || kept[i - 1].family.main.id !== family;
        let span = 0;
        if (first) {
          while (kept[i + span]?.family.main.id === family) span++;
        }
        return { ...row, first, span };
      });
    });

    /** Comuns primeiro; as corrompidas numa seção com título. */
    const blocks = computed(() => [
      { key: "regular", rows: rows.value.filter((r) => !r.special) },
      {
        key: "special",
        title: t("crafting.essences.specials"),
        hint: t("crafting.essences.specials_hint"),
        rows: rows.value.filter((r) => r.special),
      },
    ]);

    /** Com a peça escolhida, uma linha por essência e uma coluna por versão. */
    const families = computed(() => {
      const byId = new Map<string, typeof rows.value>();
      for (const row of rows.value) {
        const id = row.family.main.id;
        byId.set(id, [...(byId.get(id) ?? []), row]);
      }
      return [...byId].map(([id, list]) => {
        const [first] = list;
        const english = first.family.main.name;
        return {
          id,
          name: first.familyName,
          english: first.familyName === english ? undefined : english,
          icon: first.icon,
          special: first.special,
          rows: list,
          best: list.at(-1)!,
          side: first.cells[groups.value[0]].lines[0]?.effects[0].gen,
          full: allRows.value.filter((row) => row.family.main.id === id),
        };
      });
    });
    const familyBlocks = computed(() =>
      blocks.value.map((block, i) => ({
        ...block,
        families: families.value.filter((f) => f.special === (i === 1)),
      })),
    );
    const { current, open, rowAttrs } = useCatalog(families, (f) => f.id);
    type Row = (typeof rows.value)[number];
    /** O que esta versão dá na peça escolhida. */
    const here = (row?: Row) =>
      row?.cells[groups.value[0]].lines
        .map(({ effects }) => effectText(effects))
        .join(", ") ?? "";
    /** O que ela dá em cada peça, com as iguais juntas. */
    const everywhere = (row: Pick<Row, "cells">) =>
      ESSENCE_GUIDE_GROUP_IDS.flatMap((g) =>
        row.cells[g].lines.map(({ slots, effects }) => ({
          label: row.cells[g].wholeGroup
            ? t(`crafting.essences.group.${g}`)
            : slotList(slots),
          value: effectText(effects),
        })),
      );

    return {
      t,
      GRADES: ESSENCE_GRADES,
      families,
      familyBlocks,
      current,
      open,
      rowAttrs,
      here,
      everywhere,
      slot,
      prioritySlot,
      slotGroups,
      groups,
      error,
      slow,
      rows,
      allRows,
      query,
      blocks,
      slotList,
      groupHint,
      effectText,
    };
  },
});
</script>

<style scoped>
.ext-ess {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
}
.ext-ess__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
  font-family: var(--ext-font-body);
}
.ext-ess__prio {
  justify-self: start;
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
}
.ext-ess__error {
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-ess__table {
  table-layout: fixed;
  font-size: 0.8125rem;
}
.ext-ess__col-name {
  width: 11rem;
}
.ext-ess__col-family {
  width: 14.5rem;
}
.ext-ess__col-price {
  width: 9rem;
}
.ext-ess__col-grade {
  width: 5rem;
}
.ext-ess__group {
  display: block;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-ess__group-hint {
  display: block;
  font-size: 0.75rem;
}
.ext-ess__section .ext-ess__muted {
  display: block;
  font-family: var(--ext-font-body);
}
.ext-ess__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-ess__icon {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex: none;
}
.ext-ess__grade {
  color: var(--ext-muted);
}
.ext-ess__line {
  display: block;
  color: var(--ext-ink);
}
.ext-ess__line + .ext-ess__line {
  margin-top: 2px;
}
.ext-ess__where {
  margin-right: 0.25em;
  color: var(--ext-gold);
}
.ext-ess__gen {
  color: var(--ext-muted);
  font-size: 0.75rem;
  white-space: nowrap;
}
.ext-ess__none {
  color: var(--ext-muted);
}
.ext-ess__version {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-ess__version + .ext-ess__version {
  margin-top: var(--ext-space-2);
}
.ext-ess__version header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  padding: var(--ext-space-1) var(--ext-space-3);
  background: color-mix(in srgb, var(--ext-ink) 6%, transparent);
}
.ext-ess__version strong {
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-ess__version .ext-facts {
  padding-inline: var(--ext-space-3);
}
.ext-ess__foot {
  margin-top: var(--ext-space-3);
}
.ext-ess .ext-ess__slots {
  margin-top: var(--ext-space-2);
}
</style>
