<template>
  <section class="ext-quality__detail ext-quality__details-body">
    <h4 class="ext-quality__group-title">{{ title }}</h4>
    <div class="ext-quality__compare-meta">
      <p v-if="headerText" class="ext-quality__muted">
        {{ headerText }}
      </p>
      <AppIcon
        name="info"
        class="ext-quality__info"
        role="img"
        :data-tooltip-title="t('quality.compare.short_title')"
        :title="t('quality.compare.note')"
        :aria-label="t('quality.compare.note')"
      />
      <AppBadge
        v-if="coverage"
        :tone="coverageTone"
        :label="coverage"
        class="ext-quality__coverage"
      />
    </div>
    <p v-if="baseText && !baseSaid" class="ext-quality__guide-base">
      <AppIcon v-if="isGuideBase" name="check" class="ext-quality__ok" />
      <span>{{ baseText }}</span>
    </p>
    <ItemCompare :rows="rows" :from-guide="fromGuide" />
  </section>
</template>

<script setup lang="ts">
import { AppBadge, AppIcon } from "../../components";
import { useExtI18n } from "../../i18n";
import ItemCompare from "../ItemCompare.vue";
import type { useItemComparison } from "../use-item-comparison";

defineProps<{
  title: string;
  /** Contra qual peça se compara. */
  headerText: string;
  coverage: string;
  coverageTone: "muted" | "good" | "gold";
  baseText: string;
  /** A lista de mods já disse que a base é a do guia. */
  baseSaid: boolean;
  isGuideBase: boolean;
  rows: ReturnType<typeof useItemComparison>["rows"]["value"];
  fromGuide: boolean;
}>();

const { t } = useExtI18n();
</script>

<style scoped src="./quality-parts.css"></style>

<style scoped>
.ext-quality__guide-base {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-quality__guide-base .ext-quality__ok {
  color: var(--ext-verdict-run);
}
.ext-quality__compare-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-quality__info {
  color: var(--ext-muted);
  font-size: 0.75rem;
  cursor: help;
}
.ext-quality__coverage {
  margin-inline-start: auto;
}
</style>
