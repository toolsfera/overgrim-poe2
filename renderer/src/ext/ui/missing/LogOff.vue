<template>
  <section v-if="!logOn" class="ext-logoff">
    <AppIcon name="info" />
    <p>
      <strong>{{ t("missing.log") }}</strong>
      {{ t(`missing.log_gain.${gain}`) }}
    </p>
    <AppButton
      :label="t('missing.log_on')"
      @click="
        turnLogOn();
        emit('on');
      "
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtLogOff" };
</script>

<script setup lang="ts">
import { AppButton, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import { logOn, turnLogOn } from "./game-log";
import type { missingPt } from "./missing-messages";

/** O log está desligado: o que a janela ganha com ele e o botão que liga, sem sair dela. */
defineProps<{ gain: keyof typeof missingPt.log_gain }>();
const emit = defineEmits<{ (event: "on"): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-logoff {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-logoff > .ext-icon {
  color: var(--ext-gold);
}
.ext-logoff p {
  display: grid;
  flex: 1 1 16rem;
  gap: var(--ext-space-1);
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.5;
}
.ext-logoff strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  font-weight: 600;
}
</style>
