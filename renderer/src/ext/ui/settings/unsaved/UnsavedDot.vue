<template>
  <span
    v-if="show"
    class="unsaved-dot"
    role="img"
    :title="t('unsaved.dot')"
    :aria-label="t('unsaved.dot')"
  />
</template>

<script setup lang="ts">
/**
 * Pontinho laranja ao lado do rótulo de um campo alterado e ainda não salvo.
 * Uso: `<unsaved-dot :obj="config" k="fontSize" />` (registrado globalmente).
 * `base` compara com um objeto original explícito; `:dirty="expr"` (sem `k`) usa
 * uma comparação feita pela página.
 */
import { computed } from "vue";
import { useExtI18n } from "../../i18n";
import { isFieldDirty } from "./unsaved-store";

const props = defineProps<{
  obj?: object | null;
  k?: string | number;
  base?: object | null;
  dirty?: boolean;
}>();

const { t } = useExtI18n();

/**
 * Prop booleana ausente vira `false` no Vue: `dirty` só força a mostrar. Sem
 * `k`, quem manda é só o `dirty` (comparações feitas pela própria página).
 */
const show = computed(() => {
  if (props.dirty) {
    return true;
  }

  if (props.k === undefined) {
    return false;
  }

  return isFieldDirty(props.obj, props.k, props.base);
});
</script>

<style scoped>
.unsaved-dot {
  display: inline-block;
  flex-shrink: 0;
  width: 0.5rem;
  height: 0.5rem;
  margin-left: var(--ext-space-2);
  border-radius: 9999px;
  background: var(--ext-verdict-caution);
  vertical-align: middle;
  align-self: center; /* dentro de rótulos flex (ui-checkbox) */
  cursor: help;
}
</style>
