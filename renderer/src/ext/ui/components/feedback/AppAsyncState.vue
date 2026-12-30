<template>
  <div v-if="status === 'error'" class="ext-async">
    <AppCallout tone="bad" :text="failure" />
    <AppButton
      icon="refresh"
      :label="t('error_boundary.retry')"
      @click="emit('retry')"
    />
  </div>
  <AppLoader v-else-if="slow" :label="label" />
  <slot v-else-if="status === 'empty'" name="empty" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { AsyncStatus } from "../../composables/use-async-state";
import { useSlowFlag } from "../../composables/use-slow-flag";
import { useExtI18n } from "../../i18n";
import AppButton from "../ui/AppButton.vue";
import AppLoader from "./AppLoader.vue";
import AppCallout from "./AppCallout.vue";

/**
 * A espera, a falha e o vazio de um `useAsyncState`. Resposta rápida não mostra nada, para a tela não
 * piscar. O conteúdo fica fora daqui: ele continua à vista enquanto atualiza.
 */
const props = defineProps<{
  status: AsyncStatus;
  /** O que está sendo carregado. */
  label: string;
  /** O que não deu certo, com o motivo. */
  failure: string;
}>();
const emit = defineEmits<{ (event: "retry"): void }>();

const { t } = useExtI18n();
const slow = useSlowFlag(computed(() => props.status === "loading"));
</script>

<style scoped>
.ext-async {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
}
</style>
