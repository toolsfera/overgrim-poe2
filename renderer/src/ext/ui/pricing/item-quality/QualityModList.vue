<template>
  <div class="ext-quality__groups" :data-cols="!compact || undefined">
    <section
      v-for="group in groups"
      :key="group.id"
      class="ext-quality__group"
      :data-group="group.id"
    >
      <h4 v-if="group.title && !compact" class="ext-quality__group-title">
        {{ group.title }}
        <span class="ext-quality__count">{{ group.rows.length }}</span>
      </h4>
      <p v-if="group.line" class="ext-quality__unused">{{ group.line }}</p>
      <ul v-else class="ext-quality__list">
        <li
          v-for="row in group.rows"
          :key="row.key"
          class="ext-quality__row"
          :title="rowHint(row)"
        >
          <AppIcon
            :class="{ 'ext-quality__ok': row.fits }"
            :name="row.fits ? 'check' : group.id === 'maybe' ? 'plus' : 'minus'"
            v-if="group.id !== 'all'"
            class="ext-quality__mark"
          />
          <span class="ext-quality__mod">
            <ModValueText :text="row.label" />
          </span>
          <!-- De onde o mod veio: o orbe, o osso do Abismo, a runa ou a base. -->
          <span v-if="row.kind" class="ext-quality__kind" :title="row.kind">
            <img v-if="row.source" :src="row.source" :alt="row.kind" />
            <template v-else>{{ row.kind }}</template>
          </span>
          <span v-if="!compact" class="ext-quality__why">{{
            whyText(row.notes)
          }}</span>
          <span v-if="!compact" class="ext-quality__rank">{{
            row.rank &&
            t(
              guideKind === "template"
                ? "quality.template.rank"
                : "quality.guide_rank",
              { rank: row.rank },
            )
          }}</span>
          <ExtFilterTierBadge
            v-if="row.tiers.length"
            :rows="row.tiers"
            :no-roll="!compact"
          />
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { AppIcon } from "../../components";
import type { ModGuide } from "../../build-checker/mod-guide";
import ModValueText from "../../crafting/ModValueText";
import { useExtI18n } from "../../i18n";
import ExtFilterTierBadge from "../FilterTierBadge.vue";
import type { ModGroup, Note } from "./use-quality-mods";

const props = defineProps<{
  groups: ModGroup[];
  compact?: boolean;
  /** De onde vem o lugar no guia, quando não há build. */
  guideKind?: ModGuide["kind"];
}>();

const { t } = useExtI18n();
const rankHint = (rank: number) =>
  t(
    props.guideKind === "template"
      ? "quality.template.rank_hint"
      : "quality.reason.priority",
    { rank },
  );
const whyText = (notes: Note[]) =>
  notes
    .map((note) => note.short)
    .filter(Boolean)
    .join(", ");
/** Numa linha só, o lugar no guia e o motivo vão para a dica. */
const rowHint = (row: { rank?: number; notes: Note[] }) =>
  [row.rank && rankHint(row.rank), ...row.notes.map((note) => note.text)]
    .filter(Boolean)
    .join("\n") || undefined;
</script>

<style scoped src="./quality-parts.css"></style>

<style scoped>
/* Um quadro só para os grupos: o respiro separa, sem gastar a altura de quatro caixas. */
.ext-quality__groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-quality__group {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
}
[data-group="useful"] .ext-quality__group-title,
[data-group="useful"] .ext-quality__mark,
[data-group="base"] .ext-quality__ok {
  color: var(--ext-verdict-run);
}
.ext-quality__count {
  color: var(--ext-ink);
}
.ext-quality__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-quality__row {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  font-size: 0.875rem;
  line-height: 1.35;
}
[data-group="maybe"] :is(.ext-quality__group-title, .ext-quality__mark) {
  color: var(--ext-verdict-caution);
}
[data-group="useless"] .ext-quality__row {
  color: var(--ext-muted);
}
.ext-quality__unused {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  line-height: 1.4;
}
.ext-quality__mark {
  flex: none;
  width: 1rem;
  font-size: 0.75rem;
  text-align: center;
}
.ext-quality__mod {
  flex: 1 1 auto;
  min-width: 0;
}
.ext-quality__mod :deep(.ext-mod-val) {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-quality__kind {
  display: grid;
  flex: none;
  grid-column: 3;
  place-items: center;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-quality__kind img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
/* O mod fica com a largura que sobra; motivo, lugar no guia e nota, em coluna, só com a que usam. */
.ext-quality__groups[data-cols] {
  grid-template-columns: 1rem minmax(0, 1fr) repeat(4, auto);
  column-gap: var(--ext-space-3);
}
.ext-quality__groups[data-cols]
  :is(.ext-quality__group, .ext-quality__list, .ext-quality__row) {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}
.ext-quality__groups[data-cols]
  :is(.ext-quality__group-title, .ext-quality__unused) {
  grid-column: 1 / -1;
}
.ext-quality__groups[data-cols] .ext-quality__mod {
  grid-column: 2;
}
.ext-quality__groups[data-cols] .ext-quality__row {
  align-items: center;
}
.ext-quality__groups[data-cols] .ext-ftier {
  grid-column: 6;
  justify-self: end;
}
.ext-quality__groups[data-cols] :deep(.ext-ftier__grade) {
  justify-content: flex-end;
  width: auto;
}
.ext-quality__why {
  grid-column: 4;
  text-align: center;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  white-space: nowrap;
}
.ext-quality__rank {
  grid-column: 5;
  text-align: center;
  color: var(--ext-gold);
  font-size: 0.8125rem;
  white-space: nowrap;
}
</style>
