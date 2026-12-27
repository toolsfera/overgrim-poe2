<template>
  <section class="ext-invite">
    <b>{{ t("quality.invite.title") }}</b>
    <p v-if="selectedPlan">
      {{ t("quality.invite.only_guide", { name: selectedPlan.name }) }}
    </p>
    <p v-else>
      {{
        t(templateId ? "quality.invite.with_template" : "quality.invite.text")
      }}
    </p>
    <ExtButton
      v-if="openWidget"
      variant="primary"
      :label="t('quality.invite.open')"
      @click="openWidget('ext-build-checker')"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtBuildInvite" };
</script>

<script setup lang="ts">
import { ExtButton } from "../components";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedPlan } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

/** Sem build carregada, a janela só dá notas de tier: isto diz o que falta e leva ao Verificador. */
const { t } = useExtI18n();
const openWidget = useOpenWidget();
const { templateId } = useModGuide(() => undefined);
</script>

<style scoped>
.ext-invite {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-2);
  padding: var(--ext-space-4);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-invite b {
  font: 1.125rem/1.3 var(--ext-font-display);
}
.ext-invite p {
  margin: 0;
  color: var(--ext-ink);
}
</style>
