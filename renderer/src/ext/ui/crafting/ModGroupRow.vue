<template>
  <button
    type="button"
    class="ext-mods-row"
    :aria-current="selected || undefined"
    :class="{
      'ext-mods-row--off': !group.available,
      'ext-mods-row--item': group.onItem,
    }"
  >
    <AppIcon :name="group.icon" class="ext-mods-row__theme" />
    <span class="ext-mods-row__text">
      <AppIcon
        name="check"
        v-if="group.onItem"
        class="ext-mods-row__check"
        :title="t('crafting.mods.on_item')"
      />
      <ModValueText :text="group.text" />
      <AppBadge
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
    <span
      class="ext-mods-row__tier"
      :title="group.available ? group.rankLabel : group.lockedLabel"
    >
      <template v-if="group.available">
        <!-- Um degrau por tier, do pior ao melhor: acesos são os que este nível já deixa sair. -->
        <span class="ext-mods-row__steps" aria-hidden="true">
          <i v-for="tier in steps" :key="tier.id" :data-on="tier.fits" />
        </span>
        <b>T{{ best }}</b>
      </template>
      <template v-else
        ><AppIcon name="lock" /> {{ group.lockedLabel }}</template
      >
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { AppBadge, AppIcon } from "../components";
import ModValueText from "./ModValueText";

export interface ModGroupView {
  key: string;
  available: boolean;
  text: string;
  translated: boolean;
  /** "T5 de 7", para a dica. */
  rankLabel: string;
  /** O desenho do assunto do mod. */
  icon: IconName;
  /** "a partir do nível 68", para os que ainda não saem. */
  lockedLabel: string;
  onItem: boolean;
  side: "prefix" | "suffix";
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

/** Um mod da lista: o melhor tier que já sai e o texto dele. Os outros tiers ficam na ficha. */
const props = defineProps<{ group: ModGroupView; selected?: boolean }>();
const { t } = useExtI18n();
const steps = computed(() => [...props.group.tiers].reverse());
const best = computed(() => props.group.tiers.find((tier) => tier.fits)?.rank);
</script>

<style scoped>
.ext-mods-row {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-3);
  width: 100%;
  min-height: 2.5rem;
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  color: var(--ext-ink);
  line-height: 1.45;
  text-align: start;
}
.ext-mods-row:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-ink) 3%, transparent);
}
.ext-mods-row:hover {
  background: var(--ext-hover);
}
.ext-mods-row--off {
  color: var(--ext-muted);
}
/* Mods que o item checado tem: fundo aceso e contorno, além do ✓. */
.ext-mods-row--item {
  background: var(--ext-hover);
  box-shadow: inset 0 0 0 1px var(--ext-gold);
}
.ext-mods-row__theme {
  color: var(--ext-muted);
  font-size: 1rem;
}
.ext-mods-row__tier {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-mods-row__tier b {
  min-width: 1.75rem;
  color: var(--ext-gold);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.ext-mods-row__steps {
  display: inline-flex;
  --pip-gap: 2px;
  gap: var(--pip-gap);
}
.ext-mods-row__steps i {
  width: 4px;
  height: 0.875rem;
  background: var(--ext-field-line);
  opacity: 0.45;
}
.ext-mods-row__steps i[data-on="true"] {
  background: var(--ext-gold);
  opacity: 0.85;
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
.ext-mods-row[aria-current] {
  background: var(--ext-selected);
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
