<template>
  <header
    class="ext-theme ext-coltitle"
    :class="{ 'ext-coltitle--inset': inset }"
  >
    <div>
      <h3>{{ t(`item_views.columns.${id}.title`) }}</h3>
      <p :title="t(`item_views.columns.${id}.hint`)">
        {{ t(`item_views.columns.${id}.hint`) }}
      </p>
    </div>
    <slot />
  </header>
</template>

<script lang="ts">
export default { name: "ExtColumnTitle" };
</script>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** O alto de cada parte da janela do item: a mesma faixa nas três, com o nome e a pergunta que ela responde. */
defineProps<{
  id: "sell" | "build" | "craft";
  /** Dentro de um quadro com recuo: a faixa volta a encostar nas bordas dele. */
  inset?: boolean;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-coltitle {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-3);
  box-sizing: border-box;
  min-height: 2.75rem;
  padding: var(--ext-space-1) var(--ext-space-3);
  background: var(--ext-panel-raised);
  font-family: var(--ext-font-body);
}
/* O nome e a pergunta na mesma linha: a faixa localiza, não disputa com a resposta. */
.ext-coltitle > div:first-child {
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
  min-width: 0;
  white-space: nowrap;
}
.ext-coltitle--inset {
  margin: calc(var(--ext-space-3) * -1) calc(var(--ext-space-3) * -1)
    var(--ext-space-3);
}
.ext-coltitle h3 {
  margin: 0;
  color: var(--ext-gold);
  font: 1rem/1.3 var(--ext-font-display);
}
.ext-coltitle p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
