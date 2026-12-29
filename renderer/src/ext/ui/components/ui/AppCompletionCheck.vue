<template>
  <button
    type="button"
    role="checkbox"
    class="ext-tick"
    :aria-checked="on"
    :title="label"
    :aria-label="label"
  >
    <AppIcon :name="icon" />
  </button>
</template>

<script setup lang="ts">
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";
/** Marcar como feito na própria linha. Vazio até marcar: o visto só aparece com o mouse em cima. */
withDefaults(defineProps<{ label: string; on?: boolean; icon?: IconName }>(), {
  icon: "check",
});
</script>

<style scoped>
.ext-tick {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  color: var(--ext-verdict-run);
}
/* O quadrado é pequeno: o clique vale também na folga em volta. */
.ext-tick::before {
  position: absolute;
  inset: calc(-1 * var(--ext-space-2));
  content: "";
}
.ext-tick .ext-icon {
  opacity: 0;
}
.ext-tick:is(:hover, :focus-visible, [aria-checked="true"]) {
  border-color: var(--ext-verdict-run);
}
.ext-tick:is(:hover, :focus-visible, [aria-checked="true"]) .ext-icon {
  opacity: 1;
}
</style>
