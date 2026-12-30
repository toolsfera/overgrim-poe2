<template>
  <span>
    <span v-if="omen.effect"
      ><span
        v-for="(part, i) in omen.parts"
        :key="i"
        :class="{ 'ext-omen__key': part.key }"
        >{{ part.text }}</span
      ></span
    >
    <span v-else class="ext-omen__muted">{{
      t("crafting.omens.no_text")
    }}</span>
    <span
      v-if="omen.untranslated"
      class="ext-omen__flag"
      :title="t('crafting.omens.untranslated_hint')"
      >{{ t("crafting.omens.untranslated") }}</span
    >
  </span>
</template>

<script lang="ts">
export default { name: "ExtOmenEffect" };
</script>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** O que o presságio muda, com o que decide em destaque. */
defineProps<{
  omen: {
    effect: string;
    parts: ReadonlyArray<{ text: string; key?: boolean }>;
    untranslated: boolean;
  };
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-omen__key {
  color: var(--ext-gold);
}
.ext-omen__muted {
  color: var(--ext-muted);
}
.ext-omen__flag {
  margin-left: var(--ext-space-2);
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-sm);
  cursor: help;
}
</style>
