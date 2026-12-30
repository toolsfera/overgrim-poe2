<template>
  <div
    v-if="visible && (loadError || rows.length)"
    class="ext-theme ext-tiers"
    :class="{ 'ext-tiers--embedded': embedded }"
  >
    <p v-if="loadError" class="ext-tiers__muted">
      {{ t("crafting.tiers.load_error", [loadError]) }}
    </p>
    <template v-else>
      <div class="ext-tiers__head">
        <span v-if="!embedded" class="ext-tiers__title">{{
          t("crafting.tiers.title")
        }}</span>
        <span v-if="item.itemLevel" class="ext-tiers__muted">{{
          t("crafting.tiers.item_level", [item.itemLevel])
        }}</span>
        <button
          v-if="openWidget"
          type="button"
          class="ext-link ext-tiers__open"
          @click="openBaseMods"
        >
          {{ t("crafting.tiers.open_base") }}
        </button>
      </div>
      <!-- Por mod: o tier à esquerda, o texto com os valores em destaque e, embaixo, o
           que o nível do item ainda permite e onde o valor caiu na faixa do tier. -->
      <ul class="ext-tiers__list">
        <li
          v-for="(row, i) in rows"
          :key="i"
          :class="['ext-tiers__row', `ext-tiers__row--${row.status}`]"
        >
          <TierGrade v-if="row.rank" class="ext-tiers__grade" :row="row" />
          <span v-else class="ext-tiers__rank" :title="row.tierHint">?</span>
          <span class="ext-tiers__label">
            <ModValueText :text="row.label" />
            <span v-if="row.fractured" class="ext-tiers__fractured">{{
              t("crafting.tiers.fractured")
            }}</span>
          </span>
          <span class="ext-tiers__meta">
            <span
              v-if="row.statusText"
              :class="['ext-tiers__status', `ext-tiers__status--${row.status}`]"
              :title="row.statusHint"
            >
              <AppIcon name="arrow-up" v-if="row.status === 'reach'" />
              <AppIcon name="crown" v-else-if="row.status === 'best'" />
              {{ row.statusText }}
            </span>
            <span
              v-if="row.roll"
              :class="['ext-tiers__roll', `ext-tiers__roll--${row.rollLevel}`]"
              :title="row.rollHint"
              :aria-label="row.roll"
            >
              <span class="ext-tiers__roll-label">{{
                t("crafting.tiers.roll_short")
              }}</span>
              <span class="ext-tiers__bar" aria-hidden="true">
                <span :style="{ width: `${row.rollPct}%` }" />
              </span>
              <span class="ext-tiers__pct">{{ row.rollPct }}%</span>
            </span>
          </span>
        </li>
      </ul>
    </template>
  </div>
</template>

<script lang="ts">
export default { name: "ExtModTiers" };
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import type { ParsedItem } from "@/parser";
import { itemModHashes } from "../../adapters/ee2-item/mod-tier-input";
import { showItemInModsByBase } from "../crafting/mods-by-base-store";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import ModValueText from "../crafting/ModValueText";
import { useModTierRows } from "./mod-tier-rows";
import TierGrade from "./TierGrade.vue";

/**
 * Tier de cada mod de um mágico ou raro, o melhor tier que o nível do item permite
 * e onde o valor caiu na faixa: serve para saber se o roll foi bom e se dá para
 * melhorar a peça sem trocar de base. No price check os tiers aparecem em cada
 * filtro (FilterTierBadge); este bloco fica na janela de qualidade do item.
 */
const props = defineProps<{
  item: ParsedItem;
  /** Mostra mesmo com a opção do price check desligada (janela de qualidade). */
  force?: boolean;
  embedded?: boolean;
}>();

const { t } = useExtI18n();

const { visible, rows, loadError } = useModTierRows(() => props.item, {
  force: () => props.force,
});

const openWidget = useOpenWidget();

/** Abre "Mods por base" na base e no nível deste item, com os mods dele marcados. */
function openBaseMods() {
  showItemInModsByBase(
    props.item.info.refName,
    props.item.itemLevel ?? 82,
    itemModHashes(props.item),
  );
  openWidget?.("ext-mods-by-base");
}
</script>

<style scoped>
.ext-tiers {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-tiers--embedded {
  margin-bottom: 0;
  padding: 0;
  background: transparent;
}
.ext-tiers__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.ext-tiers--embedded .ext-tiers__head {
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin-bottom: var(--ext-space-2);
}
.ext-tiers__title {
  font-family: var(--ext-font-display);
  color: var(--ext-muted);
}
.ext-tiers__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-tiers__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  list-style: none;
  margin: var(--ext-space-2) 0 0;
  padding: 0;
}
/* Por mod: tier | texto, e embaixo do texto o teto do nível e o roll. */
.ext-tiers__row {
  display: grid;
  grid-template-columns: 6.5rem 1fr;
  column-gap: var(--ext-space-2);
  row-gap: var(--ext-space-1);
  padding: 0;
}
.ext-tiers__grade {
  grid-row: span 2;
  align-self: start;
  justify-self: start;
}
.ext-tiers__rank {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  grid-row: span 2;
  align-self: start;
  justify-self: start;
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  color: var(--ext-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: help;
}

.ext-tiers__label {
  color: var(--ext-ink);
  line-height: 1.35;
}
.ext-tiers__label :deep(.ext-mod-val) {
  color: color-mix(in srgb, var(--ext-gold) 55%, var(--ext-ink));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-tiers__fractured {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-tiers__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-3);
  font-size: 0.8125rem;
}
.ext-tiers__status {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  cursor: help;
}
.ext-tiers__status--reach {
  color: var(--ext-verdict-caution);
}
.ext-tiers__status--best {
  color: var(--ext-gold);
}
.ext-tiers__roll {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-left: auto;
  color: var(--ext-muted);
  font-variant-numeric: tabular-nums;
  cursor: help;
}
.ext-tiers__bar {
  position: relative;
  width: 3.5rem;
  height: 4px;
  border-radius: 2px;
  background: var(--ext-line);
  overflow: hidden;
}
.ext-tiers__bar > span {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--ext-bronze);
}
.ext-tiers__pct {
  min-width: 2.25rem;
  text-align: right;
  color: var(--ext-ink);
}
.ext-tiers__roll--high .ext-tiers__bar > span {
  background: var(--ext-verdict-run);
}
.ext-tiers__roll--high .ext-tiers__pct {
  color: var(--ext-verdict-run);
}
.ext-tiers__roll--low .ext-tiers__pct {
  color: var(--ext-muted);
}
</style>
