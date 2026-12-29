<template>
  <span class="ext-pob">
    <PobOpenButton v-if="!noOpen" :small="small" :secondary="secondary" />
    <ExtButton
      :small="small"
      :variant="secondary ? 'ghost' : 'default'"
      :loading="busy"
      icon="refresh"
      :hint="t('build_checker.refresh_hint')"
      :label="t('build_checker.refresh')"
      @click="emit('refresh')"
    />
  </span>
</template>

<script setup lang="ts">
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import PobOpenButton from "./PobOpenButton.vue";

/** Abrir o PoB para importar o personagem e ler de novo a build que ele salvou. */
defineProps<{
  small?: boolean;
  busy?: boolean;
  secondary?: boolean;
  /** O botão de abrir já está na caixa do personagem. */
  noOpen?: boolean;
}>();
const emit = defineEmits<{ (e: "refresh"): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-pob {
  display: inline-flex;
  gap: var(--ext-space-2);
}
</style>
