<template>
  <div v-if="mods.length" class="ext-piece-mods" :data-side="side">
    <h5>{{ t(`build_checker.gear.${side}`, [mods.length]) }}</h5>
    <ol>
      <li v-for="mod in mods" :key="mod.rank">
        <b :title="t('build_checker.gear.rank_hint', [mod.rank])">{{
          mod.rank
        }}</b>
        <span>{{ mod.label }}</span>
      </li>
    </ol>
  </div>
</template>

<script lang="ts">
export default { name: "ExtPieceMods" };
</script>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** Os mods que o guia procura, na ordem dele: os que a peça já tem ou os que faltam. */
defineProps<{
  side: "have" | "lack";
  mods: ReadonlyArray<{ rank: number; label: string }>;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-piece-mods {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-piece-mods h5 {
  margin: 0;
  color: var(--ext-verdict-run);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-piece-mods[data-side="lack"] h5 {
  color: var(--ext-verdict-skip);
}
.ext-piece-mods ol {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  font-size: 0.9375rem;
  list-style: none;
}
.ext-piece-mods li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
}
.ext-piece-mods li b {
  flex: none;
  width: 1rem;
  color: var(--ext-muted);
  font-weight: normal;
  text-align: center;
}
</style>
