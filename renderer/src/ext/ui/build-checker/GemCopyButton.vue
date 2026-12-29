<template>
  <ExtButton
    small
    :icon-only="!label"
    :variant="label ? 'primary' : 'ghost'"
    class="ext-gemcopy"
    :icon="done ? 'check' : 'copy'"
    :label="
      done
        ? t('build_checker.gems.copied')
        : (label ?? t('build_checker.gems.copy'))
    "
    :hint="hint"
    :data-hud-act="`copy:${name}`"
    :data-copied="done || undefined"
    @click="copyGemName(name)"
  />
</template>

<script lang="ts">
export default { name: "ExtGemCopyButton" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import { copiedGem, copyGemName } from "./copy-gem";

/** Copia o nome da gema para colar na busca da Lapidação. Com texto, é a ação da caixa. */
const props = defineProps<{ name: string; hint?: string; label?: string }>();
const { t } = useExtI18n();
const done = computed(() => copiedGem.value === props.name);
</script>

<style scoped>
.ext-gemcopy[data-copied] {
  color: var(--ext-verdict-run);
}
</style>
