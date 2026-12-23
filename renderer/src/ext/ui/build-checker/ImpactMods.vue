<template>
  <section class="ext-impact__box">
    <header class="ext-impact__head">
      <h3>
        {{ t("build_checker.impact.mods") }}
        <ExtIcon
          name="info"
          class="ext-impact__info"
          role="img"
          :title="t('build_checker.impact.mods_hint')"
          :aria-label="t('build_checker.impact.mods_hint')"
        />
      </h3>
      <ExtTabs v-model="side" :tabs="tabs" />
    </header>
    <p v-if="!report" class="ext-impact__muted" role="status">
      <ExtIcon name="spinner" spin /> {{ t("build_checker.impact.measuring") }}
    </p>
    <template v-else>
      <p v-if="!rows.length" class="ext-impact__muted">
        {{ t("build_checker.impact.no_mods") }}
      </p>
      <ul class="ext-list" :data-stale="loading || undefined">
        <li v-for="(row, at) in shown" :key="row.key">
          <ImpactRow :tone="toneAt(at, row[side])" :gain="row[side]" :max="max">
            <ExtModValueText :text="textOf(row)" />
            <template v-if="priorityFor(row.text, priorities)" #tags>
              <ExtBadge tone="good">{{
                t("build_checker.impact.in_guide")
              }}</ExtBadge>
            </template>
            <template #end>
              <span
                class="ext-impact__types"
                :title="
                  t('build_checker.impact.where', {
                    types: row.types.map(className).join(', '),
                  })
                "
              >
                <img
                  v-for="art in artsOf(row)"
                  :key="art.src"
                  :src="art.src"
                  :alt="art.name"
                />
                <small v-if="row.types.length > ARTS"
                  >+{{ row.types.length - ARTS }}</small
                >
              </span>
            </template>
          </ImpactRow>
        </li>
      </ul>
      <ExtButton
        v-if="rows.length > FIRST"
        small
        variant="ghost"
        :icon="all ? 'chevron-up' : 'chevron-down'"
        :label="
          all
            ? t('build_checker.impact.less')
            : t('build_checker.impact.more', { n: rows.length - FIRST })
        "
        @click="all = !all"
      />
      <ExtFold
        v-if="report.nothing.length"
        :label="
          t('build_checker.impact.nothing', {
            skill: skillName,
            n: report.nothing.length,
          })
        "
      >
        <ExtNote :text="t('build_checker.impact.nothing_hint')" />
        <ul class="ext-impact__nothing">
          <li v-for="row in report.nothing" :key="row.key">
            {{ textOf(row) }}
          </li>
        </ul>
        <ExtNote
          v-if="report.unread"
          :text="t('build_checker.impact.unread', { n: report.unread })"
        />
      </ExtFold>
    </template>
  </section>
</template>

<script lang="ts">
export default { name: "ExtImpactMods" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  toneAt,
  type ModReport,
  type ModRow,
} from "../../core/build-checker/impact";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import {
  artOfClass,
  filterClassOfCategory,
} from "../../adapters/ee2-data/weapon-class";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import {
  ExtBadge,
  ExtButton,
  ExtFold,
  ExtIcon,
  ExtNote,
  ExtTabs,
} from "../components";
import { useItemClassName } from "../crafting/item-classes";
import ExtModValueText from "../crafting/ModValueText";
import { useExtI18n } from "../i18n";
import ImpactRow from "./ImpactRow.vue";

/** Os mods do jogo pelo que rendem à habilidade, e os que não fazem nada por ela. */
const props = defineProps<{
  report: ModReport | null;
  loading: boolean;
  skillName: string;
  /** O que o guia procura nas peças, em qualquer lugar. */
  priorities: readonly StatPriority[];
}>();
const { t } = useExtI18n();
const className = useItemClassName();

/** Quantos aparecem antes de "Mostrar mais", e quantas peças têm o desenho na linha. */
const FIRST = 10;
const ARTS = 4;
const side = ref<"damage" | "life">("damage");
const all = ref(false);
const tabs = computed(() =>
  (["damage", "life"] as const).map((value) => ({
    value,
    label: t(`build_checker.impact.${value}`),
    count: props.report?.[value].length,
  })),
);
const rows = computed(() => props.report?.[side.value] ?? []);
const shown = computed(() =>
  all.value ? rows.value : rows.value.slice(0, FIRST),
);
const max = computed(() =>
  Math.max(0, ...rows.value.map((row) => Math.abs(row[side.value]))),
);
const textOf = (row: ModRow) => tierModText(row.text).text;

/** Escudo e armadilha o filtro chama de outro jeito. */
const FILTER_CLASS: Record<string, string> = {
  Shield: "Crest Shields",
  Trap: "Traps",
  Claw: "Claws",
};
const artsOf = (row: ModRow) =>
  row.types
    .flatMap((type) => {
      const src = artOfClass(
        filterClassOfCategory(type) ?? FILTER_CLASS[type] ?? "",
      );
      return src ? [{ src, name: className(type) }] : [];
    })
    .slice(0, ARTS);
</script>

<style scoped src="./impact.css"></style>
