<template>
  <details
    class="ext-mods-row"
    :class="{
      'ext-mods-row--off': !group.available,
      'ext-mods-row--item': group.onItem,
    }"
  >
    <summary>
      <span
        class="ext-mods-row__rank"
        :title="group.available ? group.rankLabel : group.lockedLabel"
      >
        <template v-if="group.available">{{ group.rankShort }}</template>
        <ExtIcon name="lock" v-else />
      </span>
      <span class="ext-mods-row__text">
        <ExtIcon
          name="check"
          v-if="group.onItem"
          class="ext-mods-row__check"
          :title="t('crafting.mods.on_item')"
        />
        <ModValueText :text="group.text" />
        <ExtBadge
          v-if="group.guideRank"
          tone="gold"
          icon="star"
          class="ext-mods-row__guide"
          :label="t('crafting.mods.guide', [group.guideRank])"
          :hint="t('crafting.mods.guide_hint', [group.guideRank])"
        />
        <span v-if="!group.translated" class="ext-mods-row__en">{{
          t("crafting.mods.untranslated")
        }}</span>
      </span>
      <span class="ext-mods-row__meta">
        <span v-if="group.onItem" class="ext-mods-row__badge">{{
          t("crafting.mods.on_item")
        }}</span>
        <template v-if="!group.available">{{ group.lockedLabel }}</template>
      </span>
      <ExtIcon name="chevron-down" class="ext-chevron" />
    </summary>
    <ol class="ext-mods-row__tiers">
      <li
        v-for="tier in group.tiers"
        :key="tier.id"
        :class="{ 'ext-mods-row__tier--off': !tier.fits }"
      >
        <span class="ext-mods-row__tier">T{{ tier.rank }}</span>
        <span class="ext-mods-row__lvl">{{
          t("crafting.mods.level", [tier.level])
        }}</span>
        <span><ModValueText :text="tier.text" /></span>
      </li>
    </ol>
  </details>
</template>

<script setup lang="ts">
import { useExtI18n } from "../i18n";
import { ExtBadge, ExtIcon } from "../components";
import ModValueText from "./ModValueText";

export interface ModGroupView {
  key: string;
  available: boolean;
  text: string;
  translated: boolean;
  /** "T5 de 7", para a dica. */
  rankLabel: string;
  /** "T5/7", no selo à esquerda. */
  rankShort: string;
  /** "a partir do nível 68", para os que ainda não saem. */
  lockedLabel: string;
  onItem: boolean;
  /** Lugar deste mod na lista do guia para a peça. */
  guideRank?: number;
  tiers: Array<{
    id: string;
    rank: number;
    level: number;
    fits: boolean;
    text: string;
  }>;
}

defineProps<{ group: ModGroupView }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-mods-row > summary {
  display: grid;
  grid-template-columns: 3.25rem minmax(0, 1fr) auto auto;
  align-items: baseline;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-2);
  cursor: pointer;
  color: var(--ext-ink);
  list-style: none;
}
.ext-mods-row > summary::-webkit-details-marker {
  display: none;
}
.ext-mods-row--off > summary {
  color: var(--ext-muted);
}
/* Mods que o item checado tem: fundo aceso e contorno, além do ✓. */
.ext-mods-row--item > summary {
  background: var(--ext-hover);
  box-shadow: inset 0 0 0 1px var(--ext-gold);
}
.ext-mods-row__rank {
  justify-self: start;
  padding: 0 0.375rem;
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  color: var(--ext-gold);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-mods-row--off .ext-mods-row__rank {
  color: var(--ext-muted);
}
.ext-mods-row__check {
  margin-right: var(--ext-space-2);
  color: var(--ext-gold);
}
.ext-mods-row__guide {
  margin-left: var(--ext-space-2);
}
.ext-mods-row__en {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-mods-row__meta {
  display: inline-flex;
  gap: var(--ext-space-2);
  align-items: baseline;
  white-space: nowrap;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.ext-mods-row__badge {
  color: var(--ext-gold);
}
.ext-mods-row__tiers {
  margin: 0 0 var(--ext-space-2);
  padding: 0 0 0 calc(3.25rem + var(--ext-space-3));
  list-style: none;
}
.ext-mods-row__tiers li {
  display: grid;
  grid-template-columns: 2.5rem 5.5rem minmax(0, 1fr);
  gap: var(--ext-space-2);
  padding: 0.125rem 0;
  color: var(--ext-ink);
}
.ext-mods-row__tier--off {
  opacity: var(--ext-dim);
}
.ext-mods-row__tier {
  color: var(--ext-gold);
}
.ext-mods-row__lvl {
  color: var(--ext-muted);
  font-variant-numeric: tabular-nums;
}
/* Valores do mod mais claros e quentes que o texto, para bater o olho no quanto dá. */
.ext-mods-row :deep(.ext-mod-val) {
  color: color-mix(in srgb, var(--ext-gold) 55%, var(--ext-ink));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-mods-row--off :deep(.ext-mod-val) {
  color: inherit;
  font-weight: normal;
}
</style>
