<template>
  <div class="ext-quality__details-body">
    <p v-if="openSlots" class="ext-quality__muted">{{ openSlots }}</p>
    <p class="ext-quality__next">
      <img v-if="next.icon" :src="next.icon" alt="" />
      <span>{{ nextText }}</span>
    </p>
    <ul v-if="next.list.length && !removesUseless" class="ext-quality__bullets">
      <li v-for="line in next.list" :key="line">{{ line }}</li>
    </ul>
    <template v-for="pool in next.pools" :key="pool.side">
      <p class="ext-quality__muted">{{ pool.summary }}</p>
      <ul v-if="pool.useful.length" class="ext-quality__bullets">
        <li v-for="line in pool.useful.slice(0, 5)" :key="line">
          {{ line }}
        </li>
      </ul>
    </template>
    <div v-if="next.omens.length" class="ext-quality__chips">
      <span class="ext-quality__muted">{{ t("upgrade.workshop.omens") }}</span>
      <span
        v-for="omen in next.omens"
        :key="omen.name"
        class="ext-quality__chip"
        :title="omen.detail"
      >
        <img v-if="omen.icon" :src="omen.icon" alt="" />
        {{ omen.name }}
      </span>
    </div>
    <p v-if="moreSteps" class="ext-quality__muted">
      {{ t("quality.next_more", { count: moreSteps }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { useExtI18n } from "../../i18n";
import type { WorkshopStep } from "../../upgrade/workshop-steps";

defineProps<{
  next: WorkshopStep;
  openSlots: string;
  nextText?: string;
  /** Os mods a remover já estão na lista de mods: a lista daqui some. */
  removesUseless: boolean;
  moreSteps: number;
}>();

const { t } = useExtI18n();
</script>

<style scoped src="./quality-parts.css"></style>

<style scoped>
.ext-quality__next {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.35;
}
.ext-quality__next img {
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  object-fit: contain;
}
.ext-quality__bullets {
  margin: 0;
  padding-left: var(--ext-space-5);
  color: var(--ext-ink);
  list-style: disc;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.ext-quality__bullets li + li {
  margin-top: var(--ext-space-1);
}
.ext-quality__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-quality__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  font-size: 0.8125rem;
  cursor: help;
}
.ext-quality__chip img {
  width: 1.125rem;
  height: 1.125rem;
  object-fit: contain;
}
</style>
