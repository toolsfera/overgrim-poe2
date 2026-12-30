<template>
  <span class="ext-pob">
    <PobOpenButton v-if="!noOpen" :small="small" :secondary="secondary" />
    <AppButton
      :small="small"
      :variant="secondary ? 'ghost' : 'default'"
      :loading="busy || pobUpdating"
      icon="refresh"
      :hint="t('build_checker.refresh_hint')"
      :label="t('build_checker.refresh')"
      @click="refresh"
    />
  </span>
</template>

<script setup lang="ts">
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import PobOpenButton from "./PobOpenButton.vue";
import { pobStatus } from "./pob-app-store";
import { pobUpdating, usePobUpdate } from "./pob-update";

/** Abrir o PoB para importar o personagem e ler de novo a build que ele salvou. */
defineProps<{
  small?: boolean;
  busy?: boolean;
  secondary?: boolean;
  /** O botão de abrir já está na caixa do personagem. */
  noOpen?: boolean;
}>();
const emit = defineEmits<{ (event: "refresh"): void }>();
const { t } = useExtI18n();
const { update } = usePobUpdate();

/**
 * Com o PoB instalado, traz o personagem dele antes de reler (a releitura vem junto, no sucesso).
 * Sem ele, ou sem atualização automática, só relê a build salva.
 */
async function refresh() {
  if (!pobStatus.value?.exe) {
    return emit("refresh");
  }

  const outcome = await update();

  if (outcome === "plain") {
    emit("refresh");
  }
}
</script>

<style scoped>
.ext-pob {
  display: inline-flex;
  gap: var(--ext-space-2);
}
</style>
